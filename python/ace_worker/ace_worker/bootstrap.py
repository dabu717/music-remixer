from __future__ import annotations

import argparse
import json
import subprocess
import sys
import threading
from pathlib import Path
from typing import Callable

from huggingface_hub import snapshot_download as huggingface_snapshot_download
from modelscope import snapshot_download as modelscope_snapshot_download
from modelscope.hub.api import HubApi
from modelscope.hub.callback import ProgressCallback
from tqdm.auto import tqdm

from .bundles import DownloadSource, resolve_bundle
from .config import (
    ACE_STEP_GIT_SOURCE,
    default_models_dir,
    models_dir_from_root,
    selected_bundle_id,
    selected_download_source,
)
from .probe import module_available

EventCallback = Callable[[dict], None]
snapshot_download = huggingface_snapshot_download


def emit_event(
    emit: EventCallback,
    *,
    status: str,
    progress_percent: int,
    step: str,
    message: str,
    error_message: str | None = None,
) -> None:
    emit(
        {
            "status": status,
            "progress_percent": progress_percent,
            "step": step,
            "message": message,
            "error_message": error_message,
        }
    )


def install_acestep_package(python_executable: str, *, emit: EventCallback) -> None:
    command = ["uv", "pip", "install", "--python", python_executable, ACE_STEP_GIT_SOURCE]
    emit_event(
        emit,
        status="running",
        progress_percent=35,
        step="安装 ACE-Step 依赖",
        message="正在安装官方 ACE-Step Python 包。",
    )

    process = subprocess.Popen(
        command,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
    )

    last_message = "正在安装官方 ACE-Step Python 包。"
    if process.stdout is not None:
        for raw_line in process.stdout:
            line = raw_line.strip()
            if not line:
                continue
            last_message = line
            emit_event(
                emit,
                status="running",
                progress_percent=48,
                step="安装 ACE-Step 依赖",
                message=line,
            )

    if process.wait() != 0:
        raise RuntimeError(last_message)

    emit_event(
        emit,
        status="running",
        progress_percent=55,
        step="安装 ACE-Step 依赖",
        message="ACE-Step 依赖安装完成。",
    )


def build_snapshot_progress_class(emit: EventCallback):
    class SnapshotProgressBar(tqdm):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, **kwargs)
            self._last_progress = -1

        def _publish(self, message: str) -> None:
            total = self.total or 1
            progress = min(95, 70 + int((self.n / total) * 25))
            if progress == self._last_progress:
                return

            self._last_progress = progress
            emit_event(
                emit,
                status="running",
                progress_percent=progress,
                step="下载模型方案",
                message=message,
            )

        def update(self, n=1):
            result = super().update(n)
            total = self.total or 1
            message = f"已完成 {int(self.n)}/{int(total)} 个模型文件。"
            self._publish(message)
            return result

        def close(self):
            self._publish("模型文件同步完成，正在校验目录布局。")
            return super().close()

    return SnapshotProgressBar


def build_modelscope_progress_callback(
    emit: EventCallback,
    *,
    total_files: int,
    total_bytes: int,
):
    lock = threading.Lock()
    state = {
        "downloaded_bytes": 0,
        "completed_files": 0,
        "last_progress": -1,
        "last_message": None,
    }

    class ModelScopeProgress(ProgressCallback):
        def __init__(self, filename: str, file_size: int):
            super().__init__(filename, file_size)
            self._filename = Path(filename).name
            self._ended = False

        def _publish(self, *, force: bool = False) -> None:
            byte_total = max(total_bytes, 1)
            progress = min(95, 70 + int((state["downloaded_bytes"] / byte_total) * 25))
            message = (
                f"已完成 {state['completed_files']}/{max(total_files, 1)} 个文件，"
                f"正在下载 {self._filename}。"
            )
            if not force and progress == state["last_progress"] and message == state["last_message"]:
                return

            state["last_progress"] = progress
            state["last_message"] = message
            emit_event(
                emit,
                status="running",
                progress_percent=progress,
                step="下载模型方案",
                message=message,
            )

        def update(self, size: int):
            with lock:
                state["downloaded_bytes"] += size
                self._publish()

        def end(self):
            with lock:
                if self._ended:
                    return
                self._ended = True
                state["completed_files"] += 1
                self._publish(force=True)

    return ModelScopeProgress


def resolve_download_source(download_source: str | None) -> str:
    normalized = (download_source or selected_download_source()).strip().lower()
    if normalized not in {"modelscope", "huggingface"}:
        raise RuntimeError(f"unsupported download source: {download_source}")
    return normalized


def download_selected_bundle(
    bundle_id: str,
    models_root: Path,
    *,
    emit: EventCallback,
    download_source: str | None = None,
) -> Path:
    bundle = resolve_bundle(bundle_id)
    resolved_models_root = Path(models_root)
    resolved_models_root.mkdir(parents=True, exist_ok=True)
    plan = bundle.build_download_plan(resolved_models_root)
    resolved_download_source = resolve_download_source(download_source)

    if plan.config_target.exists() and plan.lm_target.exists():
        emit_event(
            emit,
            status="succeeded",
            progress_percent=100,
            step="下载模型方案",
            message=f"{bundle.title} 方案模型已经存在，无需重复下载。",
        )
        return resolved_models_root

    emit_event(
        emit,
        status="running",
        progress_percent=65,
        step="下载模型方案",
        message=f"正在从 {describe_download_source(resolved_download_source)} 下载 {bundle.title} 方案模型。",
    )

    download_snapshot(
        plan.config_source,
        local_dir=plan.config_target,
        emit=emit,
        download_source=resolved_download_source,
    )
    emit_event(
        emit,
        status="running",
        progress_percent=82,
        step="下载模型方案",
        message=f"{bundle.config_path} 下载完成，继续下载语言模型。",
    )

    if plan.lm_source.source_subdir is None:
        download_snapshot(
            plan.lm_source,
            local_dir=plan.lm_target,
            emit=emit,
            download_source=resolved_download_source,
        )
    else:
        download_snapshot(
            plan.lm_source,
            local_dir=resolved_models_root,
            emit=emit,
            download_source=resolved_download_source,
        )

    emit_event(
        emit,
        status="succeeded",
        progress_percent=100,
        step="下载模型方案",
        message=f"{bundle.title} 方案模型已经准备完成。",
    )
    return resolved_models_root


def download_snapshot(
    source: DownloadSource,
    *,
    local_dir: Path,
    emit: EventCallback,
    download_source: str,
) -> None:
    if download_source == "modelscope":
        download_snapshot_modelscope(source, local_dir=local_dir, emit=emit)
        return

    download_snapshot_huggingface(source, local_dir=local_dir, emit=emit)


def download_snapshot_huggingface(source: DownloadSource, *, local_dir: Path, emit: EventCallback) -> None:
    kwargs = {
        "local_dir": local_dir,
        "max_workers": 4,
        "tqdm_class": build_snapshot_progress_class(emit),
    }
    if source.source_subdir is not None:
        kwargs["allow_patterns"] = [
            f"{source.source_subdir}/*",
            f"{source.source_subdir}/**/*",
        ]

    snapshot_download(source.repo_id, **kwargs)


def fetch_modelscope_file_stats(source: DownloadSource) -> tuple[int, int]:
    files = HubApi().get_model_files(
        source.repo_id,
        recursive=True,
        root=source.source_subdir,
    )
    relevant_files = [
        file_info
        for file_info in files
        if file_info.get("Type") == "blob"
        and (
            source.source_subdir is None
            or file_info.get("Path", "").startswith(f"{source.source_subdir}/")
        )
    ]

    total_bytes = sum(int(file_info.get("Size", 0)) for file_info in relevant_files)
    return len(relevant_files), total_bytes


def download_snapshot_modelscope(source: DownloadSource, *, local_dir: Path, emit: EventCallback) -> None:
    emit_event(
        emit,
        status="running",
        progress_percent=67,
        step="下载模型方案",
        message="正在从 ModelScope 获取模型文件清单。",
    )
    total_files, total_bytes = fetch_modelscope_file_stats(source)

    kwargs = {
        "local_dir": local_dir,
        "max_workers": 4,
        "progress_callbacks": [
            build_modelscope_progress_callback(
                emit,
                total_files=max(total_files, 1),
                total_bytes=max(total_bytes, 1),
            )
        ],
    }
    if source.source_subdir is not None:
        kwargs["allow_patterns"] = [
            f"{source.source_subdir}/*",
            f"{source.source_subdir}/**/*",
        ]

    modelscope_snapshot_download(source.repo_id, **kwargs)


def describe_download_source(download_source: str) -> str:
    if download_source == "huggingface":
        return "Hugging Face"
    return "ModelScope"


def run_repair(
    *,
    emit: EventCallback,
    python_executable: str | None = None,
    model_dir: Path | None = None,
    bundle_id: str | None = None,
    download_source: str | None = None,
) -> None:
    emit_event(
        emit,
        status="running",
        progress_percent=20,
        step="检查 ACE-Step 依赖",
        message="正在确认本地推理依赖是否已经安装。",
    )

    if not module_available("acestep"):
        install_acestep_package(python_executable or sys.executable, emit=emit)
    else:
        emit_event(
            emit,
            status="running",
            progress_percent=55,
            step="检查 ACE-Step 依赖",
            message="ACE-Step 依赖已经存在，开始准备模型文件。",
        )

    download_selected_bundle(
        bundle_id or selected_bundle_id(),
        model_dir or default_models_dir(),
        emit=emit,
        download_source=download_source,
    )


def emit_stdout(event: dict) -> None:
    print(json.dumps(event, ensure_ascii=False), flush=True)


def main() -> None:
    parser = argparse.ArgumentParser(description="Bootstrap the local ACE-Step runtime.")
    parser.add_argument("command", choices=["repair"])
    parser.add_argument("--bundle-id")
    parser.add_argument("--download-source")
    parser.add_argument("--root-path")
    args = parser.parse_args()

    if args.command != "repair":
        raise SystemExit(1)

    try:
        model_dir = models_dir_from_root(args.root_path) if args.root_path else None
        run_repair(
            emit=emit_stdout,
            model_dir=model_dir,
            bundle_id=args.bundle_id,
            download_source=args.download_source,
        )
    except Exception as error:  # pragma: no cover - CLI safety net
        emit_event(
            emit_stdout,
            status="failed",
            progress_percent=0,
            step="初始化失败",
            message=str(error),
            error_message=str(error),
        )
        raise SystemExit(1) from error


if __name__ == "__main__":
    main()
