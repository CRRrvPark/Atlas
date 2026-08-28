import { latestUndoable, logActivity } from "./activity";
import { getTask, restoreTask, restoreTaskFromSnapshot, softDeleteTask } from "./tasks";
import type { TaskRecord } from "./types";

export function undoLast() {
  const row = latestUndoable();
  if (!row) return { ok: false as const, message: "Nothing to undo." };
  const action = String(row.action);
  const entityId = String(row.entity_id);
  const before = row.before_json ? (JSON.parse(String(row.before_json)) as TaskRecord) : null;

  if (action === "create") {
    const task = getTask(entityId);
    if (task) softDeleteTask(entityId);
  } else if (action === "delete") {
    restoreTask(entityId);
  } else if (before) {
    restoreTaskFromSnapshot(before);
  } else {
    return { ok: false as const, message: "That action cannot be undone." };
  }

  logActivity({
    action: "undo",
    entityType: String(row.entity_type),
    entityId,
    summary: `Undid ${action}`,
    before: row,
  });
  return { ok: true as const, message: `Undid ${action}.` };
}
