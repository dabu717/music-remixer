use serde::{Deserialize, Serialize};
use std::env;
use std::fs::{self, File};
use std::io::{self, ErrorKind};
use std::path::{Path, PathBuf};

use crate::services::system_inspector::DiskInfo;

#[derive(Clone, Copy, Debug, Default, Serialize, Deserialize, PartialEq, Eq)]
pub enum DownloadSource {
    #[default]
    #[serde(rename = "modelscope")]
    ModelScope,
    #[serde(rename = "huggingface")]
    HuggingFace,
}

impl DownloadSource {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::ModelScope => "modelscope",
            Self::HuggingFace => "huggingface",
        }
    }
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct OnboardingConfig {
    pub completed: bool,
    pub selected_disk_id: Option<String>,
    pub root_path: Option<String>,
    pub models_path: Option<String>,
    pub library_path: Option<String>,
    pub db_path: Option<String>,
    pub cache_path: Option<String>,
    pub logs_path: Option<String>,
    pub selected_bundle_id: Option<String>,
    #[serde(default)]
    pub download_source: DownloadSource,
}

impl Default for OnboardingConfig {
    fn default() -> Self {
        Self {
            completed: false,
            selected_disk_id: None,
            root_path: None,
            models_path: None,
            library_path: None,
            db_path: None,
            cache_path: None,
            logs_path: None,
            selected_bundle_id: None,
            download_source: DownloadSource::default(),
        }
    }
}

pub fn onboarding_config_path() -> PathBuf {
    let mut base = dirs::config_dir().unwrap_or_else(env::temp_dir);
    base.push("local-music-remixer");
    base.push("onboarding.json");
    base
}

pub fn load_onboarding_config(path: impl AsRef<Path>) -> io::Result<OnboardingConfig> {
    let path = path.as_ref();
    match File::open(path) {
        Ok(file) => serde_json::from_reader(file)
            .map_err(|error| io::Error::new(ErrorKind::InvalidData, error)),
        Err(error) if error.kind() == ErrorKind::NotFound => Ok(OnboardingConfig::default()),
        Err(error) => Err(error),
    }
}

pub fn save_onboarding_config(path: impl AsRef<Path>, config: &OnboardingConfig) -> io::Result<()> {
    let path = path.as_ref();
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)?;
    }

    let temp_path = path.with_extension("json.tmp");
    let temp_file = File::create(&temp_path)?;
    serde_json::to_writer_pretty(temp_file, config)
        .map_err(|error| io::Error::new(ErrorKind::Other, error))?;

    fs::rename(&temp_path, path).map_err(|rename_error| {
        let _ = fs::remove_file(&temp_path);
        rename_error
    })
}

pub fn derive_entry_route(config: &OnboardingConfig) -> &'static str {
    if config.completed {
        "/"
    } else {
        "/onboarding"
    }
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct MachineInspectionSnapshot {
    pub recommended_disk_id: String,
    pub disks: Vec<DiskInfo>,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct InstallPlanRequest {
    pub selected_disk_id: Option<String>,
    pub custom_root_path: Option<String>,
    pub bundle_id: String,
    #[serde(default)]
    pub download_source: DownloadSource,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct InstallPlan {
    pub selected_disk_id: String,
    pub root_path: String,
    pub models_path: String,
    pub library_path: String,
    pub db_path: String,
    pub cache_path: String,
    pub logs_path: String,
    pub bundle_id: String,
    pub download_source: DownloadSource,
}

pub fn build_install_plan(
    inspection: &MachineInspectionSnapshot,
    request: InstallPlanRequest,
) -> Result<InstallPlan, String> {
    let selected_disk_id = request
        .selected_disk_id
        .unwrap_or_else(|| inspection.recommended_disk_id.clone());
    let root_path = match request.custom_root_path {
        Some(custom_root_path) => normalize_root_path(&custom_root_path),
        None => derive_default_root_path(inspection, &selected_disk_id)?,
    };

    Ok(InstallPlan {
        selected_disk_id,
        models_path: format!("{root_path}/models"),
        library_path: format!("{root_path}/library"),
        db_path: format!("{root_path}/db/app.sqlite"),
        cache_path: format!("{root_path}/cache"),
        logs_path: format!("{root_path}/logs"),
        root_path,
        bundle_id: request.bundle_id,
        download_source: request.download_source,
    })
}

fn derive_default_root_path(
    inspection: &MachineInspectionSnapshot,
    selected_disk_id: &str,
) -> Result<String, String> {
    let disk = inspection
        .disks
        .iter()
        .find(|disk| disk.id == selected_disk_id)
        .ok_or_else(|| format!("selected disk not found: {selected_disk_id}"))?;

    if !disk.writable {
        return Err(format!("selected disk is not writable: {selected_disk_id}"));
    }

    Ok(format!(
        "{}/local-music-remixer",
        disk.mount_point.trim_end_matches('/')
    ))
}

fn normalize_root_path(path: &str) -> String {
    let trimmed = path.trim_end_matches('/');
    if trimmed.is_empty() {
        "/".to_string()
    } else {
        trimmed.to_string()
    }
}

pub fn mark_onboarding_complete(
    mut config: OnboardingConfig,
    selected_disk_id: String,
    root_path: String,
    bundle_id: String,
    download_source: DownloadSource,
) -> OnboardingConfig {
    config.completed = true;
    config.selected_disk_id = Some(selected_disk_id);
    config.root_path = Some(root_path.clone());
    config.models_path = Some(format!("{root_path}/models"));
    config.library_path = Some(format!("{root_path}/library"));
    config.db_path = Some(format!("{root_path}/db/app.sqlite"));
    config.cache_path = Some(format!("{root_path}/cache"));
    config.logs_path = Some(format!("{root_path}/logs"));
    config.selected_bundle_id = Some(bundle_id);
    config.download_source = download_source;
    config
}
