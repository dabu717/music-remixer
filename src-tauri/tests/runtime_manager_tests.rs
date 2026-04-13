use local_music_remixer::services::runtime_manager::derive_runtime_summary;

#[test]
fn returns_error_status_when_audio_dependencies_are_missing() {
    let summary = derive_runtime_summary(false, false, true, true, false);
    assert_eq!(summary.runtime_status, "error");
    assert!(!summary.has_audio_deps);
}

#[test]
fn returns_degraded_status_when_device_is_weak_but_cloud_fallback_exists() {
    let summary = derive_runtime_summary(true, true, true, false, true);
    assert_eq!(summary.runtime_status, "degraded");
    assert!(summary.cloud_fallback_available);
}

#[test]
fn returns_ready_when_all_conditions_are_met() {
    let summary = derive_runtime_summary(true, true, true, true, false);
    assert_eq!(summary.runtime_status, "ready");
}

#[test]
fn returns_ready_to_download_when_model_is_missing() {
    let summary = derive_runtime_summary(false, true, true, true, false);
    assert_eq!(summary.runtime_status, "ready_to_download");
}

#[test]
fn includes_python_and_uv_detection() {
    let summary = derive_runtime_summary(true, true, true, true, false);
    // These are runtime-detected, just verify the fields exist
    let _ = summary.has_python;
    let _ = summary.has_uv;
}
