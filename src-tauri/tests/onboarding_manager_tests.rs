use std::fs::remove_file;
use std::path::PathBuf;

use local_music_remixer::services::onboarding_manager::{
    build_install_plan, derive_entry_route, load_onboarding_config, save_onboarding_config,
    DownloadSource, InstallPlanRequest, MachineInspectionSnapshot, OnboardingConfig,
};
use local_music_remixer::services::system_inspector::DiskInfo;
use uuid::Uuid;

fn temp_onboarding_path() -> PathBuf {
    std::env::temp_dir().join(format!(
        "music-remixer-onboarding-test-{}.json",
        Uuid::new_v4()
    ))
}

#[test]
fn missing_config_defaults_to_incomplete() {
    let path = temp_onboarding_path();

    assert!(!path.exists(), "sanity: test path should not exist");
    let config =
        load_onboarding_config(&path).expect("should load default config when file is missing");

    assert!(!config.completed, "new config defaults to incomplete state");
    assert!(
        config.root_path.is_none(),
        "root path should be empty by default"
    );
    assert_eq!(
        config.download_source,
        DownloadSource::ModelScope,
        "new config should default to the recommended mirror source"
    );
    assert_eq!(
        derive_entry_route(&config),
        "/onboarding",
        "unfinished onboarding should route to onboarding page"
    );
}

#[test]
fn persisted_config_round_trips() {
    let path = temp_onboarding_path();
    let saved = OnboardingConfig {
        completed: true,
        selected_disk_id: Some("disk-1".to_string()),
        root_path: Some("/music".to_string()),
        models_path: Some("/models".to_string()),
        library_path: Some("/library".to_string()),
        db_path: Some("/db".to_string()),
        cache_path: Some("/cache".to_string()),
        logs_path: Some("/logs".to_string()),
        selected_bundle_id: Some("standard".to_string()),
        download_source: DownloadSource::HuggingFace,
    };

    save_onboarding_config(&path, &saved).expect("should persist config");
    let reloaded = load_onboarding_config(&path).expect("should reload persisted config");

    assert!(
        reloaded.completed,
        "persisted config should remain completed"
    );
    assert_eq!(
        derive_entry_route(&reloaded),
        "/",
        "completed config should yield root entry route"
    );
    assert_eq!(
        reloaded.selected_bundle_id.as_deref(),
        Some("standard"),
        "bundle selection should persist"
    );
    assert_eq!(
        reloaded.download_source,
        DownloadSource::HuggingFace,
        "download source should persist"
    );

    let _ = remove_file(&path);
}

#[test]
fn overwriting_config_is_readable() {
    let path = temp_onboarding_path();
    let first = OnboardingConfig {
        completed: false,
        selected_disk_id: Some("disk-1".to_string()),
        root_path: Some("/music".to_string()),
        models_path: None,
        library_path: None,
        db_path: None,
        cache_path: None,
        logs_path: None,
        selected_bundle_id: None,
        download_source: DownloadSource::ModelScope,
    };
    let second = OnboardingConfig {
        completed: true,
        selected_disk_id: None,
        root_path: Some("/music".to_string()),
        models_path: Some("/models".to_string()),
        library_path: None,
        db_path: None,
        cache_path: None,
        logs_path: None,
        selected_bundle_id: Some("standard".to_string()),
        download_source: DownloadSource::HuggingFace,
    };

    save_onboarding_config(&path, &first).expect("should persist first config");
    save_onboarding_config(&path, &second).expect("should overwrite existing config");

    let reloaded = load_onboarding_config(&path).expect("should reload overwritten config");
    assert_eq!(&reloaded, &second, "latest saved config wins");

    let _ = remove_file(&path);
}

#[test]
fn generates_default_root_from_recommended_disk() {
    let inspection = MachineInspectionSnapshot {
        recommended_disk_id: "disk-b".to_string(),
        disks: vec![
            DiskInfo {
                id: "disk-a".to_string(),
                name: "Macintosh HD".to_string(),
                mount_point: "/".to_string(),
                writable: true,
                free_bytes: 256 * 1024 * 1024 * 1024,
                total_bytes: 512 * 1024 * 1024 * 1024,
            },
            DiskInfo {
                id: "disk-b".to_string(),
                name: "External SSD".to_string(),
                mount_point: "/Volumes/ExternalSSD".to_string(),
                writable: true,
                free_bytes: 900 * 1024 * 1024 * 1024,
                total_bytes: 1024 * 1024 * 1024 * 1024,
            },
        ],
    };

    let plan = build_install_plan(
        &inspection,
        InstallPlanRequest {
            selected_disk_id: None,
            custom_root_path: None,
            bundle_id: "standard".to_string(),
            download_source: DownloadSource::ModelScope,
        },
    )
    .expect("should derive install layout from recommended disk");

    assert_eq!(
        plan.root_path, "/Volumes/ExternalSSD/local-music-remixer",
        "default root path should be nested under the selected disk"
    );
    assert_eq!(
        plan.models_path, "/Volumes/ExternalSSD/local-music-remixer/models",
        "models path should be derived from the root path"
    );
    assert_eq!(plan.download_source, DownloadSource::ModelScope);
}

#[test]
fn respects_custom_root_override() {
    let inspection = MachineInspectionSnapshot {
        recommended_disk_id: "disk-b".to_string(),
        disks: vec![],
    };

    let plan = build_install_plan(
        &inspection,
        InstallPlanRequest {
            selected_disk_id: Some("disk-b".to_string()),
            custom_root_path: Some("/Volumes/FastSSD/RemixLab".to_string()),
            bundle_id: "light".to_string(),
            download_source: DownloadSource::HuggingFace,
        },
    )
    .expect("should accept custom root path override");

    assert_eq!(
        plan.root_path, "/Volumes/FastSSD/RemixLab",
        "custom root path should be preserved"
    );
    assert_eq!(
        plan.db_path, "/Volumes/FastSSD/RemixLab/db/app.sqlite",
        "database path should be derived from the custom root"
    );
    assert_eq!(plan.download_source, DownloadSource::HuggingFace);
}
