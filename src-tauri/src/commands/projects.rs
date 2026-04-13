#[tauri::command]
pub fn list_projects() -> Vec<serde_json::Value> {
    // Stub: will be backed by SQLite in a later iteration
    vec![]
}
