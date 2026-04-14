from __future__ import annotations

from importlib.util import find_spec
from pathlib import Path

from .bundles import BUNDLE_REGISTRY, resolve_bundle
from .config import default_models_dir, selected_bundle_id


def module_available(module_name: str) -> bool:
    try:
        return find_spec(module_name) is not None
    except (ImportError, ValueError):
        return False


def model_layout_ready(model_dir: Path | None = None) -> bool:
    root = Path(model_dir) if model_dir is not None else default_models_dir()
    preferred_bundle_id = selected_bundle_id()

    if bundle_layout_ready(root, preferred_bundle_id):
        return True

    return any(
        bundle_id != preferred_bundle_id and bundle_layout_ready(root, bundle_id)
        for bundle_id in BUNDLE_REGISTRY
    )


def bundle_layout_ready(models_root: Path, bundle_id: str) -> bool:
    try:
        bundle = resolve_bundle(bundle_id)
    except KeyError:
        return False

    plan = bundle.build_download_plan(models_root)
    return plan.config_target.exists() and plan.lm_target.exists()


def build_probe_payload(
    *,
    model_dir: Path | None = None,
    has_torch: bool | None = None,
    has_acestep: bool | None = None,
) -> dict:
    resolved_model_dir = Path(model_dir) if model_dir is not None else default_models_dir()
    torch_available = module_available("torch") if has_torch is None else has_torch
    acestep_available = (
        module_available("acestep") if has_acestep is None else has_acestep
    )

    return {
        "has_audio_deps": torch_available and acestep_available,
        "has_torch": torch_available,
        "has_acestep": acestep_available,
        "has_default_model": model_layout_ready(resolved_model_dir),
        "model_dir": str(resolved_model_dir),
    }
