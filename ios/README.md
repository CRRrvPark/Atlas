# Atlas Voice (iPhone)

Native SwiftUI app. Voice is the product. This is not a PWA, not Safari, and not the full park desk UI.

Matt installs it on his iPhone and runs the Crooked River Ranch desk by speaking. Two-way: he speaks, Grok speaks back. Tools hit the office Atlas **desktop** machine so tasks, Today, reminders, and park-mail drafts stay in local SQLite.

## What this app does

- One talk/listen screen
- Settings: office Atlas URL (the installed desk computer on the LAN)
- Live speech uses the documented xAI path: `wss://api.x.ai/v1/realtime`, model `grok-voice-think-fast-2.0`
- Ephemeral tokens from office `POST /api/voice/token` — `XAI_API_KEY` never ships in this binary
- Tool calls go to office `POST /api/voice/plan`
- Thin text fallback when live voice is blocked (system speech, labeled as not live Grok)

## What is blocked

- Live two-way Grok without `XAI_API_KEY` on the **office** Atlas server. The app says so. It does not fake a live conversation.
- Send mail. Drafts only. Park Gmail (rv-park) and Zoho only. Never personal Gmail.
- Live Grok Bot park bench. This app does not claim that link.
- A signed `.ipa` / TestFlight from this Linux environment. Open the Xcode project on a Mac (**mobile-ios-mac** pool or Matt’s Mac) to archive and install.

## Install on the iPhone (developer-signed)

1. Office computer: install and run the Atlas **desktop** app. The sidecar listens on port 3000 (or 47821 if 3000 is busy). The phone must reach that machine on the LAN. Do not operate the park from a browser at localhost.
2. On a Mac with Xcode 16+: open `ios/AtlasVoice.xcodeproj`.
3. Signing & Capabilities → your Apple ID / team. Bundle ID is `park.crr.atlas.voice`.
4. Plug in the iPhone, trust the computer, select the device, Run.
5. First launch: Settings → office URL, e.g. `http://192.168.1.50:3000`. Check office.
6. If voice is ready, tap Talk. If the key is missing, the app says live voice is blocked; type or use Read Today.

A signed App Store / TestFlight archive needs the mobile-ios-mac pool (or any Mac with a paid Apple Developer team). This VM cannot codesign an iPhone build.

## Never in this binary

- `XAI_API_KEY`
- Personal Gmail
- Invented occupancy, revenue, or guest counts
