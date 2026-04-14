pub mod app_state;
pub mod commands;
pub mod services;

use app_state::AppState;
use commands::onboarding::{
    get_model_bundles, get_onboarding_config, get_onboarding_install_progress, inspect_machine,
    preview_install_plan, start_onboarding_install,
};
use commands::projects::list_projects;
use commands::runtime::{get_runtime_repair_status, get_runtime_summary, start_runtime_repair};
use commands::tasks::{create_generation_task, get_job};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .manage(AppState::default())
        .invoke_handler(tauri::generate_handler![
            get_runtime_summary,
            start_runtime_repair,
            get_runtime_repair_status,
            create_generation_task,
            get_job,
            get_onboarding_config,
            get_model_bundles,
            get_onboarding_install_progress,
            inspect_machine,
            preview_install_plan,
            start_onboarding_install,
            list_projects,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
