use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use std::process::{Command, Stdio};
use std::sync::{Arc, Mutex};
use std::thread;

use crate::services::onboarding_manager::{
    load_onboarding_config, mark_onboarding_complete, save_onboarding_config, InstallPlan,
};
use crate::services::worker_process::default_worker_dir;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum InstallStage {
    CreateDirectories,
    SyncPython,
    InstallDependencies,
    DownloadModels,
    InitDatabase,
    ValidateRuntime,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InstallProgress {
    pub stage: InstallStage,
    pub progress_percent: u8,
    pub message: String,
    pub error_message: Option<String>,
}

impl Default for InstallProgress {
    fn default() -> Self {
        Self {
            stage: InstallStage::CreateDirectories,
            progress_percent: 0,
            message: "等待开始安装。".to_string(),
            error_message: None,
        }
    }
}

#[derive(Debug, Deserialize)]
struct BootstrapEvent {
    progress_percent: u8,
    step: String,
    message: String,
    error_message: Option<String>,
}

pub fn transition_to_stage(
    mut progress: InstallProgress,
    stage: InstallStage,
    progress_percent: u8,
    message: &str,
) -> InstallProgress {
    progress.stage = stage;
    progress.progress_percent = progress_percent;
    progress.message = message.to_string();
    progress.error_message = None;
    progress
}

pub fn run_install_in_background(
    plan: InstallPlan,
    progress: Arc<Mutex<InstallProgress>>,
    config_path: PathBuf,
) {
    thread::spawn(move || {
        if let Err(error) = perform_install(&plan, &progress, &config_path) {
            let failed_stage = progress
                .lock()
                .map(|current| current.stage.clone())
                .unwrap_or(InstallStage::ValidateRuntime);
            let _ = set_progress(
                &progress,
                InstallProgress {
                    stage: failed_stage,
                    progress_percent: 0,
                    message: error.clone(),
                    error_message: Some(error),
                },
            );
        }
    });
}

fn perform_install(
    plan: &InstallPlan,
    progress: &Arc<Mutex<InstallProgress>>,
    config_path: &PathBuf,
) -> Result<(), String> {
    set_progress(
        progress,
        transition_to_stage(
            current_progress(progress),
            InstallStage::CreateDirectories,
            8,
            "正在创建应用目录。",
        ),
    )?;
    create_install_layout(plan)?;

    set_progress(
        progress,
        transition_to_stage(
            current_progress(progress),
            InstallStage::SyncPython,
            18,
            "正在同步 Python 环境。",
        ),
    )?;
    run_uv_sync()?;

    set_progress(
        progress,
        transition_to_stage(
            current_progress(progress),
            InstallStage::InstallDependencies,
            30,
            "正在准备 ACE-Step 依赖。",
        ),
    )?;
    run_bootstrap(plan, progress)?;

    set_progress(
        progress,
        transition_to_stage(
            current_progress(progress),
            InstallStage::InitDatabase,
            92,
            "正在初始化本地数据库。",
        ),
    )?;
    initialize_database(plan)?;

    set_progress(
        progress,
        transition_to_stage(
            current_progress(progress),
            InstallStage::ValidateRuntime,
            97,
            "正在校验本地运行环境。",
        ),
    )?;
    validate_install(plan)?;

    let config = load_onboarding_config(config_path).unwrap_or_default();
    let completed_config = mark_onboarding_complete(
        config,
        plan.selected_disk_id.clone(),
        plan.root_path.clone(),
        plan.bundle_id.clone(),
        plan.download_source,
    );
    save_onboarding_config(config_path, &completed_config)
        .map_err(|error| format!("failed to persist onboarding config: {error}"))?;

    set_progress(
        progress,
        InstallProgress {
            stage: InstallStage::ValidateRuntime,
            progress_percent: 100,
            message: "首次初始化完成，正在进入主界面。".to_string(),
            error_message: None,
        },
    )?;

    Ok(())
}

fn create_install_layout(plan: &InstallPlan) -> Result<(), String> {
    for path in [
        &plan.root_path,
        &plan.models_path,
        &plan.library_path,
        &plan.cache_path,
        &plan.logs_path,
    ] {
        fs::create_dir_all(path)
            .map_err(|error| format!("failed to create directory {path}: {error}"))?;
    }

    let db_parent = PathBuf::from(&plan.db_path)
        .parent()
        .map(PathBuf::from)
        .ok_or_else(|| "database path is invalid".to_string())?;
    fs::create_dir_all(&db_parent)
        .map_err(|error| format!("failed to create database directory: {error}"))?;
    Ok(())
}

fn initialize_database(plan: &InstallPlan) -> Result<(), String> {
    if PathBuf::from(&plan.db_path).exists() {
        return Ok(());
    }

    fs::write(&plan.db_path, "")
        .map_err(|error| format!("failed to initialize database file: {error}"))
}

fn validate_install(plan: &InstallPlan) -> Result<(), String> {
    for path in [
        &plan.root_path,
        &plan.models_path,
        &plan.library_path,
        &plan.cache_path,
        &plan.logs_path,
    ] {
        if !PathBuf::from(path).exists() {
            return Err(format!(
                "expected path is missing after installation: {path}"
            ));
        }
    }

    let db_path = PathBuf::from(&plan.db_path);
    if !db_path.exists() {
        return Err("database file was not created".to_string());
    }

    Ok(())
}

fn run_uv_sync() -> Result<(), String> {
    let worker_dir = default_worker_dir();
    let mut command = Command::new("uv");
    command.arg("sync");
    if worker_dir.join("uv.lock").exists() {
        command.arg("--frozen");
    }

    let output = command
        .current_dir(&worker_dir)
        .output()
        .map_err(|error| format!("failed to sync worker environment: {error}"))?;

    if output.status.success() {
        return Ok(());
    }

    let stdout = String::from_utf8_lossy(&output.stdout);
    let stderr = String::from_utf8_lossy(&output.stderr);
    let message = stderr
        .lines()
        .chain(stdout.lines())
        .find(|line| !line.trim().is_empty())
        .unwrap_or("uv sync failed");
    Err(message.to_string())
}

fn run_bootstrap(plan: &InstallPlan, progress: &Arc<Mutex<InstallProgress>>) -> Result<(), String> {
    let worker_dir = default_worker_dir();
    let mut child = Command::new("uv")
        .args([
            "run",
            "python",
            "-m",
            "ace_worker.bootstrap",
            "repair",
            "--bundle-id",
            &plan.bundle_id,
            "--download-source",
            plan.download_source.as_str(),
            "--root-path",
            &plan.root_path,
        ])
        .current_dir(&worker_dir)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|error| format!("failed to start bootstrap script: {error}"))?;

    if let Some(stdout) = child.stdout.take() {
        use std::io::{BufRead, BufReader};

        for line in BufReader::new(stdout).lines() {
            let raw_line =
                line.map_err(|error| format!("failed to read bootstrap output: {error}"))?;
            let trimmed = raw_line.trim();
            if trimmed.is_empty() {
                continue;
            }

            match serde_json::from_str::<BootstrapEvent>(trimmed) {
                Ok(event) => {
                    let stage = map_bootstrap_step(&event.step);
                    set_progress(
                        progress,
                        InstallProgress {
                            stage,
                            progress_percent: event.progress_percent,
                            message: event.message,
                            error_message: event.error_message,
                        },
                    )?;
                }
                Err(_) => {
                    set_progress(
                        progress,
                        transition_to_stage(
                            current_progress(progress),
                            InstallStage::InstallDependencies,
                            45,
                            trimmed,
                        ),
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
    Err(fallback_message.to_string())
}

fn map_bootstrap_step(step: &str) -> InstallStage {
    if step.contains("下载") {
        InstallStage::DownloadModels
    } else {
        InstallStage::InstallDependencies
    }
}

fn current_progress(progress: &Arc<Mutex<InstallProgress>>) -> InstallProgress {
    progress
        .lock()
        .map(|current| current.clone())
        .unwrap_or_default()
}

pub fn set_progress(
    progress: &Arc<Mutex<InstallProgress>>,
    next: InstallProgress,
) -> Result<(), String> {
    progress
        .lock()
        .map_err(|_| "failed to lock onboarding install progress".to_string())
        .map(|mut current| *current = next)
}
