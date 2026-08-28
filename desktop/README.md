# Atlas office desktop

This is how Matt runs the Crooked River Ranch desk. A real installed application on the tall portrait monitor. Double-click Atlas. No Chrome, no address bar, no “open localhost”.

Browser / `npm run dev` is a build target for the Next/SQLite sidecar. It is not the product.

## What it is

Tauri 2 wraps the existing Atlas web desk. On launch the app:

1. Reads `atlas.env` from the app data directory (so `XAI_API_KEY` stays on this machine).
2. Starts the Next standalone sidecar with `node`, `HOSTNAME=0.0.0.0`, `PORT=3000` (or `47821` if 3000 is busy), `DATABASE_PATH` in app data.
3. Waits until `GET /api/desk` answers.
4. Loads that local desk in a chrome-less portrait-first window (1080×1760, min 720×1100). OS window frame only — no browser chrome.
5. Enables a login item / Launch Agent on macOS so the desk can come up with the machine.

The window always loads `127.0.0.1`. The sidecar also binds `0.0.0.0:3000` so a LAN fallback still works. The public hostname `desk.crookedriverranchrv.com` is for the **phone** (`/api` only) through cloudflared — not a website, not the marketing Netlify site. See `cloudflared/README.md`. The office PC must stay on.

## Build the installer (on the office OS)

```bash
npm install
npm run desktop:build
```

Or `npm run desktop:package` — same build, then prints the paths under `src-tauri/target/release/bundle/`.

| Office OS | Artifact |
| --- | --- |
| macOS | `.app` / `.dmg` |
| Windows | `.msi` / `.exe` |
| Linux | `.deb` / `.rpm` (AppImage is not built — linuxdeploy/FUSE failed on this VM) |

Native pieces (`better-sqlite3`, WebView, codesign) match the machine that runs `desktop:build`. Build Mac on a Mac. This Linux VM can produce a Linux package only.

**Build** needs Node 22 and Rust 1.88 (`src-tauri/rust-toolchain.toml`). **Run** needs Node 22 on PATH. The window is Tauri; the desk process is the bundled Next server.

## Dev (not how he operates the park)

```bash
npm run desktop
```

Opens the Tauri window against `npm run dev` at `http://127.0.0.1:3000`.

## Secrets

Never put `XAI_API_KEY` in the iPhone app. On the office computer:

```
# macOS
~/Library/Application Support/park.crr.atlas.desk/atlas.env
```

```
ATLAS_TZ=America/Los_Angeles
XAI_API_KEY=
CLOUDFLARE_TUNNEL_TOKEN=
```

Park Gmail / Zoho OAuth is still blocked. Live bench is still not linked. See the root README.
