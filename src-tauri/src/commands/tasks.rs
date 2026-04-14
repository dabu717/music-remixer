use crate::app_state::AppState;
use crate::services::task_orchestrator::{
    build_generation_request, build_variants_from_worker_response, build_worker_generation_request,
    GenerationJob, JobStatus,
};
use crate::services::worker_process::{default_worker_dir, submit_generation_request};
use tauri::State;

#[tauri::command]
pub fn create_generation_task(
    task_type: String,
    style_template: String,
    intent_text: String,
    state: State<'_, AppState>,
) -> Result<GenerationJob, String> {
    let request = build_generation_request(&task_type, &style_template, &intent_text);
    let job = state
        .project_store
        .create_job(request.clone())
        .map_err(|error| format!("failed to create generation task: {error}"))?;

    let job_id = job.job_id.clone();
    state
        .project_store
        .update_job_status(&job_id, JobStatus::Running)
        .map_err(|error| format!("failed to mark generation as running: {error}"))?;

    let worker_dir = default_worker_dir();
    let output_dir = worker_dir.join("output");
    let output_dir = output_dir.to_string_lossy();
    let worker_payload = build_worker_generation_request(&request, output_dir.as_ref());

    let worker_response = match state.worker_process.lock() {
        Ok(mut worker) => match worker.ensure_running(&worker_dir) {
            Ok(_) => submit_generation_request(&worker.base_url(), &worker_payload),
            Err(error) => Err(format!("failed to start worker: {error}")),
        },
        Err(_) => Err("failed to lock worker process state".to_string()),
    };

    match worker_response {
        Ok(response) if response.success && !response.audios.is_empty() => {
            state
                .project_store
                .set_job_variants(&job_id, build_variants_from_worker_response(&response))
                .map_err(|error| format!("failed to persist generated variants: {error}"))?;
        }
        Ok(response) => {
            state
                .project_store
                .set_job_error(
                    &job_id,
                    response
                        .error
                        .unwrap_or_else(|| "worker completed without audio outputs".to_string()),
                )
                .map_err(|error| format!("failed to persist worker failure: {error}"))?;
        }
        Err(error) => {
            state
                .project_store
                .set_job_error(&job_id, error)
                .map_err(|persist_error| {
                    format!("failed to persist worker failure: {persist_error}")
                })?;
        }
    }

    state
        .project_store
        .get_job(&job_id)
        .map_err(|error| format!("failed to load generation task: {error}"))?
        .ok_or_else(|| "generation task disappeared after creation".to_string())
}

#[tauri::command]
pub fn get_job(
    job_id: String,
    state: State<'_, AppState>,
) -> Result<Option<GenerationJob>, String> {
    state
        .project_store
        .get_job(&job_id)
        .map_err(|error| format!("failed to load generation task: {error}"))
}
