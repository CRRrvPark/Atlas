import type { EventRecord } from "./types";
import { getDb } from "./db";
import { nowISO } from "./dates";
import { newId } from "./ids";
import { logActivity } from "./activity";

export function listEvents(): EventRecord[] {
  return (getDb().prepare(`SELECT * FROM events ORDER BY starts_at`).all() as Record<string, unknown>[]).map(
    (row) => ({
      id: String(row.id),
      title: String(row.title),
      notes: String(row.notes ?? ""),
      startsAt: String(row.starts_at),
      endsAt: (row.ends_at as string) ?? null,
      allDay: Boolean(row.all_day),
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    }),
  );
}

export function createEvent(input: { title: string; notes?: string; startsAt: string; endsAt?: string; allDay?: boolean }) {
  const now = nowISO();
  const id = newId();
  getDb()
    .prepare(
      `INSERT INTO events (id, title, notes, starts_at, ends_at, all_day, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(id, input.title.trim(), input.notes ?? "", input.startsAt, input.endsAt ?? null, input.allDay === false ? 0 : 1, now, now);
  logActivity({
    action: "create",
    entityType: "event",
    entityId: id,
    summary: `Added local event “${input.title.trim()}”`,
  });
  return listEvents().find((event) => event.id === id)!;
}

export function deleteEvent(id: string) {
  getDb().prepare(`DELETE FROM events WHERE id=?`).run(id);
}
