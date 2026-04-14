import pytest

from ace_worker.bootstrap import download_selected_bundle
from ace_worker.bundles import BUNDLE_REGISTRY, resolve_bundle


def test_exposes_three_real_v15_bundles():
    assert set(BUNDLE_REGISTRY) == {"light", "standard", "high_quality"}
    assert resolve_bundle("light").config_path == "acestep-v15-xl-turbo"
    assert resolve_bundle("standard").config_path == "acestep-v15-xl-base"
    assert resolve_bundle("high_quality").config_path == "acestep-v15-xl-sft"


def test_resolves_language_model_pairs():
    high = resolve_bundle("high_quality")
    assert high.lm_model_path == "acestep-5Hz-lm-4B"


def test_builds_download_targets_under_selected_models_root(tmp_path):
    bundle = resolve_bundle("standard")
    plan = bundle.build_download_plan(tmp_path / "models")

    assert plan.config_target.as_posix().endswith("/models/acestep-v15-xl-base")
    assert plan.lm_target.as_posix().endswith("/models/acestep-5Hz-lm-1.7B")


def test_downloads_the_selected_bundle_into_the_models_root(monkeypatch, tmp_path):
    events = []
    downloads = []

    def fake_snapshot_download(repo_id, *, local_dir, **kwargs):
        downloads.append((repo_id, local_dir, kwargs.get("allow_patterns")))
        progress = kwargs["tqdm_class"](total=12)
        progress.set_description_str("model-00004-of-00004.safetensors")
        progress.update(4)
        progress.close()
        local_dir.mkdir(parents=True, exist_ok=True)
        return str(local_dir)

    monkeypatch.setattr("ace_worker.bootstrap.snapshot_download", fake_snapshot_download)

    download_selected_bundle(
        "standard",
        tmp_path / "models",
        emit=events.append,
        download_source="huggingface",
    )

    assert downloads == [
        ("ACE-Step/acestep-v15-xl-base", tmp_path / "models" / "acestep-v15-xl-base", None),
        (
            "ACE-Step/Ace-Step1.5",
            tmp_path / "models",
            ["acestep-5Hz-lm-1.7B/*", "acestep-5Hz-lm-1.7B/**/*"],
        ),
    ]
    assert events[-1]["status"] == "succeeded"
    assert events[-1]["step"] == "下载模型方案"
    assert any(
        event.get("download_telemetry", {}).get("current_file")
        == "model-00004-of-00004.safetensors"
        for event in events
    )
    assert any(
        event.get("download_telemetry", {}).get("completed_files") == 4 for event in events
    )


def test_downloads_from_modelscope_when_requested(monkeypatch, tmp_path):
    downloads = []
    events = []

    def fake_modelscope_download(source, *, local_dir, emit):
        downloads.append((source.repo_id, local_dir, source.source_subdir))
        emit(
            {
                "status": "running",
                "progress_percent": 72,
                "step": "下载模型方案",
                "message": "已完成 4/12 个文件，正在下载 model-00004-of-00004.safetensors。",
                "error_message": None,
                "download_telemetry": {
                    "current_file": "model-00004-of-00004.safetensors",
                    "current_model": "acestep-v15-xl-base",
                    "completed_files": 4,
                    "total_files": 12,
                    "bytes_per_second": 13002342,
                    "eta_seconds": 102,
                },
            }
        )
        local_dir.mkdir(parents=True, exist_ok=True)

    def fail_huggingface_download(*args, **kwargs):
        pytest.fail("should not use huggingface download path when modelscope is selected")

    monkeypatch.setattr(
        "ace_worker.bootstrap.download_snapshot_modelscope",
        fake_modelscope_download,
        raising=False,
    )
    monkeypatch.setattr(
        "ace_worker.bootstrap.download_snapshot_huggingface",
        fail_huggingface_download,
        raising=False,
    )

    download_selected_bundle(
        "standard",
        tmp_path / "models",
        emit=events.append,
        download_source="modelscope",
    )

    assert downloads == [
        ("ACE-Step/acestep-v15-xl-base", tmp_path / "models" / "acestep-v15-xl-base", None),
        (
            "ACE-Step/Ace-Step1.5",
            tmp_path / "models",
            "acestep-5Hz-lm-1.7B",
        ),
    ]
    assert any(
        event.get("download_telemetry", {}).get("eta_seconds") == 102 for event in events
    )
