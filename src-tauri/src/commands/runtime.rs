use crate::app_state::AppState;
use crate::services::runtime_manager::{
    build_runtime_summary, failed_runtime_repair_status, RuntimeRepairStatus, RuntimeSummary,
};
use crate::services::worker_process::{
    check_python_available, check_uv_available, default_worker_dir, inspect_runtime, repair_runtime,
};
use std::sync::{Arc, Mutex};
use std::thread;
use tauri::State;

#[tauri::command]
pub fn get_runtime_summary(state: State<'_, AppState>) -> RuntimeSummary {
    let worker_dir = default_worker_dir();
    let inspection = inspect_runtime(&worker_dir);
    let repair_status = state
        .runtime_repair_status
        .lock()
        .ok()
        .map(|status| status.clone());

    build_runtime_summary(inspection, repair_status.as_ref())
}

#[tauri::command]
pub fn start_runtime_repair(state: State<'_, AppState>) -> RuntimeRepairStatus {
    if !check_python_available() || !check_uv_available() {
        let failed = failed_runtime_repair_status(
            "准备 Python 运行时失败",
            "未检测到可用的 Python 3 或 uv。",
        );
        set_runtime_repair_status(&state.runtime_repair_status, failed.clone());
        return failed;
    }

    let current = get_runtime_repair_status_from_arc(&state.runtime_repair_status);
    if current.status == "running" {
        return current;
    }

    if let Ok(mut worker) = state.worker_process.lock() {
        worker.stop();
    }

    let worker_dir = default_worker_dir();
    let repair_state = Arc::clone(&state.runtime_repair_status);
    let starting_status = RuntimeRepairStatus {
        status: "running".to_string(),
        progress_percent: 2,
        step: "准备初始化环境".to_string(),
        message: "正在启动本地模型初始化任务。".to_string(),
        error_message: None,
    };
    set_runtime_repair_status(&repair_state, starting_status.clone());

    thread::spawn(move || {
        let _ = repair_runtime(&worker_dir, repair_state);
    });

    starting_status
}

#[tauri::command]
pub fn get_runtime_repair_status(state: State<'_, AppState>) -> RuntimeRepairStatus {
    get_runtime_repair_status_from_arc(&state.runtime_repair_status)
}

fn get_runtime_repair_status_from_arc(
    repair_state: &Arc<Mutex<RuntimeRepairStatus>>,
) -> RuntimeRepairStatus {
    repair_state
        .lock()
        .map(|status| status.clone())
        .unwrap_or_else(|_| {
            failed_runtime_repair_status("读取修复状态失败", "无法访问运行时修复状态。")
        })
}

fn set_runtime_repair_status(
    repair_state: &Arc<Mutex<RuntimeRepairStatus>>,
    status: RuntimeRepairStatus,
) {
    if let Ok(mut current) = repair_state.lock() {
        *current = status;
    }
}
