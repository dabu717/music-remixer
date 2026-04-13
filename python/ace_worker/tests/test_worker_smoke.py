from ace_worker.worker import build_health_payload, app
from fastapi.testclient import TestClient

client = TestClient(app)


def test_build_health_payload_degraded():
    payload = build_health_payload(
        has_audio_deps=False, has_torch=True, has_acestep=False, has_default_model=False
    )
    assert payload["has_audio_deps"] is False
    assert payload["status"] == "error"  # missing audio deps = error


def test_build_health_payload_ready():
    payload = build_health_payload(
        has_audio_deps=True, has_torch=True, has_acestep=True, has_default_model=True
    )
    assert payload["has_audio_deps"] is True
    assert payload["status"] == "ready"


def test_build_health_payload_degraded_no_model():
    payload = build_health_payload(
        has_audio_deps=True, has_torch=True, has_acestep=True, has_default_model=False
    )
    assert payload["status"] == "degraded"


def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert "status" in data
    assert "has_audio_deps" in data
    assert "has_torch" in data


def test_generate_without_acestep():
    """Generation should fail gracefully when ACE-Step is not installed."""
    response = client.post(
        "/generate",
        json={
            "task_type": "text2music",
            "caption": "upbeat pop song",
            "duration": 10,
            "batch_size": 1,
        },
    )
    assert response.status_code == 200
    data = response.json()
    # Will fail because ACE-Step isn't installed in test env
    assert data["success"] is False
    assert data["error"] is not None
