import type { ConnectionStatus } from "./types";
import { VOICE_MODEL } from "./park";

export function connectionStatuses(): ConnectionStatus[] {
  const voiceReady = Boolean(process.env.XAI_API_KEY);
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
