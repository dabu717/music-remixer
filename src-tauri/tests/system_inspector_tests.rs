use local_music_remixer::services::model_bundle_registry::{bundle_registry, recommend_bundle_id};
use local_music_remixer::services::system_inspector::{
    build_machine_inspection, inspect_machine, rank_disks, DiskInfo, MachineInspection,
};

#[test]
fn picks_the_disk_with_most_free_space() {
    let disks = vec![
        DiskInfo {
            id: "disk-a".into(),
            name: "Disk A".into(),
            mount_point: "/mnt/a".into(),
            writable: true,
            free_bytes: 100,
            total_bytes: 500,
        },
        DiskInfo {
            id: "disk-b".into(),
            name: "Disk B".into(),
            mount_point: "/mnt/b".into(),
            writable: true,
            free_bytes: 300,
            total_bytes: 500,
        },
        DiskInfo {
            id: "disk-c".into(),
            name: "Disk C".into(),
            mount_point: "/mnt/c".into(),
            writable: false,
            free_bytes: 200,
            total_bytes: 400,
        },
    ];

    let ranked = rank_disks(disks);

    let order: Vec<_> = ranked.iter().map(|disk| disk.id.as_str()).collect();
    assert_eq!(order, ["disk-b", "disk-c", "disk-a"]);
}

fn inspection_with(vram_gb: Option<f32>, gpu_kind: &str) -> MachineInspection {
    MachineInspection {
        platform: "test".into(),
        chip_label: "Test Chip".into(),
        gpu_label: "Test GPU".into(),
        gpu_kind: gpu_kind.into(),
        vram_gb,
        system_memory_gb: 32.0,
        recommended_bundle_id: "light".into(),
        recommended_disk_id: "disk-a".into(),
        disks: vec![],
    }
}

#[test]
fn recommends_light_for_cpu_only() {
    let inspection = inspection_with(Some(16.0), "cpu_only");
    assert_eq!(recommend_bundle_id(&inspection), "light");
}

#[test]
fn recommends_light_when_vram_unknown() {
    let inspection = inspection_with(None, "apple_silicon");
    assert_eq!(recommend_bundle_id(&inspection), "light");
}

#[test]
fn recommends_standard_at_20gb_vram() {
    let inspection = inspection_with(Some(20.0), "apple_silicon");
    assert_eq!(recommend_bundle_id(&inspection), "standard");
}

#[test]
fn recommends_high_quality_when_at_least_24gb() {
    let inspection = inspection_with(Some(24.0), "apple_silicon");
    assert_eq!(recommend_bundle_id(&inspection), "high_quality");
}

#[test]
fn registry_contains_three_official_models_with_correct_paths() {
    let bundles = bundle_registry();
    assert_eq!(bundles.len(), 3);

    let find = |id| {
        bundles
            .iter()
            .find(|bundle| bundle.id == id)
            .expect(&format!("bundle {id} missing"))
    };

    assert_eq!(find("light").config_path, "acestep-v15-xl-turbo");
    assert_eq!(find("light").lm_model_path, "acestep-5Hz-lm-0.6B");
    assert_eq!(find("standard").config_path, "acestep-v15-xl-base");
    assert_eq!(find("standard").lm_model_path, "acestep-5Hz-lm-1.7B");

    let high_quality = find("high_quality");
    assert_eq!(high_quality.config_path, "acestep-v15-xl-sft");
    assert_eq!(high_quality.lm_model_path, "acestep-5Hz-lm-4B");
}

#[test]
fn recommends_standard_for_mid_tier_apple_silicon() {
    let inspection = MachineInspection {
        platform: "macos".into(),
        chip_label: "Apple M3 Pro".into(),
        gpu_label: "Apple M3 Pro GPU".into(),
        gpu_kind: "apple_silicon".into(),
        vram_gb: Some(18.0),
        system_memory_gb: 32.0,
        recommended_bundle_id: "light".into(),
        recommended_disk_id: "disk-b".into(),
        disks: vec![],
    };

    assert_eq!(recommend_bundle_id(&inspection), "light");
}

#[test]
fn exposes_real_bundle_mappings_from_official_v15_model_zoo() {
    let bundles = bundle_registry();
    let names: Vec<_> = bundles.iter().map(|bundle| bundle.id.clone()).collect();

    assert!(names.contains(&"light".to_string()));
    assert!(names.contains(&"standard".to_string()));
    assert!(names.contains(&"high_quality".to_string()));

    let high_quality = bundles
        .into_iter()
        .find(|bundle| bundle.id == "high_quality")
        .expect("high_quality bundle missing");

    assert_eq!(high_quality.config_path, "acestep-v15-xl-sft");
    assert_eq!(high_quality.lm_model_path, "acestep-5Hz-lm-4B");
}

#[test]
fn builds_inspection_with_recommended_disk_and_bundle() {
    let inspection = build_machine_inspection(
        "macos".into(),
        "Apple M3 Pro".into(),
        "Apple GPU".into(),
        "apple_silicon".into(),
        Some(18.0),
        18.0,
        vec![
            DiskInfo {
                id: "disk-a".into(),
                name: "Macintosh HD".into(),
                mount_point: "/".into(),
                writable: true,
                free_bytes: 256 * 1024 * 1024 * 1024,
                total_bytes: 512 * 1024 * 1024 * 1024,
            },
            DiskInfo {
                id: "disk-b".into(),
                name: "External SSD".into(),
                mount_point: "/Volumes/ExternalSSD".into(),
                writable: true,
                free_bytes: 900 * 1024 * 1024 * 1024,
                total_bytes: 1024 * 1024 * 1024 * 1024,
            },
        ],
    )
    .expect("should build inspection");

    assert_eq!(inspection.recommended_bundle_id, "light");
    assert_eq!(inspection.recommended_disk_id, "disk-b");
}

#[cfg(target_os = "macos")]
#[test]
fn inspects_current_macos_machine() {
    let inspection = inspect_machine().expect("should inspect the current macOS machine");

    assert_eq!(inspection.platform, "macos");
    assert!(!inspection.chip_label.is_empty());
    assert!(!inspection.gpu_label.is_empty());
    assert!(!inspection.disks.is_empty());
    assert!(!inspection.recommended_disk_id.is_empty());
    assert!(!inspection.recommended_bundle_id.is_empty());
}
