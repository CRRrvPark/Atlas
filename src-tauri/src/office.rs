#![cfg_attr(debug_assertions, allow(dead_code))]

use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream, ToSocketAddrs};
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::Mutex;
use std::time::{Duration, Instant};
use tauri::{AppHandle, Manager};

const DEFAULT_PORT: u16 = 3000;
const FALLBACK_PORT: u16 = 47821;

#[derive(Default)]
pub struct OfficeSidecar {
    child: Mutex<Option<Child>>,
}

pub fn start(app: &AppHandle) -> Result<u16, String> {
    let data = app.path().app_data_dir().map_err(|e| e.to_string())?;
    let config = app.path().app_config_dir().map_err(|e| e.to_string())?;
    std::fs::create_dir_all(&data).map_err(|e| e.to_string())?;
    std::fs::create_dir_all(&config).map_err(|e| e.to_string())?;

    load_env_file(&config.join("atlas.env"));
    load_env_file(&data.join("atlas.env"));

    let preferred = std::env::var("ATLAS_PORT")
        .ok()
        .and_then(|s| s.parse().ok())
        .unwrap_or(DEFAULT_PORT);

    if desk_ready(preferred, Duration::from_millis(400)) {
        return Ok(preferred);
    }

    let port = if port_openable(preferred) {
        preferred
    } else if port_openable(FALLBACK_PORT) {
        FALLBACK_PORT
    } else {
        return Err(format!(
            "Ports {preferred} and {FALLBACK_PORT} are busy. The office desk could not bind."
        ));
    };

    if desk_ready(port, Duration::from_millis(200)) {
        return Ok(port);
    }

    let office = office_dir(app).ok_or_else(|| {
        "The office server bundle is missing. On this machine run: npm install && npm run desktop:build"
            .to_string()
    })?;
    let server_js = office.join("server.js");
    if !server_js.is_file() {
        return Err(format!("Missing sidecar server.js at {}", server_js.display()));
    }

    let node = find_node().ok_or_else(|| {
        "Node.js 22 is required on this office computer so the local desk (and SQLite) can run when the network dies. Install Node 22 and keep `node` on PATH."
            .to_string()
    })?;

    let db = data.join("atlas.sqlite");
    let mut cmd = Command::new(&node);
    cmd.arg(&server_js)
        .current_dir(&office)
        .env("PORT", port.to_string())
        .env("HOSTNAME", "0.0.0.0")
        .env("DATABASE_PATH", &db)
        .env("NODE_ENV", "production")
        .stdout(Stdio::null())
        .stderr(Stdio::inherit());

    let child = cmd.spawn().map_err(|e| {
        format!(
            "Could not start the office desk with {}: {e}",
            node.display()
        )
    })?;

    if let Some(state) = app.try_state::<OfficeSidecar>() {
        *state.child.lock().expect("sidecar lock") = Some(child);
    }

    if !desk_ready(port, Duration::from_secs(25)) {
        stop(app);
        return Err(
            "The office desk process started but /api/desk never became ready.".to_string(),
        );
    }
    Ok(port)
}

pub fn stop(app: &AppHandle) {
    if let Some(state) = app.try_state::<OfficeSidecar>() {
        if let Some(mut child) = state.child.lock().expect("sidecar lock").take() {
            let _ = child.kill();
            let _ = child.wait();
        }
    }
}

fn office_dir(app: &AppHandle) -> Option<PathBuf> {
    let resource = app.path().resource_dir().ok()?;
    let candidates = [
        resource.join("office"),
        resource.join("resources").join("office"),
        resource.join("../office"),
    ];
    for dir in candidates {
        if dir.join("server.js").is_file() {
            return Some(dir);
        }
    }
    None
}

fn find_node() -> Option<PathBuf> {
    if let Ok(explicit) = std::env::var("ATLAS_NODE") {
        let path = PathBuf::from(explicit);
        if path.is_file() {
            return Some(path);
        }
    }
    find_on_path("node")
}

fn find_on_path(name: &str) -> Option<PathBuf> {
    let path = std::env::var_os("PATH")?;
    for dir in std::env::split_paths(&path) {
        let candidate = dir.join(name);
        if candidate.is_file() {
            return Some(candidate);
        }
        #[cfg(windows)]
        {
            let exe = dir.join(format!("{name}.exe"));
            if exe.is_file() {
                return Some(exe);
            }
        }
    }
    None
}

fn load_env_file(path: &Path) {
    let Ok(text) = std::fs::read_to_string(path) else {
        return;
    };
    for line in text.lines() {
        let line = line.trim();
        if line.is_empty() || line.starts_with('#') {
            continue;
        }
        let Some((key, value)) = line.split_once('=') else {
            continue;
        };
        let key = key.trim();
        if key.is_empty() || std::env::var_os(key).is_some() {
            continue;
        }
        let value = value.trim().trim_matches('"').trim_matches('\'');
        std::env::set_var(key, value);
    }
}

fn port_openable(port: u16) -> bool {
    TcpListener::bind(("127.0.0.1", port)).is_ok()
}

fn desk_ready(port: u16, timeout: Duration) -> bool {
    let deadline = Instant::now() + timeout;
    let addr = format!("127.0.0.1:{port}");
    while Instant::now() < deadline {
        if http_desk_ok(&addr) {
            return true;
        }
        std::thread::sleep(Duration::from_millis(200));
    }
    false
}

fn http_desk_ok(addr: &str) -> bool {
    let Ok(mut addrs) = addr.to_socket_addrs() else {
        return false;
    };
    let Some(sock) = addrs.next() else {
        return false;
    };
    let Ok(mut stream) = TcpStream::connect_timeout(&sock, Duration::from_millis(300)) else {
        return false;
    };
    let _ = stream.set_read_timeout(Some(Duration::from_millis(400)));
    if stream
        .write_all(b"GET /api/desk HTTP/1.0\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n")
        .is_err()
    {
        return false;
    }
    let mut buf = String::new();
    let _ = stream.read_to_string(&mut buf);
    buf.contains("200") || buf.contains("\"tasks\"")
}
