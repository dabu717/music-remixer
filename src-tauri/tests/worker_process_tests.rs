use local_music_remixer::services::onboarding_manager::{DownloadSource, OnboardingConfig};
use local_music_remixer::services::worker_process::worker_environment_from_config;

#[test]
fn exports_models_root_and_bundle_from_onboarding_config() {
    let config = OnboardingConfig {
        completed: true,
        selected_disk_id: Some("disk-b".to_string()),
        root_path: Some("/Volumes/ExternalSSD/local-music-remixer".to_string()),
        models_path: Some("/Volumes/ExternalSSD/local-music-remixer/models".to_string()),
        library_path: Some("/Volumes/ExternalSSD/local-music-remixer/library".to_string()),
        db_path: Some("/Volumes/ExternalSSD/local-music-remixer/db/app.sqlite".to_string()),
        cache_path: Some("/Volumes/ExternalSSD/local-music-remixer/cache".to_string()),
        logs_path: Some("/Volumes/ExternalSSD/local-music-remixer/logs".to_string()),
        selected_bundle_id: Some("standard".to_string()),
        download_source: DownloadSource::ModelScope,
    };

    let env = worker_environment_from_config(&config);

    assert!(env.contains(&(
        "LOCAL_MUSIC_REMIXER_ROOT_PATH".to_string(),
        "/Volumes/ExternalSSD/local-music-remixer".to_string(),
    )));
    assert!(env.contains(&(
        "LOCAL_MUSIC_REMIXER_MODELS_DIR".to_string(),
        "/Volumes/ExternalSSD/local-music-remixer/models".to_string(),
    )));
    assert!(env.contains(&(
        "LOCAL_MUSIC_REMIXER_BUNDLE_ID".to_string(),
        "standard".to_string(),
    )));
    assert!(env.contains(&(
        "LOCAL_MUSIC_REMIXER_DOWNLOAD_SOURCE".to_string(),
        "modelscope".to_string(),
    )));
}
