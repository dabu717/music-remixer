use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::sync::Mutex;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GenerationRequest {
    pub task_type: String,
    pub style_template: String,
    pub intent_text: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GenerationJob {
    pub project_id: String,
    pub job_id: String,
    pub status: JobStatus,
    pub request: GenerationRequest,
    pub variants: Vec<Variant>,
    pub error_message: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum JobStatus {
    Pending,
    Running,
    Completed,
    Failed,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Variant {
    pub id: String,
    pub name: String,
    pub failed: bool,
}

pub struct TaskStore {
    jobs: Mutex<HashMap<String, GenerationJob>>,
}

impl Default for TaskStore {
    fn default() -> Self {
        Self::new()
    }
}

impl TaskStore {
    pub fn new() -> Self {
        Self {
            jobs: Mutex::new(HashMap::new()),
        }
    }

    pub fn create_job(&self, request: GenerationRequest) -> GenerationJob {
        let project_id = uuid::Uuid::new_v4().to_string();
        let job_id = uuid::Uuid::new_v4().to_string();

        let job = GenerationJob {
            project_id: project_id.clone(),
            job_id: job_id.clone(),
            status: JobStatus::Pending,
            request,
            variants: vec![],
            error_message: None,
        };

        self.jobs
            .lock()
            .unwrap()
            .insert(job_id.clone(), job.clone());
        job
    }

    pub fn get_job(&self, job_id: &str) -> Option<GenerationJob> {
        self.jobs.lock().unwrap().get(job_id).cloned()
    }

    pub fn update_job_status(&self, job_id: &str, status: JobStatus) {
        if let Some(job) = self.jobs.lock().unwrap().get_mut(job_id) {
            job.status = status;
        }
    }

    pub fn set_job_variants(&self, job_id: &str, variants: Vec<Variant>) {
        if let Some(job) = self.jobs.lock().unwrap().get_mut(job_id) {
            job.variants = variants;
            job.status = JobStatus::Completed;
        }
    }

    pub fn set_job_error(&self, job_id: &str, error: String) {
        if let Some(job) = self.jobs.lock().unwrap().get_mut(job_id) {
            job.error_message = Some(error);
            job.status = JobStatus::Failed;
        }
    }
}

pub fn build_generation_request(
    task_type: &str,
    style_template: &str,
    intent_text: &str,
) -> GenerationRequest {
    GenerationRequest {
        task_type: task_type.to_string(),
        style_template: style_template.to_string(),
        intent_text: intent_text.to_string(),
    }
}
