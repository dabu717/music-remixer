use reqwest::blocking::Client;
use serde::{Deserialize, Serialize};
use std::io::{BufRead, BufReader};
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::Duration;

use super::model_manager::has_default_model;
use super::onboarding_manager::{load_onboarding_config, onboarding_config_path, OnboardingConfig};
use super::runtime_manager::{
    failed_runtime_repair_status, running_runtime_repair_status, RuntimeInspection,
    RuntimeRepairStatus,
};
use super::task_orchestrator::{WorkerGenerationRequest, WorkerGenerationResponse};

const DEFAULT_WORKER_PORT: u16 = 8765;
const DEFAULT_WORKER_HOST: &str = "127.0.0.1";

pub struct WorkerProcess {
    child: Option<Child>,
    port: u16,
    host: String,
}

impl Default for WorkerProcess {
    fn default() -> Self {
        Self::new()
    }
}

impl WorkerProcess {
    pub fn new() -> Self {
        Self {
            child: None,
            port: DEFAULT_WORKER_PORT,
            host: DEFAULT_WORKER_HOST.to_string(),
        }
    }

    pub fn base_url(&self) -> String {
        format!("http://{}:{}", self.host, self.port)
    }

    fn child_is_alive(&mut self) -> bool {
        let Some(child) = self.child.as_mut() else {
            return false;
        };

        match child.try_wait() {
            Ok(None) => true,
            Ok(Some(_)) | Err(_) => {
                self.child = None;
                false
            }
        }
    }

    pub fn start(&mut self, worker_dir: &Path) -> Result<(), String> {
        if self.child_is_alive() {
            return Ok(());
        }

        let python = worker_python_executable(worker_dir);
        if !python.exists() {
            return Err("worker environment is not initialized".to_string());
        }

        let child = Command::new(python)
            .args(["-m", "ace_worker.worker"])
            .current_dir(worker_dir)
            .env("ACE_WORKER_PORT", self.port.to_string())
            .env("ACE_WORKER_HOST", &self.host)
            .envs(load_worker_environment())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn()
            .map_err(|error| format!("failed to start worker: {error}"))?;

        self.child = Some(child);
        Ok(())
    }

    pub fn ensure_running(&mut self, worker_dir: &Path) -> Result<WorkerHealth, String> {
        if let Ok(health) = fetch_worker_health(&self.base_url()) {
            return Ok(health);
        }

        self.start(worker_dir)?;

        for _ in 0..60 {
            if let Ok(health) = fetch_worker_health(&self.base_url()) {
                return Ok(health);
            }

            if !self.child_is_alive() {
                return Err("worker exited before the health endpoint became ready".to_string());
            }

            thread::sleep(Duration::from_millis(250));
        }

        Err("worker health endpoint did not become ready in time".to_string())
    }

    pub fn stop(&mut self) {
        if let Some(ref mut child) = self.child {
            let _ = child.kill();
            let _ = child.wait();
        }
        self.child = None;
    }
}

impl Drop for WorkerProcess {
    fn drop(&mut self) {
        self.stop();
    }
}

#[derive(Debug, Deserialize)]
struct BootstrapEvent {
    status: String,
    progress_percent: u8,
    step: String,
    message: String,
    error_message: Option<String>,
}

pub fn check_python_available() -> bool {
    Command::new("python3")
        .arg("--version")
        .output()
        .map(|o| o.status.success())
        .unwrap_or(false)
}

pub fn check_uv_available() -> bool {
    Command::new("uv")
        .arg("--version")
        .output()
        .map(|o| o.status.success())
        .unwrap_or(false)
}

fn worker_python_executable(worker_dir: &Path) -> PathBuf {
    worker_dir.join(".venv").join("bin").join("python")
}

fn python_module_available(python_executable: &Path, module_name: &str) -> bool {
    if !python_executable.exists() {
        return false;
    }

    Command::new(python_executable)
        .args([
            "-c",
            &format!(
                "import importlib.util, sys; sys.exit(0 if importlib.util.find_spec({module_name:?}) else 1)"
            ),
        ])
        .output()
        .map(|output| output.status.success())
        .unwrap_or(false)
}

pub fn inspect_runtime(worker_dir: &Path) -> RuntimeInspection {
    let has_python = check_python_available();
    let has_uv = check_uv_available();
    let worker_python = worker_python_executable(worker_dir);
    let has_torch = python_module_available(&worker_python, "torch");
    let has_acestep = python_module_available(&worker_python, "acestep");
    let has_audio_deps = has_torch && has_acestep;

    RuntimeInspection {
        has_default_model: has_default_model(),
        has_audio_deps,
        has_disk_capacity: true,
        device_eligible: has_audio_deps,
        cloud_fallback_available: false,
        has_python,
        has_uv,
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WorkerHealth {
    pub status: String,
    pub has_audio_deps: bool,
    pub has_torch: bool,
    pub has_acestep: bool,
    pub has_default_model: bool,
    pub torch_device: String,
    pub gpu_memory_gb: f64,
}

pub fn default_worker_dir() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../python/ace_worker")
}

pub fn worker_environment_from_config(config: &OnboardingConfig) -> Vec<(String, String)> {
    let mut env = Vec::new();

    if let Some(root_path) = config.root_path.as_ref() {
        env.push((
            "LOCAL_MUSIC_REMIXER_ROOT_PATH".to_string(),
            root_path.clone(),
        ));
    }
    if let Some(models_path) = config.models_path.as_ref() {
        env.push((
            "LOCAL_MUSIC_REMIXER_MODELS_DIR".to_string(),
            models_path.clone(),
        ));
    }
    if let Some(bundle_id) = config.selected_bundle_id.as_ref() {
        env.push((
            "LOCAL_MUSIC_REMIXER_BUNDLE_ID".to_string(),
            bundle_id.clone(),
        ));
    }
    env.push((
        "LOCAL_MUSIC_REMIXER_DOWNLOAD_SOURCE".to_string(),
        config.download_source.as_str().to_string(),
    ));

    env
}

fn load_worker_environment() -> Vec<(String, String)> {
    load_onboarding_config(onboarding_config_path())
        .map(|config| worker_environment_from_config(&config))
        .unwrap_or_default()
}

fn set_repair_status(
    repair_state: &Arc<Mutex<RuntimeRepairStatus>>,
    status: RuntimeRepairStatus,
) -> Result<(), String> {
    repair_state
        .lock()
        .map_err(|_| "failed to lock runtime repair state".to_string())
        .map(|mut current| *current = status)
}

fn run_uv_sync(worker_dir: &Path) -> Result<(), String> {
    let mut command = Command::new("uv");
    command.arg("sync");
    if worker_dir.join("uv.lock").exists() {
        command.arg("--frozen");
    }

    let output = command
        .current_dir(worker_dir)
        .output()
        .map_err(|error| format!("failed to create Python environment: {error}"))?;

    if output.status.success() {
        return Ok(());
    }

    let stdout = String::from_utf8_lossy(&output.stdout);
    let stderr = String::from_utf8_lossy(&output.stderr);
    let message = stderr
        .lines()
        .chain(stdout.lines())
        .find(|line| !line.trim().is_empty())
        .unwrap_or("uv sync failed")
        .to_string();

    Err(message)
}

fn run_bootstrap(
    worker_dir: &Path,
    repair_state: &Arc<Mutex<RuntimeRepairStatus>>,
) -> Result<(), String> {
    let python = worker_python_executable(worker_dir);
    if !python.exists() {
        return Err("worker virtual environment was not created".to_string());
    }

    let mut child = Command::new(&python)
        .args(["-m", "ace_worker.bootstrap", "repair"])
        .current_dir(worker_dir)
        .envs(load_worker_environment())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|error| format!("failed to start bootstrap script: {error}"))?;

    if let Some(stdout) = child.stdout.take() {
        for line in BufReader::new(stdout).lines() {
            let raw_line =
                line.map_err(|error| format!("failed to read bootstrap output: {error}"))?;
            let trimmed = raw_line.trim();
            if trimmed.is_empty() {
                continue;
            }

            match serde_json::from_str::<BootstrapEvent>(trimmed) {
                Ok(event) => {
                    let status = RuntimeRepairStatus {
                        status: event.status,
                        progress_percent: event.progress_percent,
                        step: event.step,
                        message: event.message,
                        error_message: event.error_message,
                    };
                    set_repair_status(repair_state, status)?;
                }
                Err(_) => {
                    set_repair_status(
                        repair_state,
                        running_runtime_repair_status(45, "初始化环境", trimmed),
                    )?;
                }
            }
        }
    }

    let output = child
        .wait_with_output()
        .map_err(|error| format!("failed to wait for bootstrap process: {error}"))?;

    if output.status.success() {
        return Ok(());
    }

    let stderr = String::from_utf8_lossy(&output.stderr);
    let fallback_message = stderr
        .lines()
        .find(|line| !line.trim().is_empty())
        .unwrap_or("bootstrap process failed");

    let current_status = repair_state
        .lock()
        .map_err(|_| "failed to lock runtime repair state".to_string())?
        .clone();
    if current_status.status == "failed" {
        return Err(current_status
            .error_message
            .unwrap_or_else(|| current_status.message.clone()));
    }

    Err(fallback_message.to_string())
}

pub fn repair_runtime(
    worker_dir: &Path,
    repair_state: Arc<Mutex<RuntimeRepairStatus>>,
) -> Result<(), String> {
    set_repair_status(
        &repair_state,
        running_runtime_repair_status(8, "创建 Python 环境", "正在同步 worker 虚拟环境。"),
    )?;
    run_uv_sync(worker_dir).inspect_err(|error| {
        let _ = set_repair_status(
            &repair_state,
            failed_runtime_repair_status("创建 Python 环境失败", error),
        );
    })?;

    set_repair_status(
        &repair_state,
        running_runtime_repair_status(18, "启动初始化脚本", "正在准备 ACE-Step 初始化流程。"),
    )?;

    run_bootstrap(worker_dir, &repair_state).inspect_err(|error| {
        let _ = set_repair_status(
            &repair_state,
            failed_runtime_repair_status("初始化 ACE-Step 失败", error),
        );
    })
}

pub fn fetch_worker_health(base_url: &str) -> Result<WorkerHealth, String> {
    Client::new()
        .get(format!("{base_url}/health"))
        .timeout(Duration::from_secs(2))
        .send()
        .map_err(|error| format!("failed to reach worker health endpoint: {error}"))?
        .error_for_status()
        .map_err(|error| format!("worker health returned an error: {error}"))?
        .json::<WorkerHealth>()
        .map_err(|error| format!("failed to decode worker health: {error}"))
}

pub fn submit_generation_request(
    base_url: &str,
    payload: &WorkerGenerationRequest,
) -> Result<WorkerGenerationResponse, String> {
    Client::new()
        .post(format!("{base_url}/generate"))
        .timeout(Duration::from_secs(300))
        .json(payload)
        .send()
        .map_err(|error| format!("failed to submit generation request: {error}"))?
        .error_for_status()
        .map_err(|error| format!("worker generation returned an error: {error}"))?
        .json::<WorkerGenerationResponse>()
        .map_err(|error| format!("failed to decode worker generation payload: {error}"))
}
