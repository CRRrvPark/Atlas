# Atlas

CRR Park Office. Park-owned desk software for one operator at Crooked River Ranch RV Park.

This is the home repo. It is **not** Strata, **not** a property-management system, **not** Rimrock, and **not** personal software. Firefly remains the source of truth for imported park history. This slice does not import PMS history and does not claim cutover.

Matt runs the desk from a tall **portrait** office monitor all day, and from his phone while walking the park. Atlas is built for that: large calm type, keyboard-first capture, a daily run sheet, and a voice/text path that acts on local tasks.

## What is live

| Surface | Status |
| --- | --- |
| Task lists (Today, Upcoming, Overdue, Waiting, Inbox) | Live, local SQLite |
| Park lists (Arrivals, Departures, Maintenance, Office, Follow-ups) | Live |
| Kanban board (Inbox / Doing / Waiting / Done), same tasks | Live, drag between columns |
| Capture everywhere (bar, `C` / `N`, command palette, voice/text) | Live, natural-language due dates |
| Recurring office work, subtask checklists, snooze, priority | Live |
| Reminders | First-class rows, not decoration |
| Shift handoff (open / started / waiting + note) | Live |
| Daily run sheet (Today + overdue + arrivals/departures) | Live, printable via the browser |
| Calendar month + week from task due dates and optional local events | Live |
| Search + Ctrl/⌘K command palette | Live |
| Text assistant (create, complete, reschedule, Today, checklist, draft mail, remind) | Live |
| Local backup + activity log + confirm/undo deletes | Live |
| Mail UI for **two park accounts only** (rv-park Gmail, Zoho) | UI live; inboxes **empty** |
| Mail → task + attached **draft** (never sent) | Live as local filing |
| Bench inbound `POST /api/bench/inbound`, callback registry, MCP-shaped stub | Adapter ready |
| xAI / Grok speech-to-speech | **Blocked** without `XAI_API_KEY` |

## What is blocked or later

- **Park Gmail OAuth** and **Park Zoho Mail OAuth** — not wired. Empty inboxes. Honest Connect cards. No invented mail.
- **Send** — drafts only. Confirm-to-send does not exist yet; the Send control stays disabled.
- **Personal Gmail** (`mathew.birchard25@gmail.com`) — refused. Never mixed in.
- **Google Calendar rv-park overlay** — later. Calendar is local due dates + optional local events.
- **xAI Voice** — documented at [Speech to Speech](https://docs.x.ai/developers/model-capabilities/audio/speech-to-speech). Live socket is `wss://api.x.ai/v1/realtime`, browsers use ephemeral tokens from `POST https://api.x.ai/v1/realtime/client_secrets`, model pinned to **`grok-voice-think-fast-2.0`**. Gated on `XAI_API_KEY`. Without a key, text still plans against local tasks and the UI says voice is blocked. No fake live conversation.
- **Park bench** — there is no documented public HTTP API for an external app to message the Grok Bot park bench. Atlas ships the inbound webhook, outbound callback registry, and an MCP-shaped stub. Status: adapter ready, **no live bench link**. Every inbound job is logged. Does not claim Drew or specialists are connected.
- **Occupancy, revenue, guest counts, uptime, live PMS** — not in this product. Guest context on a task is why they came plus site/dates. The pad is not the product.

Network can die. The office computer keeps working against local SQLite. The phone talks to that machine on the LAN.

## How to run

Needs Node.js 22 (this app uses Next.js 16 App Router, React 19, Tailwind 4, and SQLite via `better-sqlite3`). Atlas started as a README-only repo; that is the stack this slice chose.

```bash
cp .env.example .env.local   # optional
npm install
npm run dev
```

Open `http://localhost:3000` on the portrait office monitor. On the phone, use `http://<office-computer>:3000` on the same network (`npm run dev` already binds `0.0.0.0`).

```bash
npm test
npm run build
```

SQLite file: `data/atlas.db` (override with `DATABASE_PATH`). Backups: Connections → “Backup database now”, or `POST /api/backup`, written to `data/backups/`.

## Environment

See `.env.example`.

| Variable | Required | Purpose |
| --- | --- | --- |
| `ATLAS_TZ` | No (defaults `America/Los_Angeles`) | Park-local clock |
| `DATABASE_PATH` | No | SQLite path |
| `XAI_API_KEY` | For live voice only | Mints ephemeral tokens; never sent to the browser |
| `ATLAS_BENCH_WEBHOOK_SECRET` | No | If set, inbound bench POSTs must send `X-Bench-Secret` |
| `GOOGLE_OAUTH_*` / `ZOHO_OAUTH_*` | Documented only | Not wired |
| `GOOGLE_CALENDAR_ID` | Documented only | Overlay later |

Do not put personal Google credentials in this app.

## How the desk is laid out

- **Run** — the all-day portrait surface: overdue, Today, site-not-ready, arrivals, departures.
- **Tasks** — Microsoft To Do-class lists. Smart lists plus park lists.
- **Board** — the same tasks on a kanban you can drag.
- **Calendar** — month and week, stacked for a tall screen.
- **Handoff** — open / started / waiting, plus a shift note.
- **Mail** — unified park inbox (empty) + file-a-follow-up.
- **Voice** — phone-first text (always) and live Grok S2S (key only).
- **Bench** — webhook, callbacks, MCP stub, inbound log.
- **Connect** — honest status, backup, activity.

Keyboard on the office computer: `C` or `N` focuses capture, `Ctrl/⌘K` is search and commands, Escape closes panels. Completing or trashing a task offers **Undo**. Trash asks for confirm.

Seeded structure is the desk’s own recurring work (open, close, morning walk, trash) with checklists. No invented guests.

## Information architecture (so this can grow)

Tasks are the center. Lists, board columns, calendar days, reminders, mail drafts, and voice tools are views over the same rows. Mail messages, OAuth tokens, and a live bench session can be added as tables later without rewriting the desk. Recurrence, checklists, stay metadata (`site`, arrive/depart, why they came), and activity/undo are already first-class.
