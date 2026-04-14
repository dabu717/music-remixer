use local_music_remixer::services::model_manager::has_installed_bundle_for_config;
use local_music_remixer::services::onboarding_manager::{DownloadSource, OnboardingConfig};
use uuid::Uuid;

fn temp_models_root() -> std::path::PathBuf {
    std::env::temp_dir().join(format!(
        "music-remixer-model-manager-test-{}",
        Uuid::new_v4()
    ))
}

#[test]
fn detects_downloaded_bundle_layout_from_onboarding_config() {
    let models_root = temp_models_root().join("models");
    std::fs::create_dir_all(models_root.join("acestep-v15-xl-base")).expect("create config dir");
    std::fs::create_dir_all(models_root.join("acestep-5Hz-lm-1.7B")).expect("create lm dir");

    let config = OnboardingConfig {
        completed: true,
        selected_disk_id: Some("disk-b".to_string()),
        root_path: Some(
            models_root
                .parent()
                .unwrap()
                .join("root")
                .to_string_lossy()
                .to_string(),
        ),
        models_path: Some(models_root.to_string_lossy().to_string()),
        library_path: None,
        db_path: None,
        cache_path: None,
        logs_path: None,
        selected_bundle_id: Some("standard".to_string()),
        download_source: DownloadSource::ModelScope,
    };

    assert!(has_installed_bundle_for_config(&config));

    let _ = std::fs::remove_dir_all(models_root.parent().unwrap());
}

#[test]
fn returns_false_when_bundle_layout_is_incomplete() {
    let models_root = temp_models_root().join("models");
    std::fs::create_dir_all(models_root.join("acestep-v15-xl-base")).expect("create config dir");

    let config = OnboardingConfig {
        completed: true,
        selected_disk_id: Some("disk-b".to_string()),
        root_path: Some(
            models_root
                .parent()
                .unwrap()
                .join("root")
                .to_string_lossy()
                .to_string(),
        ),
        models_path: Some(models_root.to_string_lossy().to_string()),
        library_path: None,
        db_path: None,
        cache_path: None,
        logs_path: None,
        selected_bundle_id: Some("standard".to_string()),
        download_source: DownloadSource::ModelScope,
    };

    assert!(!has_installed_bundle_for_config(&config));

    let _ = std::fs::remove_dir_all(models_root.parent().unwrap());
}
