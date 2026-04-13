"""
ACE-Step Worker HTTP Server

Wraps ACE-Step 1.5 inference behind a FastAPI server that the Rust
backend communicates with. Handles:
- Health checks and dependency detection
- Model initialization and status
- Music generation requests (text2music, cover, repaint)
"""

from __future__ import annotations

import os
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Optional

from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI(title="ACE-Step Worker", version="0.1.0")


# ---------------------------------------------------------------------------
# Health / dependency detection
# ---------------------------------------------------------------------------

class HealthPayload(BaseModel):
    status: str  # ready | degraded | error
    has_audio_deps: bool
    has_torch: bool
    has_acestep: bool
    has_default_model: bool
    torch_device: str
    gpu_memory_gb: float
    error: Optional[str] = None


def _check_torch() -> tuple[bool, str, float]:
    """Check if PyTorch is available and detect device."""
    try:
        import torch

        if hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
            return True, "mps", 0.0  # Apple Silicon unified memory
        if torch.cuda.is_available():
            gpu_mem = torch.cuda.get_device_properties(0).total_mem / (1024**3)
            return True, "cuda", gpu_mem
        return True, "cpu", 0.0
    except ImportError:
        return False, "cpu", 0.0


def _check_acestep() -> bool:
    """Check if ACE-Step 1.5 package is importable."""
    try:
        import acestep  # noqa: F401
        return True
    except ImportError:
        return False


def _check_audio_deps() -> bool:
    """Check if ffmpeg is available."""
    return shutil.which("ffmpeg") is not None


def _check_default_model() -> bool:
    """Check if the default ACE-Step model checkpoint exists."""
    try:
        from acestep.model_downloader import get_checkpoints_dir, check_main_model_exists
        checkpoints_dir = get_checkpoints_dir()
        return check_main_model_exists(checkpoints_dir)
    except Exception:
        return False


def build_health_payload(
    has_audio_deps: bool | None = None,
    has_torch: bool | None = None,
    has_acestep: bool | None = None,
    has_default_model: bool | None = None,
) -> dict:
    """Build a complete health payload with auto-detection when values are None."""
    if has_torch is None or has_audio_deps is None:
        _torch_ok, device, gpu_mem = _check_torch()
    else:
        _torch_ok, device, gpu_mem = has_torch, "cpu", 0.0

    if has_torch is None:
        has_torch = _torch_ok
    if has_audio_deps is None:
        has_audio_deps = _check_audio_deps()
    if has_acestep is None:
        has_acestep = _check_acestep()
    if has_default_model is None:
        has_default_model = _check_default_model() if has_acestep else False

    # Derive status
    if not has_torch or not has_audio_deps:
        status = "error"
    elif not has_acestep or not has_default_model:
        status = "degraded"
    else:
        status = "ready"

    return {
        "status": status,
        "has_audio_deps": has_audio_deps,
        "has_torch": has_torch,
        "has_acestep": has_acestep,
        "has_default_model": has_default_model,
        "torch_device": device,
        "gpu_memory_gb": gpu_mem,
    }


@app.get("/health")
def health_check() -> dict:
    """Return worker health and dependency status."""
    return build_health_payload()


# ---------------------------------------------------------------------------
# Generation
# ---------------------------------------------------------------------------

class GenerationRequest(BaseModel):
    task_type: str = "text2music"  # text2music | cover | repaint
    caption: str = ""
    lyrics: str = ""
    instrumental: bool = False
    duration: float = 30.0
    batch_size: int = 2
    style_template: str = ""
    seed: int = -1
    src_audio: Optional[str] = None
    reference_audio: Optional[str] = None
    save_dir: str = "output"
    # Advanced
    bpm: Optional[int] = None
    keyscale: Optional[str] = None
    timesignature: Optional[str] = None
    vocal_language: str = "en"
    inference_steps: Optional[int] = None
    thinking: bool = True
    audio_format: str = "mp3"


class GenerationResult(BaseModel):
    success: bool
    audios: list[dict] = []
    error: Optional[str] = None


# Singleton pipeline state
_pipeline_state: dict = {"initialized": False, "dit_handler": None, "llm_handler": None}


def _ensure_pipeline():
    """Lazy-initialize ACE-Step handlers on first generation request."""
    if _pipeline_state["initialized"]:
        return

    try:
        from acestep.handler import AceStepHandler
        from acestep.llm_inference import LLMHandler
        from acestep.gpu_config import get_gpu_config, set_global_gpu_config, is_mps_platform
        from acestep.model_downloader import (
            ensure_main_model,
            get_checkpoints_dir,
            check_main_model_exists,
        )

        gpu_config = get_gpu_config()
        set_global_gpu_config(gpu_config)
        mps_available = is_mps_platform()

        checkpoints_dir = get_checkpoints_dir()
        if not check_main_model_exists(checkpoints_dir):
            success, msg = ensure_main_model(checkpoints_dir)
            if not success:
                raise RuntimeError(f"Failed to download model: {msg}")

        dit_handler = AceStepHandler()
        llm_handler = LLMHandler()

        # Detect device
        import torch
        if mps_available:
            device = "mps"
        elif torch.cuda.is_available():
            device = "cuda"
        else:
            device = "cpu"

        auto_offload = (not mps_available) and gpu_config.gpu_memory_gb > 0 and gpu_config.gpu_memory_gb < 16

        # Select backend
        if mps_available:
            try:
                import mlx.core  # noqa: F401
                backend = "mlx"
            except ImportError:
                backend = "vllm"
        else:
            backend = "vllm"

        # Auto-select model
        available_models = dit_handler.get_available_acestep_v15_models()
        config_path = "acestep-v15-turbo"
        if available_models:
            if "acestep-v15-turbo" in available_models:
                config_path = "acestep-v15-turbo"
            else:
                config_path = available_models[0]

        use_flash_attention = dit_handler.is_flash_attention_available(device)

        dit_handler.initialize_service(
            project_root=str(Path(__file__).parent.parent.parent),
            config_path=config_path,
            device=device,
            use_flash_attention=use_flash_attention,
            compile_model=False,
            offload_to_cpu=auto_offload,
            offload_dit_to_cpu=False,
        )

        # Initialize LM if available
        if gpu_config.init_lm_default:
            available_lm = llm_handler.get_available_5hz_lm_models()
            if available_lm:
                llm_handler.initialize(
                    checkpoint_dir=str(checkpoints_dir),
                    lm_model_path=available_lm[0],
                    backend=backend,
                    device=device,
                    offload_to_cpu=auto_offload,
                    dtype=None,
                )

        _pipeline_state["dit_handler"] = dit_handler
        _pipeline_state["llm_handler"] = llm_handler
        _pipeline_state["initialized"] = True

    except Exception as e:
        raise RuntimeError(f"Pipeline initialization failed: {e}")


@app.post("/generate")
def generate(req: GenerationRequest) -> GenerationResult:
    """Generate music using ACE-Step."""
    try:
        _ensure_pipeline()
    except RuntimeError as e:
        return GenerationResult(success=False, error=str(e))

    try:
        from acestep.inference import GenerationParams, GenerationConfig, generate_music

        params = GenerationParams(
            task_type=req.task_type,
            caption=req.caption,
            lyrics=req.lyrics,
            instrumental=req.instrumental,
            duration=req.duration,
            seed=req.seed,
            bpm=req.bpm,
            keyscale=req.keyscale,
            timesignature=req.timesignature,
            vocal_language=req.vocal_language,
            src_audio=req.src_audio,
            reference_audio=req.reference_audio,
            thinking=req.thinking,
            inference_steps=req.inference_steps,
        )

        config = GenerationConfig(
            batch_size=req.batch_size,
            audio_format=req.audio_format,
        )

        result = generate_music(
            _pipeline_state["dit_handler"],
            _pipeline_state["llm_handler"],
            params,
            config,
            save_dir=req.save_dir,
        )

        if result.success:
            audios = []
            for audio in result.audios:
                audios.append({
                    "path": audio["path"],
                    "seed": audio["params"]["seed"],
                })
            return GenerationResult(success=True, audios=audios)
        else:
            return GenerationResult(success=False, error=result.error or result.status_message)

    except Exception as e:
        return GenerationResult(success=False, error=str(e))


# ---------------------------------------------------------------------------
# Model management
# ---------------------------------------------------------------------------

@app.post("/download-model")
def download_model() -> dict:
    """Trigger model download if not already present."""
    try:
        from acestep.model_downloader import ensure_main_model, get_checkpoints_dir
        checkpoints_dir = get_checkpoints_dir()
        success, msg = ensure_main_model(checkpoints_dir)
        return {"success": success, "message": msg}
    except ImportError:
        return {"success": False, "message": "ACE-Step not installed"}
    except Exception as e:
        return {"success": False, "message": str(e)}


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------

def main():
    """Start the worker HTTP server."""
    import uvicorn

    port = int(os.environ.get("ACE_WORKER_PORT", "8765"))
    host = os.environ.get("ACE_WORKER_HOST", "127.0.0.1")
    print(f"Starting ACE-Step Worker on {host}:{port}")
    uvicorn.run(app, host=host, port=port, log_level="info")


if __name__ == "__main__":
    main()
