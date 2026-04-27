#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{fs, panic, path::PathBuf};

fn native_crash_log_path() -> PathBuf {
    std::env::temp_dir()
        .join("lumina-shell")
        .join("lumina-native-crash.log")
}

fn install_native_panic_logger() {
    panic::set_hook(Box::new(|panic_info| {
        let path = native_crash_log_path();
        if let Some(parent) = path.parent() {
            let _ = fs::create_dir_all(parent);
        }

        let location = panic_info
            .location()
            .map(|location| format!("{}:{}", location.file(), location.line()))
            .unwrap_or_else(|| "unknown".to_string());
        let message = panic_info
            .payload()
            .downcast_ref::<&str>()
            .map(|message| (*message).to_string())
            .or_else(|| panic_info.payload().downcast_ref::<String>().cloned())
            .unwrap_or_else(|| "native panic".to_string());
        let record = format!(
            "source=native-panic location={} message={}\n",
            location, message
        );
        let _ = fs::OpenOptions::new()
            .create(true)
            .append(true)
            .open(path)
            .and_then(|mut file| {
                use std::io::Write;
                file.write_all(record.as_bytes())
            });
    }));
}

fn main() {
    install_native_panic_logger();

    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init())
        .run(tauri::generate_context!())
        .expect("failed to run Lumina shell");
}
