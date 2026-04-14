from __future__ import annotations

import os
import sys
from pathlib import Path

ACE_STEP_GIT_SOURCE = "git+https://github.com/ace-step/ACE-Step.git"
LOCAL_ROOT_ENV = "LOCAL_MUSIC_REMIXER_ROOT_PATH"
LOCAL_MODELS_ENV = "LOCAL_MUSIC_REMIXER_MODELS_DIR"
LOCAL_BUNDLE_ENV = "LOCAL_MUSIC_REMIXER_BUNDLE_ID"
LOCAL_DOWNLOAD_SOURCE_ENV = "LOCAL_MUSIC_REMIXER_DOWNLOAD_SOURCE"


def default_cache_root() -> Path:
    override = os.getenv("LOCAL_MUSIC_REMIXER_CACHE_DIR")
    if override:
        return Path(override).expanduser()

    home = Path.home()
    if sys.platform == "darwin":
        return home / "Library" / "Caches" / "local-music-remixer"
    if sys.platform.startswith("win"):
        local_app_data = os.getenv("LOCALAPPDATA")
        if local_app_data:
            return Path(local_app_data).expanduser() / "local-music-remixer"
        return home / "AppData" / "Local" / "local-music-remixer"

    xdg_cache_home = os.getenv("XDG_CACHE_HOME")
    if xdg_cache_home:
        return Path(xdg_cache_home).expanduser() / "local-music-remixer"
    return home / ".cache" / "local-music-remixer"


def selected_bundle_id() -> str:
    return os.getenv(LOCAL_BUNDLE_ENV, "standard")


def selected_download_source() -> str:
    return os.getenv(LOCAL_DOWNLOAD_SOURCE_ENV, "modelscope")


def default_storage_root() -> Path:
    override = os.getenv(LOCAL_ROOT_ENV)
    if override:
        return Path(override).expanduser()

    return default_cache_root()


def default_models_dir() -> Path:
    override = os.getenv(LOCAL_MODELS_ENV)
    if override:
        return Path(override).expanduser()

    root_override = os.getenv(LOCAL_ROOT_ENV)
    if root_override:
        return Path(root_override).expanduser() / "models"

    return default_storage_root() / "models"


def models_dir_from_root(root_path: str | Path) -> Path:
    return Path(root_path).expanduser() / "models"
