import type { ConnectionStatus } from "./types";
import { countActiveDeviceTokens } from "./devices";
import { PUBLIC_DESK_HOST, VOICE_MODEL } from "./park";

export function connectionStatuses(): ConnectionStatus[] {
  const voiceReady = Boolean(process.env.XAI_API_KEY);
  const devices = countActiveDeviceTokens();
  return [
    {
      id: "park-gmail",
      label: "Park Gmail OAuth",
      detail: "rv-park work account only. OAuth is not wired. Inbox stays empty. Personal Gmail is refused.",
      state: "blocked",
    },
    {
      id: "park-zoho",
      label: "Park Zoho Mail OAuth",
      detail: "Park Zoho work account. OAuth is not wired. Inbox stays empty.",
      state: "blocked",
    },
    {
      id: "google-calendar",
      label: "Google Calendar (rv-park)",
      detail: "Overlay later. Calendar now shows local task due dates and optional local events only.",
      state: "later",
    },
    {
      id: "xai-voice",
      label: "xAI Voice",
      detail: voiceReady
        ? `API key present. Live socket uses ${VOICE_MODEL} via ephemeral tokens.`
        : `Blocked until XAI_API_KEY is set. Text assistant still works. Model pin: ${VOICE_MODEL}.`,
      state: voiceReady ? "ready" : "blocked",
    },
    {
      id: "bench",
      label: "Park bench adapter",
      detail: "Webhook POST /api/bench/inbound, outbound callback registry, MCP-shaped stub. Adapter ready. No live bench link.",
      state: "ready",
    },
    {
      id: "sqlite",
      label: "Local SQLite",
      detail: "Desk data lives on this machine. Network can die; the office computer keeps working.",
      state: "live",
    },
    {
      id: "public-door",
      label: `Public API door (${PUBLIC_DESK_HOST})`,
      detail: "Approved hostname. DNS CNAME is not created from this repo. Cloudflare tunnel + Access still need dashboard clicks. Public surface is /api only — no desk UI, no marketing page. www.crookedriverranchrv.com is untouched.",
      state: "blocked",
    },
    {
      id: "device-tokens",
      label: "Atlas device tokens",
      detail:
        devices > 0
          ? `${devices} active device token(s). Phone uses a device token, not a browser cookie. Mint another with npm run token:mint on this machine.`
          : "None minted yet. On this office machine: npm run token:mint -- --label \"Matt iPhone\" --identity iphone",
      state: devices > 0 ? "live" : "blocked",
    },
  ];
}

export function voiceStatus() {
  const ready = Boolean(process.env.XAI_API_KEY);
  return {
    ready,
    model: VOICE_MODEL,
    blockedReason: ready
      ? null
      : "Live Grok speech-to-speech is blocked until XAI_API_KEY is set on this office machine. The text assistant still plans against local tasks.",
  };
}
