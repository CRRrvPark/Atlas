import { VOICE_MODEL, VOICE_REALTIME_URL, VOICE_TOKEN_URL, VOICE_VOICE } from "./park";
import { voiceStatus } from "./connections";
import { VOICE_TOOLS } from "./planner";

export function voiceInstructions() {
  return [
    "You are Atlas, the Crooked River Ranch RV Park desk assistant.",
    "Identity: Park office software for one operator. Not a PMS. Not Strata. Not personal software.",
    "Work only from local desk tasks. Do not invent occupancy, revenue, guest counts, or live inbox mail.",
    "Guest context on a task is why they came plus site and stay dates — never treat the pad as the product.",
    "Park mail is rv-park Gmail and Zoho only. Never use or mention personal Gmail.",
    "Never send mail. Drafts only.",
    "The bench adapter is ready but there is no live bench link. Do not claim Drew or specialists are connected.",
    "Firefly remains source of truth for imported park history. Do not claim cutover.",
    "Prefer short spoken confirmations. Use tools to create, complete, reschedule, read Today, start checklists, draft mail, and set reminders.",
  ].join(" ");
}

export function sessionUpdate() {
  return {
    type: "session.update",
    session: {
      voice: VOICE_VOICE,
      instructions: voiceInstructions(),
      turn_detection: { type: "server_vad" },
      tools: VOICE_TOOLS,
      audio: {
        input: { format: { type: "audio/pcm", rate: 24000 } },
        output: { format: { type: "audio/pcm", rate: 24000 } },
      },
    },
  };
}

export async function mintEphemeralToken() {
  const status = voiceStatus();
  if (!status.ready) {
    return { ok: false as const, ...status, token: null, realtimeUrl: VOICE_REALTIME_URL };
  }
  const response = await fetch(VOICE_TOKEN_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.XAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ expires_after: { seconds: 300 } }),
  });
  const data = (await response.json()) as Record<string, unknown>;
  const token =
    (typeof data.value === "string" && data.value) ||
    (typeof (data.client_secret as { value?: string } | undefined)?.value === "string" &&
      (data.client_secret as { value: string }).value) ||
    (typeof data.secret === "string" && data.secret) ||
    null;
  return {
    ok: response.ok && Boolean(token),
    ...status,
    token,
    realtimeUrl: VOICE_REALTIME_URL,
    model: VOICE_MODEL,
    session: sessionUpdate(),
    expiresSeconds: 300,
    error: response.ok ? null : data,
  };
}
