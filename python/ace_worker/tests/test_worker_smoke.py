from ace_worker.worker import build_health_payload


def test_build_health_payload_degraded():
    payload = build_health_payload(has_audio_deps=False)
    assert payload["has_audio_deps"] is False
    assert payload["status"] == "degraded"


def test_build_health_payload_ready():
    payload = build_health_payload(has_audio_deps=True)
    assert payload["has_audio_deps"] is True
    assert payload["status"] == "ready"
