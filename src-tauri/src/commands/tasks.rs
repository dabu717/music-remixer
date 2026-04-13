use crate::services::task_orchestrator::{build_generation_request, GenerationRequest};

#[tauri::command]
pub fn create_generation_task(
    task_type: String,
    style_template: String,
    intent_text: String,
) -> GenerationRequest {
    build_generation_request(&task_type, &style_template, &intent_text)
}
