use std::path::PathBuf;
use std::sync::{Arc, Mutex};

use crate::services::install_runner::InstallProgress;
use crate::services::onboarding_manager::onboarding_config_path;
use crate::services::project_store::ProjectStore;
use crate::services::runtime_manager::{idle_runtime_repair_status, RuntimeRepairStatus};
use crate::services::worker_process::WorkerProcess;

pub struct AppState {
    pub project_store: ProjectStore,
    pub worker_process: Mutex<WorkerProcess>,
    pub runtime_repair_status: Arc<Mutex<RuntimeRepairStatus>>,
    pub install_progress: Arc<Mutex<InstallProgress>>,
    pub onboarding_config_path: PathBuf,
}

impl AppState {
    pub fn new(project_store: ProjectStore) -> Self {
        Self {
            project_store,
            worker_process: Mutex::new(WorkerProcess::new()),
            runtime_repair_status: Arc::new(Mutex::new(idle_runtime_repair_status())),
            install_progress: Arc::new(Mutex::new(InstallProgress::default())),
            onboarding_config_path: onboarding_config_path(),
        }
    }
}

impl Default for AppState {
    fn default() -> Self {
        let project_store = ProjectStore::open_default()
            .unwrap_or_else(|error| panic!("failed to initialize project store: {error}"));

        Self::new(project_store)
    }
}
