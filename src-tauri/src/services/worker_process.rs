use serde::{Deserialize, Serialize};
use std::process::{Child, Command};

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

    pub fn is_running(&self) -> bool {
        self.child.is_some()
    }

    pub fn start(&mut self, worker_dir: &str) -> Result<(), String> {
        if self.is_running() {
            return Ok(());
        }

        // Try to start with uv first, fall back to python
        let child = Command::new("uv")
            .args(["run", "python", "-m", "ace_worker.worker"])
            .current_dir(worker_dir)
            .env("ACE_WORKER_PORT", self.port.to_string())
            .env("ACE_WORKER_HOST", &self.host)
            .spawn()
            .or_else(|_| {
                Command::new("python3")
                    .args(["-m", "ace_worker.worker"])
                    .current_dir(worker_dir)
                    .env("ACE_WORKER_PORT", self.port.to_string())
                    .env("ACE_WORKER_HOST", &self.host)
                    .spawn()
            })
            .map_err(|e| format!("Failed to start worker: {}", e))?;

        self.child = Some(child);
        Ok(())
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
