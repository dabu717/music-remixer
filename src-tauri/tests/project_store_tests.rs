use local_music_remixer::services::project_store::ProjectStore;
use local_music_remixer::services::task_orchestrator::{build_generation_request, Variant};

fn temp_db_path() -> std::path::PathBuf {
    std::env::temp_dir().join(format!(
        "music-remixer-project-store-{}.db",
        uuid::Uuid::new_v4()
    ))
}

#[test]
fn persists_jobs_into_project_listing() {
    let db_path = temp_db_path();
    let store = ProjectStore::open(&db_path).expect("open project store");

    let job = store
        .create_job(build_generation_request("text", "dreamy_pop", "night city"))
        .expect("create job");

    let items = store.list_projects().expect("list projects");

    assert_eq!(items.len(), 1);
    assert_eq!(items[0].job_id, job.job_id);
    assert_eq!(items[0].title, "梦幻流行");

    let _ = std::fs::remove_file(db_path);
}

#[test]
fn persists_variants_and_completed_status() {
    let db_path = temp_db_path();
    let store = ProjectStore::open(&db_path).expect("open project store");

    let job = store
        .create_job(build_generation_request("text", "dreamy_pop", "night city"))
        .expect("create job");

    store
        .set_job_variants(
            &job.job_id,
            vec![Variant {
                id: "variant-1".to_string(),
                name: "版本 A".to_string(),
                failed: false,
            }],
        )
        .expect("persist variants");

    let persisted_job = store
        .get_job(&job.job_id)
        .expect("load job")
        .expect("job should exist");

    assert_eq!(
        persisted_job.status,
        local_music_remixer::services::task_orchestrator::JobStatus::Completed
    );
    assert_eq!(persisted_job.variants.len(), 1);
    assert_eq!(persisted_job.variants[0].name, "版本 A");

    let _ = std::fs::remove_file(db_path);
}
