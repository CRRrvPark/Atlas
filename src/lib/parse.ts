import { parseNaturalWhen } from "./dates";
import type { BoardStatus, CaptureDraft, Priority, TaskKind } from "./types";

const LIST_HINTS: Array<{ re: RegExp; slug: string; kind?: TaskKind }> = [
  { re: /\b(arrivals?|check[- ]?in)\b/i, slug: "arrivals", kind: "arrival" },
  { re: /\b(departures?|check[- ]?out|checkout)\b/i, slug: "departures", kind: "departure" },
  { re: /\b(maintenance|repair|broken|leak|propane|water|electric)\b/i, slug: "maintenance", kind: "maintenance" },
  { re: /\b(hoa|callback|follow[- ]?up|call back)\b/i, slug: "follow-ups", kind: "hoa" },
  { re: /\b(office|open|close|register|voicemail)\b/i, slug: "office", kind: "office" },
];

function strip(text: string, bits: string[]) {
  let next = text;
  for (const bit of bits) {
    next = next.replace(new RegExp(escapeRe(bit), "i"), " ");
  }
  return next.replace(/\s+/g, " ").trim();
}

function escapeRe(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function parseCapture(input: string, now?: Date): CaptureDraft {
  let text = input.trim();
  const draft: CaptureDraft = { title: text };

  const when = parseNaturalWhen(text, now);
  if (when) {
    draft.dueAt = when.at;
    text = strip(text, when.consumed);
  }

  const remind = text.match(/\bremind(?:er| me)?(?:\s+to)?\b/i);
  if (remind && when) {
    draft.reminderAt = when.at;
    text = strip(text, [remind[0]]);
  }

  const wait = text.match(/\bwaiting(?:\s+on|\s+for)\s+([^,]+)$/i);
  if (wait) {
    draft.waitingOn = wait[1].trim();
    draft.status = "waiting" as BoardStatus;
    text = strip(text, [wait[0]]);
  }

  const site = text.match(/\b(?:site|pad|space|#)\s*([a-z0-9-]{1,8})\b/i);
  if (site) {
    draft.site = site[1].toUpperCase();
    text = strip(text, [site[0]]);
  }

  const why = text.match(/\bwhy:\s*(.+)$/i);
  if (why) {
    draft.stayWhy = why[1].trim();
    text = strip(text, [why[0]]);
  }

  if (/\bnot ready\b/i.test(text)) {
    draft.kind = "site_not_ready";
    draft.listSlug = draft.listSlug ?? "arrivals";
    draft.priority = draft.priority ?? "high";
  }

  if (/\burgent\b/i.test(text) || /!!/.test(text)) {
    draft.priority = "urgent";
    text = strip(text, ["urgent", "!!"]);
  } else if (/\bhigh\b/i.test(text) || /!$/.test(text)) {
    draft.priority = "high";
    text = strip(text, ["high"]);
    text = text.replace(/!$/, "").trim();
  } else if (/\blow\b/i.test(text)) {
    draft.priority = "low";
    text = strip(text, ["low"]);
  } else {
    draft.priority = (draft.priority ?? "normal") as Priority;
  }

  for (const hint of LIST_HINTS) {
    if (hint.re.test(input)) {
      draft.listSlug = draft.listSlug ?? hint.slug;
      draft.kind = draft.kind ?? hint.kind;
      break;
    }
  }

  draft.title = text.replace(/^[,.\-–—]\s*/, "").trim() || input.trim();
  return draft;
}

export function matchTaskQuery(title: string, query: string) {
  const a = title.toLowerCase();
  const b = query.toLowerCase().trim();
  if (!b) return false;
  return a.includes(b) || b.split(/\s+/).every((w) => a.includes(w));
}
