use local_music_remixer::services::install_runner::{
    transition_to_stage, DownloadTelemetry, InstallProgress, InstallStage,
};
use local_music_remixer::services::onboarding_manager::{
    mark_onboarding_complete, DownloadSource, OnboardingConfig,
};

#[test]
fn updates_progress_stage_in_order() {
    let progress = transition_to_stage(
        InstallProgress::default(),
        InstallStage::SyncPython,
        22,
        "正在同步 Python 环境。",
    );

    assert_eq!(progress.stage, InstallStage::SyncPython);
    assert_eq!(progress.progress_percent, 22);
    assert_eq!(progress.message, "正在同步 Python 环境。");
}

#[test]
fn clears_download_telemetry_when_switching_to_a_non_download_stage() {
    let progress = InstallProgress {
        stage: InstallStage::DownloadModels,
        progress_percent: 76,
        message: "正在下载标准方案模型。".to_string(),
        error_message: None,
        download_telemetry: Some(DownloadTelemetry {
            current_file: Some("model-00004-of-00004.safetensors".to_string()),
            current_model: Some("acestep-v15-xl-base".to_string()),
            completed_files: Some(4),
            total_files: Some(12),
            bytes_per_second: Some(13_002_342),
            eta_seconds: Some(102),
        }),
    };

    let next = transition_to_stage(
        progress,
        InstallStage::InitDatabase,
        92,
        "正在初始化本地数据库。",
    );

    assert_eq!(next.stage, InstallStage::InitDatabase);
    assert!(next.download_telemetry.is_none());
}

#[test]
fn marks_config_complete_after_validation_stage() {
    let config = OnboardingConfig::default();
    let updated = mark_onboarding_complete(
        config,
        "disk-b".to_string(),
        "/Volumes/ExternalSSD/local-music-remixer".to_string(),
        "standard".to_string(),
        DownloadSource::HuggingFace,
    );

    assert!(updated.completed);
    assert_eq!(updated.selected_bundle_id.as_deref(), Some("standard"));
    assert_eq!(
        updated.models_path.as_deref(),
        Some("/Volumes/ExternalSSD/local-music-remixer/models")
    );
    assert_eq!(updated.download_source, DownloadSource::HuggingFace);
}
