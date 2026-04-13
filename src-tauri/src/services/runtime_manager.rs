use serde::Serialize;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RuntimeSummary {
    pub runtime_status: String,
    pub has_default_model: bool,
    pub has_audio_deps: bool,
    pub has_disk_capacity: bool,
    pub device_eligible: bool,
    pub cloud_fallback_available: bool,
}

pub fn derive_runtime_summary(
    has_default_model: bool,
    has_audio_deps: bool,
    has_disk_capacity: bool,
    device_eligible: bool,
    cloud_fallback_available: bool,
) -> RuntimeSummary {
    let runtime_status = if !has_audio_deps || !has_disk_capacity {
        "error"
    } else if !has_default_model {
        "ready_to_download"
    } else if !device_eligible && cloud_fallback_available {
        "degraded"
    } else {
        "ready"
    };

    RuntimeSummary {
        runtime_status: runtime_status.to_string(),
        has_default_model,
        has_audio_deps,
        has_disk_capacity,
        device_eligible,
        cloud_fallback_available,
    }
}
