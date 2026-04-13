use crate::services::task_orchestrator::{
    build_generation_request, GenerationJob, JobStatus, TaskStore, Variant,
};
use tauri::State;

#[tauri::command]
pub fn create_generation_task(
    task_type: String,
    style_template: String,
    intent_text: String,
    store: State<'_, TaskStore>,
) -> GenerationJob {
    let request = build_generation_request(&task_type, &style_template, &intent_text);
    let job = store.create_job(request);

    // Simulate async generation: immediately mark as completed with mock variants
    // In production this would dispatch to the Python worker
    let job_id = job.job_id.clone();
    store.update_job_status(&job_id, JobStatus::Running);
    store.set_job_variants(
        &job_id,
        vec![
            Variant {
                id: uuid::Uuid::new_v4().to_string(),
                name: "版本 A".to_string(),
                failed: false,
            },
            Variant {
                id: uuid::Uuid::new_v4().to_string(),
                name: "版本 B".to_string(),
                failed: false,
            },
        ],
    );

    store.get_job(&job_id).unwrap()
}

#[tauri::command]
pub fn get_job(job_id: String, store: State<'_, TaskStore>) -> Option<GenerationJob> {
    store.get_job(&job_id)
}
