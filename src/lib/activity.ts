import type { ActivityRecord } from "./types";
import { getDb } from "./db";
import { nowISO } from "./dates";
import { newId } from "./ids";

export function logActivity(input: {
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  before?: unknown;
  after?: unknown;
}) {
  const row = {
    id: newId(),
    at: nowISO(),
    action: input.action,
    entity_type: input.entityType,
    entity_id: input.entityId,
    summary: input.summary,
    before_json: input.before ? JSON.stringify(input.before) : null,
    after_json: input.after ? JSON.stringify(input.after) : null,
  };
  getDb()
    .prepare(
      `INSERT INTO activity (id, at, action, entity_type, entity_id, summary, before_json, after_json)
       VALUES (@id, @at, @action, @entity_type, @entity_id, @summary, @before_json, @after_json)`,
    )
    .run(row);
  return row.id;
}

export function listActivity(limit = 40): ActivityRecord[] {
  const rows = getDb()
    .prepare(`SELECT * FROM activity ORDER BY at DESC LIMIT ?`)
    .all(limit) as Record<string, unknown>[];
  return rows.map((row) => ({
    id: String(row.id),
    at: String(row.at),
    action: String(row.action),
    entityType: String(row.entity_type),
    entityId: String(row.entity_id),
    summary: String(row.summary),
    beforeJson: (row.before_json as string) ?? null,
    afterJson: (row.after_json as string) ?? null,
  }));
}

export function latestUndoable() {
  return getDb()
    .prepare(
      `SELECT * FROM activity
       WHERE action IN ('create', 'update', 'complete', 'reopen', 'delete', 'restore', 'checklist', 'reminder')
       ORDER BY at DESC LIMIT 1`,
    )
    .get() as Record<string, unknown> | undefined;
}
