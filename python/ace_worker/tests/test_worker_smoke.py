from fastapi.testclient import TestClient

from ace_worker.bootstrap import download_selected_bundle, install_acestep_package
from ace_worker.bundles import resolve_bundle
from ace_worker.worker import app, build_health_payload

client = TestClient(app)


def test_build_health_payload_reports_ready_when_model_layout_exists(tmp_path):
    bundle = resolve_bundle("standard")
    plan = bundle.build_download_plan(tmp_path)
    plan.config_target.mkdir(parents=True)
    plan.lm_target.mkdir(parents=True)

    payload = build_health_payload(
        model_dir=tmp_path,
        has_torch=True,
        has_acestep=True,
    )

    assert payload["has_default_model"] is True
    assert payload["status"] == "ready"


def test_download_selected_bundle_reports_progress(monkeypatch, tmp_path):
    events = []

    def fake_snapshot_download(repo_id, **kwargs):
        kwargs["local_dir"].mkdir(parents=True, exist_ok=True)
        progress = kwargs["tqdm_class"](total=2)
        progress.update(1)
        progress.update(1)
        progress.close()
        return str(kwargs["local_dir"])

    monkeypatch.setattr("ace_worker.bootstrap.snapshot_download", fake_snapshot_download)

    download_selected_bundle(
        "standard",
        tmp_path,
        emit=events.append,
        download_source="huggingface",
    )

    assert events[-1]["status"] == "succeeded"
    assert events[-1]["progress_percent"] == 100
    assert any(event["progress_percent"] >= 70 for event in events)


def test_generate_returns_a_graceful_error_when_pipeline_cannot_load(monkeypatch):
    def fail_pipeline():
        raise RuntimeError("ACE-Step pipeline is not installed")

    monkeypatch.setattr("ace_worker.worker.load_pipeline", fail_pipeline)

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
    assert response.json() == {
        "success": False,
        "audios": [],
        "error": "ACE-Step pipeline is not installed",
    }


def test_install_acestep_package_uses_uv_pip_with_current_python(monkeypatch):
    captured = {}
    events = []

    def fake_popen(cmd, **kwargs):
        captured["cmd"] = cmd

        class FakeProcess:
            stdout = iter(["Installing ACE-Step\n"])

            def wait(self):
                return 0

        return FakeProcess()

    monkeypatch.setattr("ace_worker.bootstrap.subprocess.Popen", fake_popen)

    install_acestep_package("/tmp/fake-python", emit=events.append)

    assert captured["cmd"][:4] == ["uv", "pip", "install", "--python"]
    assert captured["cmd"][4] == "/tmp/fake-python"
    assert captured["cmd"][-1] == "git+https://github.com/ace-step/ACE-Step.git"
    assert events[-1]["step"] == "安装 ACE-Step 依赖"
