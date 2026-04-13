pub mod commands;
pub mod services;

use commands::projects::list_projects;
use commands::runtime::get_runtime_summary;
use commands::tasks::{create_generation_task, get_job};
use services::task_orchestrator::TaskStore;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(TaskStore::new())
        .invoke_handler(tauri::generate_handler![
            get_runtime_summary,
            create_generation_task,
            get_job,
            list_projects,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
