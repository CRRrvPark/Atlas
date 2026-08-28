# Atlas Voice (iPhone)

Native SwiftUI app. Voice is the product. This is not a PWA, not Safari, and not the full park desk UI.

Matt installs it on his iPhone and runs the Crooked River Ranch desk by speaking. Two-way: he speaks, Grok speaks back. Tools hit the office Atlas **desktop** machine so tasks, Today, reminders, and park-mail drafts stay in local SQLite.

Default office URL: `https://desk.crookedriverranchrv.com` (approved; **DNS is not created yet**). Settings also has a **device token** field. The phone sends `X-Atlas-Device-Token` on every API call. That is not a browser cookie. `XAI_API_KEY` never ships in this binary.

## What this app does

- One talk/listen screen
- Settings: office Atlas URL + device token
- Live speech uses the documented xAI path: `wss://api.x.ai/v1/realtime`, model `grok-voice-think-fast-2.0`
- Ephemeral tokens from office `POST /api/voice/token` — `XAI_API_KEY` never ships in this binary
- Tool calls go to office `POST /api/voice/plan`
- Thin text fallback when live voice is blocked (system speech, labeled as not live Grok)

## What is blocked

- The `desk` CNAME, Cloudflare tunnel, and Access — Matt dashboard clicks. See `cloudflared/README.md`.
- Live two-way Grok without `XAI_API_KEY` on the **office** Atlas server. The app says so. It does not fake a live conversation.
- Send mail. Drafts only. Park Gmail (rv-park) and Zoho only. Never personal Gmail.
- Live Grok Bot park bench. This app does not claim that link.
- A signed `.ipa` / TestFlight from this Linux environment. Open the Xcode project on a Mac (**mobile-ios-mac** pool or Matt’s Mac) to archive and install.

## Install on the iPhone (developer-signed)

1. Office computer: install and run the Atlas **desktop** app. Sidecar stays on `127.0.0.1:3000`.
2. Office computer: `npm run token:mint -- --label "Matt iPhone" --identity iphone` (set `DATABASE_PATH` to the desktop SQLite).
3. Office computer: Cloudflare tunnel + DNS + Access clicks in `cloudflared/README.md`. Until those exist, LAN URL still works as a fallback.
4. On a Mac with Xcode 16+: open `ios/AtlasVoice.xcodeproj`.
5. Signing & Capabilities → your Apple ID / team. Bundle ID is `park.crr.atlas.voice`.
6. Plug in the iPhone, trust the computer, select the device, Run.
7. Settings → URL `https://desk.crookedriverranchrv.com` (or LAN while DNS is missing) → paste the device token → Check office.
8. If voice is ready, tap Talk. If the key is missing, the app says live voice is blocked; type or use Read Today.

A signed App Store / TestFlight archive needs the mobile-ios-mac pool. This VM cannot codesign an iPhone build.

## Never in this binary

- `XAI_API_KEY`
- Cloudflare tunnel token / Access secrets
- Personal Gmail
- Invented occupancy, revenue, or guest counts
