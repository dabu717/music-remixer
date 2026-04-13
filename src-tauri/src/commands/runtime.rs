use crate::services::model_manager::has_default_model;
use crate::services::runtime_manager::{derive_runtime_summary, RuntimeSummary};

#[tauri::command]
pub fn get_runtime_summary() -> RuntimeSummary {
    derive_runtime_summary(has_default_model(), false, true, true, false)
}
