use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GenerationRequest {
    pub task_type: String,
    pub style_template: String,
    pub intent_text: String,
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
