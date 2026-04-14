use local_music_remixer::services::runtime_manager::{
    build_runtime_summary, RuntimeInspection, RuntimeRepairStatus,
};

fn inspection() -> RuntimeInspection {
    RuntimeInspection {
        has_default_model: true,
        has_audio_deps: true,
        has_disk_capacity: true,
        device_eligible: true,
        cloud_fallback_available: false,
        has_python: true,
        has_uv: true,
    }
}

#[test]
fn returns_error_status_when_python_runtime_is_missing() {
    let summary = build_runtime_summary(
        RuntimeInspection {
            has_python: false,
            ..inspection()
        },
        None,
    );

    assert_eq!(summary.runtime_status, "error");
    assert!(!summary.has_python);
}

#[test]
fn returns_ready_to_download_when_runtime_can_self_heal() {
    let summary = build_runtime_summary(
        RuntimeInspection {
            has_default_model: false,
            has_audio_deps: false,
            ..inspection()
        },
        None,
    );

    assert_eq!(summary.runtime_status, "ready_to_download");
    assert!(!summary.has_default_model);
    assert!(!summary.has_audio_deps);
}

#[test]
fn returns_installing_when_runtime_repair_is_running() {
    let summary = build_runtime_summary(
        RuntimeInspection {
            has_default_model: false,
            has_audio_deps: false,
            ..inspection()
        },
        Some(&RuntimeRepairStatus {
            status: "running".to_string(),
            progress_percent: 22,
            step: "创建 Python 环境".to_string(),
            message: "正在同步 worker 虚拟环境。".to_string(),
            error_message: None,
        }),
    );

    assert_eq!(summary.runtime_status, "installing");
}

#[test]
fn returns_downloading_when_model_download_is_in_progress() {
    let summary = build_runtime_summary(
        RuntimeInspection {
            has_default_model: false,
            ..inspection()
        },
        Some(&RuntimeRepairStatus {
            status: "running".to_string(),
            progress_percent: 78,
            step: "下载默认模型".to_string(),
            message: "正在同步 Hugging Face 模型文件。".to_string(),
            error_message: None,
        }),
    );

    assert_eq!(summary.runtime_status, "downloading");
}

#[test]
fn includes_python_and_uv_detection() {
    let summary = build_runtime_summary(inspection(), None);

    assert!(summary.has_python);
    assert!(summary.has_uv);
}
