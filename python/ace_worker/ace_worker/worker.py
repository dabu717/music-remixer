from __future__ import annotations

import os
from pathlib import Path
from typing import Any

from fastapi import FastAPI
from pydantic import BaseModel, Field

from .config import default_models_dir
from .probe import build_probe_payload

app = FastAPI(title="ACE-Step Worker", version="0.2.0")
_PIPELINE: Any | None = None


class GenerationRequest(BaseModel):
    task_type: str = "text2music"
    caption: str = ""
    lyrics: str = ""
    instrumental: bool = False
    duration: float = 30.0
    batch_size: int = 1
    style_template: str = ""
    seed: int = -1
    src_audio: str | None = None
    reference_audio: str | None = None
    save_dir: str = "output"
    bpm: int | None = None
    keyscale: str | None = None
    timesignature: str | None = None
    vocal_language: str = "en"
    inference_steps: int | None = None
    thinking: bool = True
    audio_format: str = "wav"


class GenerationResult(BaseModel):
    success: bool
    audios: list[dict] = Field(default_factory=list)
    error: str | None = None


def build_health_payload(
    *,
    model_dir: Path | None = None,
    has_torch: bool | None = None,
    has_acestep: bool | None = None,
) -> dict:
    probe = build_probe_payload(
        model_dir=model_dir,
        has_torch=has_torch,
        has_acestep=has_acestep,
    )

    if probe["has_audio_deps"] and probe["has_default_model"]:
        status = "ready"
    elif probe["has_audio_deps"]:
        status = "degraded"
    else:
        status = "error"

    return {
        "status": status,
        "has_audio_deps": probe["has_audio_deps"],
        "has_torch": probe["has_torch"],
        "has_acestep": probe["has_acestep"],
        "has_default_model": probe["has_default_model"],
        "torch_device": "unknown",
        "gpu_memory_gb": 0.0,
    }


def load_pipeline():
    global _PIPELINE

    if _PIPELINE is not None:
        return _PIPELINE

    model_dir = default_models_dir()
    if not model_dir.exists():
        raise RuntimeError("ACE-Step model files are not available yet")

    from acestep.pipeline_ace_step import ACEStepPipeline

    _PIPELINE = ACEStepPipeline(
        checkpoint_dir=str(model_dir),
        torch_compile=False,
        cpu_offload=False,
    )
    return _PIPELINE


def build_generation_kwargs(req: GenerationRequest) -> dict:
    task = "text2music"
    kwargs: dict[str, Any] = {
        "format": req.audio_format,
        "audio_duration": req.duration,
        "prompt": req.caption,
        "lyrics": req.lyrics,
        "infer_step": req.inference_steps or 60,
        "manual_seeds": None if req.seed < 0 else [req.seed for _ in range(req.batch_size)],
        "batch_size": req.batch_size,
        "save_path": req.save_dir,
        "task": task,
    }

    if req.task_type == "cover":
        if not req.reference_audio:
            raise RuntimeError("cover requests require referenceAudio")
        kwargs["audio2audio_enable"] = True
        kwargs["ref_audio_input"] = req.reference_audio
    elif req.task_type == "repaint":
        if not req.src_audio:
            raise RuntimeError("repaint requests require srcAudio")
        kwargs["task"] = "repaint"
        kwargs["src_audio_path"] = req.src_audio

    return kwargs


@app.get("/health")
def health_check() -> dict:
    return build_health_payload()


@app.post("/generate")
def generate(req: GenerationRequest) -> GenerationResult:
    try:
        pipeline = load_pipeline()
        output_dir = Path(req.save_dir)
        output_dir.mkdir(parents=True, exist_ok=True)
        outputs = pipeline(**build_generation_kwargs(req))
    except Exception as error:
        return GenerationResult(success=False, error=str(error))

    audio_paths = [
        path
        for path in outputs
        if isinstance(path, str) and path.endswith(f".{req.audio_format}")
    ]

    if not audio_paths:
        return GenerationResult(
            success=False,
            error="ACE-Step did not return any audio output",
        )

    return GenerationResult(
        success=True,
        audios=[
            {
                "path": path,
                "seed": req.seed if req.seed >= 0 else None,
            }
            for path in audio_paths
        ],
    )


def main() -> None:
    import uvicorn

    port = int(os.environ.get("ACE_WORKER_PORT", "8765"))
    host = os.environ.get("ACE_WORKER_HOST", "127.0.0.1")
    uvicorn.run(app, host=host, port=port, log_level="info")


if __name__ == "__main__":
    main()
