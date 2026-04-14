use crate::app_state::AppState;
use crate::services::task_orchestrator::ProjectListItem;
use tauri::State;

#[tauri::command]
pub fn list_projects(state: State<'_, AppState>) -> Result<Vec<ProjectListItem>, String> {
    state
        .project_store
        .list_projects()
        .map_err(|error| format!("failed to list projects: {error}"))
}
