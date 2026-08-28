export const PARK_NAME = "Crooked River Ranch RV Park";
export const PARK_TZ = process.env.ATLAS_TZ || "America/Los_Angeles";

export const PERSONAL_GMAIL_DENY = ["mathew.birchard25@gmail.com"];

/** Approved public hostname. The DNS record does not exist yet. Not the HOA domain. */
export const PUBLIC_DESK_HOST = process.env.ATLAS_PUBLIC_HOST || "desk.crookedriverranchrv.com";
export const PUBLIC_DESK_URL = `https://${PUBLIC_DESK_HOST}`;

/**
 * Conceptual park-work identities for device tokens.
 * Mailbox addresses for rv-park Gmail / Zoho are not in this repo — do not invent them.
 */
export const PARK_DEVICE_IDENTITIES = ["iphone", "desk", "park-gmail", "park-zoho"] as const;
export type ParkDeviceIdentity = (typeof PARK_DEVICE_IDENTITIES)[number];

export function containsPersonalGmail(value: string) {
  const lower = value.trim().toLowerCase();
  if (!lower) return false;
  return PERSONAL_GMAIL_DENY.some((denied) => lower.includes(denied)) || lower.includes("mathew.birchard25");
}

export const PARK_MAIL_ACCOUNTS = [
  {
    id: "park-gmail",
    label: "Park Gmail",
    provider: "gmail" as const,
    workHint: "rv-park Gmail — park work account only",
  },
  {
    id: "park-zoho",
    label: "Park Zoho Mail",
    provider: "zoho" as const,
    workHint: "Zoho Mail — park work account only",
  },
] as const;

export const VOICE_MODEL = "grok-voice-think-fast-2.0";
export const VOICE_REALTIME_URL = `wss://api.x.ai/v1/realtime?model=${VOICE_MODEL}`;
export const VOICE_TOKEN_URL = "https://api.x.ai/v1/realtime/client_secrets";
export const VOICE_VOICE = "eve";

export const BOARD_COLUMNS = [
  { id: "inbox", label: "Inbox" },
  { id: "doing", label: "Doing" },
  { id: "waiting", label: "Waiting" },
  { id: "done", label: "Done" },
] as const;

export const PARK_LISTS = [
  { slug: "arrivals", name: "Arrivals", color: "#3e5347" },
  { slug: "departures", name: "Departures", color: "#6d5a3c" },
  { slug: "maintenance", name: "Maintenance", color: "#8f4336" },
  { slug: "office", name: "Office", color: "#3d4a5c" },
  { slug: "follow-ups", name: "Follow-ups", color: "#a48442" },
] as const;

export const SMART_LISTS = [
  { slug: "today", name: "Today" },
  { slug: "overdue", name: "Overdue" },
  { slug: "upcoming", name: "Upcoming" },
  { slug: "waiting", name: "Waiting" },
  { slug: "inbox", name: "Inbox" },
  { slug: "reminders", name: "Reminders" },
] as const;
