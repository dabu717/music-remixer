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
    #[serde(skip)]
    pub(crate) sequence: u64,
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

#[derive(Debug, Clone, Serialize)]
pub struct WorkerGenerationRequest {
    pub task_type: String,
    pub caption: String,
    pub lyrics: String,
    pub instrumental: bool,
    pub duration: f32,
    pub batch_size: usize,
    pub style_template: String,
    pub seed: i32,
    pub save_dir: String,
    pub thinking: bool,
    pub audio_format: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct WorkerGeneratedAudio {
    pub path: String,
    pub seed: Option<i32>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct WorkerGenerationResponse {
    pub success: bool,
    #[serde(default)]
    pub audios: Vec<WorkerGeneratedAudio>,
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProjectListItem {
    pub id: String,
    #[serde(rename = "type")]
    pub item_type: String,
    pub title: String,
    pub status: JobStatus,
    pub updated_at_label: String,
    pub favorite: bool,
    pub job_id: String,
}

pub struct TaskStore {
    jobs: Mutex<HashMap<String, GenerationJob>>,
    next_sequence: Mutex<u64>,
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
            next_sequence: Mutex::new(1),
        }
    }

    pub fn create_job(&self, request: GenerationRequest) -> GenerationJob {
        let project_id = uuid::Uuid::new_v4().to_string();
        let job_id = uuid::Uuid::new_v4().to_string();
        let mut sequence = self.next_sequence.lock().unwrap();

        let job = GenerationJob {
            project_id: project_id.clone(),
            job_id: job_id.clone(),
            status: JobStatus::Pending,
            request,
            variants: vec![],
            error_message: None,
            sequence: *sequence,
        };

        *sequence += 1;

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

    pub fn list_projects(&self) -> Vec<ProjectListItem> {
        let mut jobs = self
            .jobs
            .lock()
            .unwrap()
            .values()
            .cloned()
            .collect::<Vec<_>>();

        jobs.sort_by(|left, right| right.sequence.cmp(&left.sequence));

        jobs.into_iter()
            .map(|job| {
                let status = job.status.clone();

                ProjectListItem {
                    id: job.project_id,
                    item_type: "project".to_string(),
                    title: humanize_template(&job.request.style_template).to_string(),
                    status,
                    updated_at_label: humanize_status(&job.status).to_string(),
                    favorite: false,
                    job_id: job.job_id,
                }
            })
            .collect()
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

pub fn build_worker_generation_request(
    request: &GenerationRequest,
    save_dir: &str,
) -> WorkerGenerationRequest {
    WorkerGenerationRequest {
        task_type: match request.task_type.as_str() {
            "remix" => "cover".to_string(),
            _ => "text2music".to_string(),
        },
        caption: request.intent_text.clone(),
        lyrics: String::new(),
        instrumental: false,
        duration: 30.0,
        batch_size: 2,
        style_template: request.style_template.clone(),
        seed: -1,
        save_dir: save_dir.to_string(),
        thinking: true,
        audio_format: "mp3".to_string(),
    }
}

pub fn build_variants_from_worker_response(response: &WorkerGenerationResponse) -> Vec<Variant> {
    response
        .audios
        .iter()
        .enumerate()
        .map(|(index, _audio)| Variant {
            id: uuid::Uuid::new_v4().to_string(),
            name: format!("版本 {}", worker_variant_name(index)),
            failed: false,
        })
        .collect()
}

pub(crate) fn humanize_template(template: &str) -> &'static str {
    match template {
        "dreamy_pop" => "梦幻流行",
        "city_night" => "城市夜晚电子",
        "cinematic_score" => "电影感配乐",
        "wooden_acoustic" => "木吉他原声",
        "lofi" | "lo_fi" => "Lofi",
        "retro_synth" => "复古合成器",
        "rock_remake" => "摇滚重制",
        "gentle_folk" => "温柔民谣",
        _ => "未命名项目",
    }
}

pub(crate) fn humanize_status(status: &JobStatus) -> &'static str {
    match status {
        JobStatus::Pending => "等待开始",
        JobStatus::Running => "正在生成",
        JobStatus::Completed => "刚刚",
        JobStatus::Failed => "生成失败",
    }
}

fn worker_variant_name(index: usize) -> char {
    (b'A' + index as u8) as char
}
