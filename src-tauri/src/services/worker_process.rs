use std::process::Command;

pub fn check_python_available() -> bool {
    Command::new("python3")
        .arg("--version")
        .output()
        .map(|o| o.status.success())
        .unwrap_or(false)
}

pub fn start_worker(_worker_path: &str) -> Result<(), String> {
    // Stub: will spawn Python worker process in a later iteration
    if !check_python_available() {
        return Err("Python 3 is not available".to_string());
    }
    Ok(())
}
