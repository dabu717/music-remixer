use crate::services::system_inspector::MachineInspection;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ModelBundle {
    pub id: String,
    pub title: String,
    pub config_path: String,
    pub lm_model_path: String,
    pub estimated_size_bytes: u64,
    pub min_vram_gb: f32,
}

pub fn bundle_registry() -> Vec<ModelBundle> {
    vec![
        ModelBundle {
            id: "light".into(),
            title: "轻量".into(),
            config_path: "acestep-v15-xl-turbo".into(),
            lm_model_path: "acestep-5Hz-lm-0.6B".into(),
            estimated_size_bytes: 20 * 1024 * 1024 * 1024,
            min_vram_gb: 12.0,
        },
        ModelBundle {
            id: "standard".into(),
            title: "标准".into(),
            config_path: "acestep-v15-xl-base".into(),
            lm_model_path: "acestep-5Hz-lm-1.7B".into(),
            estimated_size_bytes: 23 * 1024 * 1024 * 1024,
            min_vram_gb: 20.0,
        },
        ModelBundle {
            id: "high_quality".into(),
            title: "高质量".into(),
            config_path: "acestep-v15-xl-sft".into(),
            lm_model_path: "acestep-5Hz-lm-4B".into(),
            estimated_size_bytes: 27 * 1024 * 1024 * 1024,
            min_vram_gb: 24.0,
        },
    ]
}

/// Conservative defaults for the XL family: keep 18 GB devices on turbo unless they exceed the
/// 20 GB non-offload comfort line, and reserve the 4B LM tier for 24 GB+ machines.
pub fn recommend_bundle_id(inspection: &MachineInspection) -> &'static str {
    let vram = inspection.vram_gb.unwrap_or(0.0);

    if inspection.gpu_kind == "cpu_only" || vram < 20.0 {
        "light"
    } else if vram < 24.0 {
        "standard"
    } else {
        "high_quality"
    }
}
