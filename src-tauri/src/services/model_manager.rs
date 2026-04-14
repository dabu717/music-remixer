use std::path::PathBuf;

use crate::services::model_bundle_registry::bundle_registry;
use crate::services::onboarding_manager::{
    load_onboarding_config, onboarding_config_path, OnboardingConfig,
};

pub fn model_cache_path() -> PathBuf {
    dirs::cache_dir()
        .unwrap_or_else(std::env::temp_dir)
        .join("local-music-remixer")
        .join("models")
}

pub fn has_default_model() -> bool {
    if let Ok(config) = load_onboarding_config(onboarding_config_path()) {
        if has_installed_bundle_for_config(&config) {
            return true;
        }
    }

    has_registered_bundle_under(&model_cache_path())
}

pub fn has_installed_bundle_for_config(config: &OnboardingConfig) -> bool {
    let Some(models_path) = config.models_path.as_ref() else {
        return false;
    };
    let Some(bundle_id) = config.selected_bundle_id.as_ref() else {
        return false;
    };

    let Some(bundle) = bundle_registry()
        .into_iter()
        .find(|bundle| &bundle.id == bundle_id)
    else {
        return false;
    };

    let models_root = PathBuf::from(models_path);
    bundle_layout_ready(&models_root, &bundle.config_path, &bundle.lm_model_path)
}

fn has_registered_bundle_under(models_root: &PathBuf) -> bool {
    bundle_registry()
        .into_iter()
        .any(|bundle| bundle_layout_ready(models_root, &bundle.config_path, &bundle.lm_model_path))
}

fn bundle_layout_ready(models_root: &PathBuf, config_path: &str, lm_model_path: &str) -> bool {
    models_root.join(config_path).exists() && models_root.join(lm_model_path).exists()
}
