use local_music_remixer::services::task_orchestrator::build_generation_request;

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
