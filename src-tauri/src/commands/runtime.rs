use crate::services::model_manager::has_default_model;
use crate::services::runtime_manager::{derive_runtime_summary, RuntimeSummary};
use crate::services::worker_process::check_python_available;

#[tauri::command]
pub fn get_runtime_summary() -> RuntimeSummary {
    let has_model = has_default_model();
    let has_python = check_python_available();
    // Audio deps are satisfied when Python is available (worker can run)
    let has_audio_deps = has_python;
    let has_disk_capacity = true;
    let device_eligible = true;
    let cloud_fallback_available = false;

    derive_runtime_summary(
        has_model,
        has_audio_deps,
        has_disk_capacity,
        device_eligible,
        cloud_fallback_available,
    )
}
