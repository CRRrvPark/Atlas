import { PARK_TZ } from "./park";
import type { Recurrence } from "./types";

export function applyParkTz() {
  process.env.TZ = PARK_TZ;
}

applyParkTz();

export function nowDate() {
  applyParkTz();
  return new Date();
}

export function nowISO() {
  return nowDate().toISOString();
}

export function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function toLocalISO(d: Date) {
  applyParkTz();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function parseStamp(value: string | null | undefined) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function startOfDay(d = nowDate()) {
  applyParkTz();
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function endOfDay(d = nowDate()) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

export function addDays(d: Date, days: number) {
  applyParkTz();
  const x = new Date(d);
  x.setDate(x.getDate() + days);
  return x;
}

export function isDateOnly(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) || /T00:00:00/.test(value);
}

export function dayKey(value: string | Date) {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    return value.slice(0, 10);
  }
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "";
  applyParkTz();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function isSameDay(a: string | Date, b: string | Date) {
  return dayKey(a) === dayKey(b);
}

export function isBeforeDay(value: string, vs = nowDate()) {
  return dayKey(value) < dayKey(vs);
}

export function isAfterDay(value: string, vs = nowDate()) {
  return dayKey(value) > dayKey(vs);
}

export function parkDateFromStamp(value: string) {
  const key = dayKey(value);
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function formatDay(value: string | Date, opts?: { weekday?: boolean }) {
  const d = typeof value === "string" ? parkDateFromStamp(value) : value;
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", {
    weekday: opts?.weekday === false ? undefined : "short",
    month: "short",
    day: "numeric",
  });
}

export function formatTime(value: string) {
  if (isDateOnly(value)) return "";
  const match = value.match(/T(\d{2}):(\d{2})/);
  if (!match) return "";
  const hours = Number(match[1]);
  const minutes = match[2];
  const mer = hours >= 12 ? "PM" : "AM";
  const h12 = hours % 12 || 12;
  return `${h12}:${minutes} ${mer}`;
}

export function formatWhen(value: string | null) {
  if (!value) return "";
  const day = formatDay(value);
  const time = formatTime(value);
  return time ? `${day} ${time}` : day;
}

export function greeting(d = nowDate()) {
  const h = d.getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

const WEEKDAYS: Record<string, number> = {
  sun: 0,
  sunday: 0,
  mon: 1,
  monday: 1,
  tue: 2,
  tues: 2,
  tuesday: 2,
  wed: 3,
  wednesday: 3,
  thu: 4,
  thur: 4,
  thursday: 4,
  fri: 5,
  friday: 5,
  sat: 6,
  saturday: 6,
};

const MONTHS: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

function nextWeekday(from: Date, dow: number) {
  const x = startOfDay(from);
  const delta = (dow - x.getDay() + 7) % 7 || 7;
  return addDays(x, delta);
}

function applyTime(d: Date, hours: number, minutes: number) {
  d.setHours(hours, minutes, 0, 0);
  return d;
}

export type ParsedWhen = { at: string; consumed: string[] };

export function parseNaturalWhen(input: string, now = nowDate()): ParsedWhen | null {
  applyParkTz();
  const consumed: string[] = [];
  let text = input;
  let date: Date | null = null;
  let hasTime = false;

  const timeMatch = text.match(/\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
  let hours: number | null = null;
  let minutes = 0;
  if (timeMatch) {
    hours = Number(timeMatch[1]);
    minutes = Number(timeMatch[2] ?? 0);
    const mer = timeMatch[3].toLowerCase();
    if (mer === "pm" && hours < 12) hours += 12;
    if (mer === "am" && hours === 12) hours = 0;
    consumed.push(timeMatch[0]);
    text = text.replace(timeMatch[0], " ");
    hasTime = true;
  }

  const patterns: Array<{ re: RegExp; build: (m: RegExpMatchArray) => Date | null }> = [
    {
      re: /\btomorrow\b/i,
      build: () => startOfDay(addDays(now, 1)),
    },
    {
      re: /\btonight\b/i,
      build: () => applyTime(startOfDay(now), 18, 0),
    },
    {
      re: /\btoday\b/i,
      build: () => startOfDay(now),
    },
    {
      re: /\bnext\s+(sun|sunday|mon|monday|tue|tues|tuesday|wed|wednesday|thu|thur|thursday|fri|friday|sat|saturday)\b/i,
      build: (m) => nextWeekday(now, WEEKDAYS[m[1].toLowerCase()]),
    },
    {
      re: /\b(sun|sunday|mon|monday|tue|tues|tuesday|wed|wednesday|thu|thur|thursday|fri|friday|sat|saturday)\b/i,
      build: (m) => {
        const target = WEEKDAYS[m[1].toLowerCase()];
        const x = startOfDay(now);
        const delta = (target - x.getDay() + 7) % 7;
        return addDays(x, delta === 0 && now.getHours() > 18 ? 7 : delta);
      },
    },
    {
      re: /\bin\s+(\d+)\s+days?\b/i,
      build: (m) => startOfDay(addDays(now, Number(m[1]))),
    },
    {
      re: /\bin\s+(\d+)\s+hours?\b/i,
      build: (m) => {
        const x = new Date(now);
        x.setHours(x.getHours() + Number(m[1]));
        hasTime = true;
        return x;
      },
    },
    {
      re: /\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/,
      build: (m) => {
        const month = Number(m[1]) - 1;
        const day = Number(m[2]);
        let year = m[3] ? Number(m[3]) : now.getFullYear();
        if (year < 100) year += 2000;
        const x = new Date(year, month, day);
        if (x < startOfDay(now) && !m[3]) x.setFullYear(x.getFullYear() + 1);
        return x;
      },
    },
    {
      re: /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?\b/i,
      build: (m) => {
        const month = MONTHS[m[1].toLowerCase()];
        const day = Number(m[2]);
        const x = new Date(now.getFullYear(), month, day);
        if (x < startOfDay(now)) x.setFullYear(x.getFullYear() + 1);
        return x;
      },
    },
  ];

  for (const p of patterns) {
    const m = text.match(p.re);
    if (!m) continue;
    date = p.build(m);
    consumed.push(m[0]);
    text = text.replace(m[0], " ");
    break;
  }

  if (!date && hasTime) {
    date = new Date(now);
    if (hours !== null) applyTime(date, hours, minutes);
    if (date <= now) date = addDays(date, 1);
  }

  if (!date) return null;
  if (hasTime && hours !== null) applyTime(date, hours, minutes);
  return { at: toLocalISO(date), consumed };
}

export function nextOccurrence(from: string | Date, rule: Recurrence) {
  const base = typeof from === "string" ? new Date(from) : new Date(from);
  const interval = Math.max(1, rule.interval || 1);
  if (rule.freq === "daily") return toLocalISO(addDays(base, interval));
  if (rule.freq === "weekly") return toLocalISO(addDays(base, 7 * interval));
  let cursor = addDays(base, 1);
  while (cursor.getDay() === 0 || cursor.getDay() === 6) {
    cursor = addDays(cursor, 1);
  }
  return toLocalISO(cursor);
}

export function monthGrid(anchor = nowDate()) {
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const start = addDays(first, -first.getDay());
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

export function weekDays(anchor = nowDate()) {
  const start = addDays(startOfDay(anchor), -anchor.getDay());
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function monthLabel(anchor: Date) {
  return anchor.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}
