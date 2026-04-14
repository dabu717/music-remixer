from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class DownloadSource:
    repo_id: str
    source_subdir: str | None = None


@dataclass(frozen=True)
class BundleDownloadPlan:
    config_target: Path
    lm_target: Path
    config_source: DownloadSource
    lm_source: DownloadSource


@dataclass(frozen=True)
class BundleDefinition:
    bundle_id: str
    title: str
    config_path: str
    lm_model_path: str
    config_source: DownloadSource
    lm_source: DownloadSource

    def build_download_plan(self, models_root: Path) -> BundleDownloadPlan:
        return BundleDownloadPlan(
            config_target=models_root / self.config_path,
            lm_target=models_root / self.lm_model_path,
            config_source=self.config_source,
            lm_source=self.lm_source,
        )


BUNDLE_REGISTRY: dict[str, BundleDefinition] = {
    "light": BundleDefinition(
        bundle_id="light",
        title="轻量",
        config_path="acestep-v15-xl-turbo",
        lm_model_path="acestep-5Hz-lm-0.6B",
        config_source=DownloadSource(repo_id="ACE-Step/acestep-v15-xl-turbo"),
        lm_source=DownloadSource(repo_id="ACE-Step/acestep-5Hz-lm-0.6B"),
    ),
    "standard": BundleDefinition(
        bundle_id="standard",
        title="标准",
        config_path="acestep-v15-xl-base",
        lm_model_path="acestep-5Hz-lm-1.7B",
        config_source=DownloadSource(repo_id="ACE-Step/acestep-v15-xl-base"),
        lm_source=DownloadSource(
            repo_id="ACE-Step/Ace-Step1.5",
            source_subdir="acestep-5Hz-lm-1.7B",
        ),
    ),
    "high_quality": BundleDefinition(
        bundle_id="high_quality",
        title="高质量",
        config_path="acestep-v15-xl-sft",
        lm_model_path="acestep-5Hz-lm-4B",
        config_source=DownloadSource(repo_id="ACE-Step/acestep-v15-xl-sft"),
        lm_source=DownloadSource(repo_id="ACE-Step/acestep-5Hz-lm-4B"),
    ),
}


def resolve_bundle(bundle_id: str) -> BundleDefinition:
    return BUNDLE_REGISTRY[bundle_id]
