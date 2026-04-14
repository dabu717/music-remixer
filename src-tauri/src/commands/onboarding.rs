use crate::app_state::AppState;
use crate::services::install_runner::{run_install_in_background, InstallProgress};
use crate::services::model_bundle_registry::bundle_registry;
use crate::services::model_bundle_registry::ModelBundle;
use crate::services::onboarding_manager::{
    build_install_plan, load_onboarding_config, onboarding_config_path, InstallPlan,
    InstallPlanRequest, MachineInspectionSnapshot, OnboardingConfig,
};
use crate::services::system_inspector::{
    inspect_machine as inspect_machine_service, MachineInspection,
};
use std::sync::Arc;
use tauri::State;

#[tauri::command]
pub fn get_onboarding_config() -> Result<OnboardingConfig, String> {
    let path = onboarding_config_path();
    load_onboarding_config(&path)
        .map_err(|error| format!("failed to load onboarding config: {error}"))
}

#[tauri::command]
pub fn get_model_bundles() -> Vec<ModelBundle> {
    bundle_registry()
}

#[tauri::command]
pub fn preview_install_plan(
    inspection: MachineInspectionSnapshot,
    request: InstallPlanRequest,
) -> Result<InstallPlan, String> {
    build_install_plan(&inspection, request)
}

#[tauri::command]
pub fn inspect_machine() -> Result<MachineInspection, String> {
    inspect_machine_service()
}

#[tauri::command]
pub fn start_onboarding_install(
    plan: InstallPlan,
    state: State<'_, AppState>,
) -> Result<InstallPlan, String> {
    {
        let mut progress = state
            .install_progress
            .lock()
            .map_err(|_| "failed to lock onboarding install progress".to_string())?;
        *progress = InstallProgress::default();
    }

    run_install_in_background(
        plan.clone(),
        Arc::clone(&state.install_progress),
        state.onboarding_config_path.clone(),
    );

    Ok(plan)
}

#[tauri::command]
pub fn get_onboarding_install_progress(
    state: State<'_, AppState>,
) -> Result<InstallProgress, String> {
    state
        .install_progress
        .lock()
        .map(|progress| progress.clone())
        .map_err(|_| "failed to read onboarding install progress".to_string())
}
