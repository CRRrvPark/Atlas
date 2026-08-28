# Atlas

CRR Park Office. Park-owned desk software for one operator at Crooked River Ranch RV Park.

This is the home repo. It is **not** Strata, **not** a property-management system, **not** Rimrock, and **not** personal software. Firefly remains the source of truth for imported park history. This slice does not import PMS history and does not claim cutover.

Matt runs the park from two installed applications:

1. **Office desktop** — a real installed app on the dedicated tall portrait monitor. Double-click Atlas (or a login item). No Chrome, no address bar, no “open localhost”.
2. **iPhone** — the native SwiftUI voice app. Two-way Grok voice. Not a PWA, not Safari, not the full desk UI.

Browser / `npm run dev` is a **build target underneath**. It is not the product.

## How he installs and runs the office desktop

The desk is a Tauri window around the existing Next.js + SQLite office. On launch it starts a local sidecar on this machine (`0.0.0.0:3000` so the iPhone can reach it on the LAN; the window loads `127.0.0.1`). SQLite lives in the app data directory. The network can die; the office computer keeps working.

**Build the installer on the office computer’s OS.** `better-sqlite3` and the window shell are native. A Linux package from this VM will not run on a Mac.

```bash
cp .env.example .env.local   # optional for the Next build target
npm install
npm run desktop:build
```

Installers land under `src-tauri/target/release/bundle/`:

| Office OS | What to install |
| --- | --- |
| macOS | `.dmg` / `.app` — drag Atlas into Applications. Optional: keep in Login Items so the portrait monitor comes up with the desk. The build also enables a Launch Agent. |
| Windows | `.msi` / `.exe` from the same command |
| Linux | `.deb` (this environment produced `Atlas_0.1.0_amd64.deb`). AppImage is skipped — linuxdeploy/FUSE is unreliable here. |

Then double-click **Atlas**. The first window is the portrait desk. There is no browser chrome.

Put park secrets in the desktop env file (created next to the local database), not in the iPhone app:

| OS | `atlas.env` |
| --- | --- |
| macOS | `~/Library/Application Support/park.crr.atlas.desk/atlas.env` |
| Windows | `%APPDATA%\park.crr.atlas.desk\atlas.env` |
| Linux | `~/.local/share/park.crr.atlas.desk/atlas.env` |

```
ATLAS_TZ=America/Los_Angeles
XAI_API_KEY=
```

`XAI_API_KEY` stays on the office machine. It is used only to mint ephemeral xAI tokens for the phone and the desk.

While developing the web build target (not how he runs the park):

```bash
npm run dev          # http://localhost:3000 — build target only
npm run desktop      # Tauri window against that dev server
npm test
npm run build
```

**To build** the installer: Node.js 22 and Rust 1.88 (`rustup` will read `src-tauri/rust-toolchain.toml`). **To run** the installed app: Node.js 22 must stay on PATH. The window is Tauri; `node` starts the local Next/SQLite sidecar. It does not open Chrome.

## How he installs the iPhone voice app

Voice is the product on the phone. Source is `ios/AtlasVoice.xcodeproj`. Bundle ID `park.crr.atlas.voice`.

This Linux VM **cannot codesign an iOS `.ipa`**. A signed archive / TestFlight build needs the **mobile-ios-mac** pool (or any Mac with Xcode 16+ and a signing team).

1. Install and run the Atlas **desktop** app on the office computer. The sidecar stays on `127.0.0.1`. The office PC must stay on for the phone.
2. Mint a device token on that machine (see below).
3. On a Mac: open `ios/AtlasVoice.xcodeproj`.
4. Signing & Capabilities → your Apple ID / team.
5. Plug in the iPhone, trust the computer, Run.
6. Settings → office URL defaults to `https://desk.crookedriverranchrv.com`. Paste the device token. Check office.
7. If `XAI_API_KEY` is set on the office machine, tap Talk. If not, the app says live voice is blocked; text / Read Today still hit the desk.

LAN (`http://192.168.x.x:3000`) still works as a fallback while DNS is missing. The product path is the public hostname + device token, not Safari and not a PWA.

Live speech uses the documented xAI path only: `wss://api.x.ai/v1/realtime`, model `grok-voice-think-fast-2.0`, tokens from office `POST /api/voice/token` (server calls `POST https://api.x.ai/v1/realtime/client_secrets`). The iPhone binary never contains `XAI_API_KEY`.

Details: [`ios/README.md`](ios/README.md), [`desktop/README.md`](desktop/README.md), and [`cloudflared/README.md`](cloudflared/README.md).

## Public API door (phone, not a website)

Approved hostname: **`desk.crookedriverranchrv.com`**. That name **does not exist in DNS yet**. This VM cannot create it. Do not invent that the record is live.

- Public surface is **`/api` only**. No desk UI, no marketing page, `noindex` on any HTML that leaks out (empty **401**).
- Office Tauri stays local-first (`127.0.0.1` sidecar). The hostname is for the **iPhone**. Do not turn the desk into a website.
- Guest marketing site **`www.crookedriverranchrv.com` stays untouched**. Do not deploy Atlas to Netlify. Do not use the HOA domain `crookedriverranch.com`.
- Cloudflare Access is the **human/browser wall**. Installed apps send an Atlas **device token** (`X-Atlas-Device-Token` / `Authorization: Bearer`), not a browser cookie.
- Park work identities only: rv-park Gmail + Zoho, conceptually. Those mailbox addresses are **not in this repo** — they are not invented. Personal Gmail `mathew.birchard25@gmail.com` is refused everywhere.

### Mint a device token (office machine)

```bash
# Point at the same SQLite the desktop app uses:
# macOS: ~/Library/Application Support/park.crr.atlas.desk/atlas.sqlite
DATABASE_PATH="$HOME/Library/Application Support/park.crr.atlas.desk/atlas.sqlite" \
  npm run token:mint -- --label "Matt iPhone" --identity iphone
```

`--identity` is one of: `iphone`, `desk`, `park-gmail`, `park-zoho`. The plaintext token is printed once. Paste it into the iPhone Settings field. The hash stays in local SQLite. Identity `desk` is for a later second desk.

### Run the tunnel (office machine)

1. Install `cloudflared` on the office computer.
2. Do the Cloudflare Zero Trust clicks in [`cloudflared/README.md`](cloudflared/README.md). Paste `CLOUDFLARE_TUNNEL_TOKEN` into `atlas.env`.
3. With Atlas desktop already running:

```bash
npm run tunnel
```

In-repo `cloudflared/config.yml` forwards **only** `/api` to `http://127.0.0.1:3000`. Everything else on that hostname is HTTP 401.

### Exact dashboard clicks Matt still has to do

These are **not done**. The record is not created. Access is not configured.

**Cloudflare tunnel** — [one.dash.cloudflare.com](https://one.dash.cloudflare.com) → **Networks** → **Tunnels** → **Create a tunnel** → **Cloudflared** → name `atlas-office-desk` → **Save tunnel** → copy the connector **token** into office `atlas.env` as `CLOUDFLARE_TUNNEL_TOKEN` → **Public Hostname** → **Add**: subdomain `desk`, domain `crookedriverranchrv.com`, path `/api*`, type HTTP, URL `127.0.0.1:3000`.

**DNS CNAME** — at whichever host already answers for `crookedriverranchrv.com` (do not change `www`):

- **Netlify**: app.netlify.com → marketing site → **Domain management** → **DNS** → **Add record** → CNAME `desk` → `<TUNNEL_UUID>.cfargotunnel.com` (copy the target from the tunnel page; do not invent a UUID).
- **Name.com**: name.com → `crookedriverranchrv.com` → **Manage** → **DNS Records** → **Add** → CNAME host `desk` → same tunnel target.

If Cloudflare asks to change nameservers for the whole zone, **stop**.

**Cloudflare Access** — Zero Trust → **Access** → **Applications** → **Add an application** → **Self-hosted**:

1. `Atlas API` — domain `desk.crookedriverranchrv.com`, path `/api`, policy **Bypass** / Everyone (device token still required by Atlas).
2. `Atlas human wall` — same hostname, no `/api` path, policy **Allow** park work identities only (when you have them), **Block** `mathew.birchard25@gmail.com`.

A browser that reaches the hostname after Access still gets empty 401 HTML. That is the product.

## What is live

| Surface | Status |
| --- | --- |
| Installed office desktop (Tauri + local SQLite sidecar) | Source + package scripts live; install on the office OS |
| Native iPhone voice app (SwiftUI) | Source live; install via Xcode on a Mac |
| Task lists (Today, Upcoming, Overdue, Waiting, Inbox) | Live, local SQLite |
| Park lists (Arrivals, Departures, Maintenance, Office, Follow-ups) | Live |
| Kanban board (Inbox / Doing / Waiting / Done), same tasks | Live, drag between columns |
| Capture everywhere (bar, `C` / `N`, command palette, voice/text) | Live, natural-language due dates |
| Recurring office work, subtask checklists, snooze, priority | Live |
| Reminders | First-class rows, not decoration |
| Shift handoff (open / started / waiting + note) | Live |
| Daily run sheet (Today + overdue + arrivals/departures) | Live |
| Calendar month + week from task due dates and optional local events | Live |
| Search + Ctrl/⌘K command palette | Live |
| Text assistant (create, complete, reschedule, Today, checklist, draft mail, remind) | Live |
| Local backup + activity log + confirm/undo deletes | Live |
| Mail UI for **two park accounts only** (rv-park Gmail, Zoho) | UI live; inboxes **empty** |
| Mail → task + attached **draft** (never sent) | Live as local filing |
| Bench inbound `POST /api/bench/inbound`, callback registry, MCP-shaped stub | Adapter ready |
| Device tokens for installed apps | Live to mint on the office machine; unused until the phone has one |
| Public `/api` door + cloudflared config | Code live; **DNS/Access/tunnel not created** |
| xAI / Grok speech-to-speech | **Blocked** without `XAI_API_KEY` on the office machine |

## What is blocked or later

- **Park Gmail OAuth** and **Park Zoho Mail OAuth** — not wired. Empty inboxes. Honest Connect cards. No invented mail.
- **Send** — drafts only. Confirm-to-send does not exist yet; the Send control stays disabled.
- **Personal Gmail** (`mathew.birchard25@gmail.com`) — refused. Never mixed in.
- **Google Calendar rv-park overlay** — later. Calendar is local due dates + optional local events.
- **xAI Voice** — documented at [Speech to Speech](https://docs.x.ai/developers/model-capabilities/audio/speech-to-speech). Live socket is `wss://api.x.ai/v1/realtime`, clients use ephemeral tokens from `POST https://api.x.ai/v1/realtime/client_secrets`, model pinned to **`grok-voice-think-fast-2.0`**. Gated on office `XAI_API_KEY`. Without a key, text still plans against local tasks and both apps say voice is blocked. No fake live conversation.
- **Park bench** — there is no documented public HTTP API for an external app to message the Grok Bot park bench. Atlas ships the inbound webhook, outbound callback registry, and an MCP-shaped stub. Status: adapter ready, **no live bench link**. Every inbound job is logged. Does not claim Drew or specialists are connected.
- **`desk.crookedriverranchrv.com` DNS** — CNAME is **not created**. Matt must add it at Netlify or Name.com. This repo will not claim the name resolves.
- **Cloudflare tunnel + Access** — not configured until the dashboard clicks above. The office PC must stay on.
- **iOS signing** — unsigned here. Signed iPhone archive needs the mobile-ios-mac pool.
- **Occupancy, revenue, guest counts, uptime, live PMS** — not in this product. Guest context on a task is why they came plus site/dates. The pad is not the product.

Park mail is **rv-park Gmail + Zoho only**.

## Environment

See `.env.example`. Desktop reads `atlas.env` from the app data directory (table above).

| Variable | Required | Purpose |
| --- | --- | --- |
| `ATLAS_TZ` | No (defaults `America/Los_Angeles`) | Park-local clock |
| `DATABASE_PATH` | No | SQLite path (desktop sets this in app data) |
| `XAI_API_KEY` | For live voice only | Mints ephemeral tokens on the office machine; never sent to the iPhone binary |
| `CLOUDFLARE_TUNNEL_TOKEN` | For the public `/api` door | Office `atlas.env` only. Never Netlify. Never the iPhone binary. |
| `ATLAS_PUBLIC_HOST` | No | Defaults `desk.crookedriverranchrv.com` |
| `ATLAS_BENCH_WEBHOOK_SECRET` | No | If set, inbound bench POSTs must send `X-Bench-Secret` |
| `GOOGLE_OAUTH_*` / `ZOHO_OAUTH_*` | Documented only | Not wired |
| `GOOGLE_CALENDAR_ID` | Documented only | Overlay later |

Do not put personal Google credentials in this app.

SQLite file for the web build target: `data/atlas.db`. Desktop: `atlas.sqlite` in app data. Backups: Connections → “Backup database now”, or `POST /api/backup`.

## How the desk is laid out

- **Run** — the all-day portrait surface: overdue, Today, site-not-ready, arrivals, departures.
- **Tasks** — Microsoft To Do-class lists. Smart lists plus park lists.
- **Board** — the same tasks on a kanban you can drag.
- **Calendar** — month and week, stacked for a tall screen.
- **Handoff** — open / started / waiting, plus a shift note.
- **Mail** — unified park inbox (empty) + file-a-follow-up.
- **Voice** — iPhone-first live Grok; desk text planner always.
- **Bench** — webhook, callbacks, MCP stub, inbound log.
- **Connect** — honest status, backup, activity.

Keyboard on the office computer: `C` or `N` focuses capture, `Ctrl/⌘K` is search and commands, Escape closes panels. Completing or trashing a task offers **Undo**. Trash asks for confirm.

Seeded structure is the desk’s own recurring work (open, close, morning walk, trash) with checklists. No invented guests.

## Information architecture (so this can grow)

Tasks are the center. Lists, board columns, calendar days, reminders, mail drafts, and voice tools are views over the same rows. Mail messages, OAuth tokens, and a live bench session can be added as tables later without rewriting the desk. Recurrence, checklists, stay metadata (`site`, arrive/depart, why they came), and activity/undo are already first-class.

Stack for the desk sidecar: Next.js 16 App Router, React 19, Tailwind 4, SQLite via `better-sqlite3`, Node 22. Window shell: Tauri 2. Phone: SwiftUI, iOS 17+.
