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
    pub has_python: bool,
    pub has_uv: bool,
}

#[derive(Debug, Clone)]
pub struct RuntimeInspection {
    pub has_default_model: bool,
    pub has_audio_deps: bool,
    pub has_disk_capacity: bool,
    pub device_eligible: bool,
    pub cloud_fallback_available: bool,
    pub has_python: bool,
    pub has_uv: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RuntimeRepairStatus {
    pub status: String,
    pub progress_percent: u8,
    pub step: String,
    pub message: String,
    pub error_message: Option<String>,
}

pub fn build_runtime_summary(
    inspection: RuntimeInspection,
    repair_status: Option<&RuntimeRepairStatus>,
) -> RuntimeSummary {
    let runtime_status = if matches!(
        repair_status.map(|status| status.status.as_str()),
        Some("running")
    ) {
        if repair_status
            .map(|status| status.progress_percent)
            .unwrap_or_default()
            >= 65
        {
            "downloading"
        } else {
            "installing"
        }
    } else if !inspection.has_python || !inspection.has_uv || !inspection.has_disk_capacity {
        "error"
    } else if !inspection.has_default_model || !inspection.has_audio_deps {
        "ready_to_download"
    } else if !inspection.device_eligible && inspection.cloud_fallback_available {
        "degraded"
    } else if !inspection.device_eligible {
        "error"
    } else {
        "ready"
    };

    RuntimeSummary {
        runtime_status: runtime_status.to_string(),
        has_default_model: inspection.has_default_model,
        has_audio_deps: inspection.has_audio_deps,
        has_disk_capacity: inspection.has_disk_capacity,
        device_eligible: inspection.device_eligible,
        cloud_fallback_available: inspection.cloud_fallback_available,
        has_python: inspection.has_python,
        has_uv: inspection.has_uv,
    }
}

pub fn idle_runtime_repair_status() -> RuntimeRepairStatus {
    RuntimeRepairStatus {
        status: "idle".to_string(),
        progress_percent: 0,
        step: "未开始修复".to_string(),
        message: "还没有发起环境修复。".to_string(),
        error_message: None,
    }
}

pub fn running_runtime_repair_status(
    progress_percent: u8,
    step: &str,
    message: &str,
) -> RuntimeRepairStatus {
    RuntimeRepairStatus {
        status: "running".to_string(),
        progress_percent,
        step: step.to_string(),
        message: message.to_string(),
        error_message: None,
    }
}

pub fn failed_runtime_repair_status(step: &str, message: &str) -> RuntimeRepairStatus {
    RuntimeRepairStatus {
        status: "failed".to_string(),
        progress_percent: 0,
        step: step.to_string(),
        message: message.to_string(),
        error_message: Some(message.to_string()),
    }
}
