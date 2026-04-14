use local_music_remixer::services::task_orchestrator::{
    build_generation_request, build_variants_from_worker_response, build_worker_generation_request,
    TaskStore, WorkerGeneratedAudio, WorkerGenerationResponse,
};

#[test]
fn builds_a_text_generation_request() {
    let request = build_generation_request("generate_from_text", "dreamy_pop", "night city");
    assert_eq!(request.task_type, "generate_from_text");
    assert_eq!(request.style_template, "dreamy_pop");
    assert_eq!(request.intent_text, "night city");
}

#[test]
fn builds_a_remix_generation_request() {
    let request = build_generation_request("remix", "lo_fi", "chill vibes");
    assert_eq!(request.task_type, "remix");
    assert_eq!(request.style_template, "lo_fi");
}

#[test]
fn lists_created_jobs_as_projects() {
    let store = TaskStore::new();
    let request = build_generation_request("text", "dreamy_pop", "night city");
    let job = store.create_job(request);

    let items = store.list_projects();

    assert_eq!(items.len(), 1);
    assert_eq!(items[0].job_id, job.job_id);
    assert_eq!(items[0].title, "梦幻流行");
}

#[test]
fn maps_text_requests_into_worker_payload() {
    let request = build_generation_request("text", "dreamy_pop", "night city");
    let payload = build_worker_generation_request(&request, "/tmp/output");

    assert_eq!(payload.task_type, "text2music");
    assert_eq!(payload.caption, "night city");
    assert_eq!(payload.style_template, "dreamy_pop");
    assert_eq!(payload.save_dir, "/tmp/output");
}

#[test]
fn builds_named_variants_from_worker_outputs() {
    let response = WorkerGenerationResponse {
        success: true,
        audios: vec![
            WorkerGeneratedAudio {
                path: "/tmp/output/a.mp3".to_string(),
                seed: Some(1),
            },
            WorkerGeneratedAudio {
                path: "/tmp/output/b.mp3".to_string(),
                seed: Some(2),
            },
        ],
        error: None,
    };

    let variants = build_variants_from_worker_response(&response);

    assert_eq!(variants.len(), 2);
    assert_eq!(variants[0].name, "版本 A");
    assert_eq!(variants[1].name, "版本 B");
}
