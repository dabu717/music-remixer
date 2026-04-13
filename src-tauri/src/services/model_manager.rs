use std::path::PathBuf;

/// Check if the ACE-Step model directory exists in the standard HuggingFace cache.
pub fn has_default_model() -> bool {
    if let Some(home) = dirs::home_dir() {
        let model_path = home
            .join(".cache")
            .join("huggingface")
            .join("hub")
            .join("models--ACE-Step--ACE-Step-v1-3.5B");
        model_path.exists()
    } else {
        false
    }
}

/// Return the expected model cache path for display in settings.
pub fn model_cache_path() -> PathBuf {
    dirs::home_dir()
        .unwrap_or_default()
        .join(".cache")
        .join("huggingface")
        .join("hub")
        .join("models--ACE-Step--ACE-Step-v1-3.5B")
}
