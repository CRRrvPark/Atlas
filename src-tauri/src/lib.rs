mod office;

use tauri::Manager;
use tauri_plugin_autostart::MacosLauncher;
use tauri_plugin_autostart::ManagerExt;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_autostart::init(
            MacosLauncher::LaunchAgent,
            Some(vec![]),
        ))
        .manage(office::OfficeSidecar::default())
        .setup(|app| {
            #[cfg(not(debug_assertions))]
            {
                let window = app
                    .get_webview_window("main")
                    .expect("portrait office window");
                match office::start(app.handle()) {
                    Ok(port) => {
                        let url = format!("http://127.0.0.1:{port}/");
                        let _ = window.eval(&format!("window.location.replace('{url}')"));
                    }
                    Err(err) => {
                        let safe = err
                            .replace('\\', "\\\\")
                            .replace('`', "")
                            .replace('\'', "\\'");
                        let _ = window.eval(&format!(
                            "var el = document.getElementById('status'); if (el) el.textContent = '{safe}';"
                        ));
                    }
                }
            }
            let _ = app.autolaunch().enable();
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("Atlas office desktop")
        .run(|app, event| {
            if matches!(event, tauri::RunEvent::Exit | tauri::RunEvent::ExitRequested { .. }) {
                office::stop(app);
            }
        });
}
