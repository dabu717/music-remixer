use crate::services::model_bundle_registry::recommend_bundle_id;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::cmp::Reverse;
use std::process::Command;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct DiskInfo {
    pub id: String,
    pub name: String,
    pub mount_point: String,
    pub writable: bool,
    pub free_bytes: u64,
    pub total_bytes: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MachineInspection {
    pub platform: String,
    pub chip_label: String,
    pub gpu_label: String,
    pub gpu_kind: String,
    pub vram_gb: Option<f32>,
    pub system_memory_gb: f32,
    pub recommended_bundle_id: String,
    pub recommended_disk_id: String,
    pub disks: Vec<DiskInfo>,
}

/// Sorts purely by available free bytes; writability or other install-plan decisions live elsewhere.
pub fn rank_disks(mut disks: Vec<DiskInfo>) -> Vec<DiskInfo> {
    disks.sort_by_key(|disk| Reverse(disk.free_bytes));
    disks
}

pub fn build_machine_inspection(
    platform: String,
    chip_label: String,
    gpu_label: String,
    gpu_kind: String,
    vram_gb: Option<f32>,
    system_memory_gb: f32,
    disks: Vec<DiskInfo>,
) -> Result<MachineInspection, String> {
    let ranked_disks = rank_disks(disks);
    let recommended_disk_id = ranked_disks
        .iter()
        .find(|disk| disk.writable)
        .or_else(|| ranked_disks.first())
        .map(|disk| disk.id.clone())
        .ok_or_else(|| "no usable disks detected".to_string())?;

    let mut inspection = MachineInspection {
        platform,
        chip_label,
        gpu_label,
        gpu_kind,
        vram_gb,
        system_memory_gb,
        recommended_bundle_id: String::new(),
        recommended_disk_id,
        disks: ranked_disks,
    };
    inspection.recommended_bundle_id = recommend_bundle_id(&inspection).to_string();

    Ok(inspection)
}

pub fn inspect_machine() -> Result<MachineInspection, String> {
    let platform = detect_platform();
    let chip_label = detect_chip_label(&platform)?;
    let system_memory_gb = detect_system_memory_gb(&platform)?;
    let disks = detect_disks(&platform)?;
    let (gpu_label, gpu_kind, vram_gb) = detect_gpu_profile(&platform, system_memory_gb)?;

    build_machine_inspection(
        platform,
        chip_label,
        gpu_label,
        gpu_kind,
        vram_gb,
        system_memory_gb,
        disks,
    )
}

fn detect_platform() -> String {
    match std::env::consts::OS {
        "macos" => "macos",
        "windows" => "windows",
        "linux" => "linux",
        other => other,
    }
    .to_string()
}

fn detect_chip_label(platform: &str) -> Result<String, String> {
    if platform == "macos" {
        return run_command("sysctl", &["-n", "machdep.cpu.brand_string"]);
    }

    Ok("Unknown CPU".to_string())
}

fn detect_system_memory_gb(platform: &str) -> Result<f32, String> {
    if platform == "macos" {
        let raw = run_command("sysctl", &["-n", "hw.memsize"])?;
        let bytes = raw
            .trim()
            .parse::<u64>()
            .map_err(|error| format!("failed to parse hw.memsize: {error}"))?;
        return Ok(bytes_to_gb(bytes));
    }

    Ok(0.0)
}

fn detect_gpu_profile(
    platform: &str,
    system_memory_gb: f32,
) -> Result<(String, String, Option<f32>), String> {
    if platform != "macos" {
        return Ok(("Unknown GPU".to_string(), "cpu_only".to_string(), None));
    }

    let raw = run_command("system_profiler", &["SPDisplaysDataType", "-json"])?;
    let value: Value = serde_json::from_str(&raw)
        .map_err(|error| format!("failed to parse display profile: {error}"))?;
    let first_gpu = value
        .get("SPDisplaysDataType")
        .and_then(Value::as_array)
        .and_then(|items| items.first())
        .and_then(Value::as_object)
        .ok_or_else(|| "display profile is missing GPU entries".to_string())?;

    let gpu_label = first_gpu
        .get("sppci_model")
        .and_then(Value::as_str)
        .or_else(|| first_gpu.get("_name").and_then(Value::as_str))
        .unwrap_or("Apple GPU")
        .to_string();
    let gpu_label_lower = gpu_label.to_lowercase();
    let gpu_kind = if gpu_label_lower.contains("apple") {
        "apple_silicon"
    } else if extract_vram_gb(first_gpu).is_some() {
        "discrete"
    } else {
        "integrated"
    };
    let vram_gb = if gpu_kind == "apple_silicon" {
        Some(system_memory_gb)
    } else {
        extract_vram_gb(first_gpu)
    };

    Ok((gpu_label, gpu_kind.to_string(), vram_gb))
}

fn detect_disks(platform: &str) -> Result<Vec<DiskInfo>, String> {
    if platform == "macos" {
        return detect_macos_disks();
    }

    Ok(vec![])
}

fn detect_macos_disks() -> Result<Vec<DiskInfo>, String> {
    let raw = run_command("df", &["-kP"])?;
    let mut disks = Vec::new();

    for line in raw.lines().skip(1) {
        let columns: Vec<_> = line.split_whitespace().collect();
        if columns.len() < 6 {
            continue;
        }

        let filesystem = columns[0];
        let mount_point = columns[5];
        if !filesystem.starts_with("/dev/") {
            continue;
        }
        if mount_point != "/" && !mount_point.starts_with("/Volumes/") {
            continue;
        }

        let total_bytes = columns[1]
            .parse::<u64>()
            .map(|value| value * 1024)
            .map_err(|error| format!("failed to parse disk total bytes: {error}"))?;
        let free_bytes = columns[3]
            .parse::<u64>()
            .map(|value| value * 1024)
            .map_err(|error| format!("failed to parse disk free bytes: {error}"))?;

        disks.push(DiskInfo {
            id: sanitize_disk_id(mount_point),
            name: disk_name_from_mount_point(mount_point),
            mount_point: mount_point.to_string(),
            writable: true,
            free_bytes,
            total_bytes,
        });
    }

    if disks.is_empty() {
        return Err("no installable disks found".to_string());
    }

    Ok(disks)
}

fn sanitize_disk_id(mount_point: &str) -> String {
    if mount_point == "/" {
        "disk-root".to_string()
    } else {
        mount_point
            .trim_start_matches('/')
            .replace('/', "-")
            .replace(' ', "_")
    }
}

fn disk_name_from_mount_point(mount_point: &str) -> String {
    if mount_point == "/" {
        "Macintosh HD".to_string()
    } else {
        mount_point
            .trim_end_matches('/')
            .rsplit('/')
            .next()
            .unwrap_or("External Disk")
            .to_string()
    }
}

fn extract_vram_gb(gpu: &serde_json::Map<String, Value>) -> Option<f32> {
    gpu.get("spdisplays_vram")
        .and_then(Value::as_str)
        .or_else(|| gpu.get("spdisplays_vram_shared").and_then(Value::as_str))
        .and_then(parse_capacity_label)
}

fn parse_capacity_label(raw: &str) -> Option<f32> {
    let normalized = raw.trim().to_lowercase();
    let number = normalized
        .split_whitespace()
        .next()
        .and_then(|value| value.parse::<f32>().ok())?;

    if normalized.contains("tb") {
        Some(number * 1024.0)
    } else if normalized.contains("mb") {
        Some(number / 1024.0)
    } else {
        Some(number)
    }
}

fn run_command(program: &str, args: &[&str]) -> Result<String, String> {
    let output = Command::new(program)
        .args(args)
        .output()
        .map_err(|error| format!("failed to run {program}: {error}"))?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        let stdout = String::from_utf8_lossy(&output.stdout);
        let message = stderr
            .lines()
            .chain(stdout.lines())
            .find(|line| !line.trim().is_empty())
            .unwrap_or("command failed");
        return Err(format!("{program} failed: {message}"));
    }

    Ok(String::from_utf8_lossy(&output.stdout).trim().to_string())
}

fn bytes_to_gb(bytes: u64) -> f32 {
    ((bytes as f64) / 1024_f64 / 1024_f64 / 1024_f64).round() as f32
}
