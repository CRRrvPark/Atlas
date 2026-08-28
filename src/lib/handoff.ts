import { getDb } from "./db";
import { nowISO } from "./dates";
import { listTasks, visibleTask } from "./tasks";
import type { ShiftNote } from "./types";

export function getShiftNote(): ShiftNote {
  const row = getDb().prepare(`SELECT * FROM shift_notes WHERE id='current'`).get() as
    | { id: string; body: string; updated_at: string }
    | undefined;
  if (!row) {
    getDb().prepare(`INSERT INTO shift_notes (id, body, updated_at) VALUES ('current', '', ?)`).run(nowISO());
    return { id: "current", body: "", updatedAt: nowISO() };
  }
  return { id: row.id, body: row.body, updatedAt: row.updated_at };
}

export function saveShiftNote(body: string) {
  const now = nowISO();
  getDb().prepare(`UPDATE shift_notes SET body=?, updated_at=? WHERE id='current'`).run(body, now);
  return getShiftNote();
}

export function handoffBuckets() {
  const tasks = listTasks().filter((task) => visibleTask(task));
  return {
    open: tasks.filter((task) => task.status === "inbox" || task.status === "doing"),
    started: tasks.filter((task) => Boolean(task.startedAt) && task.status !== "done"),
    waiting: tasks.filter((task) => task.status === "waiting"),
    note: getShiftNote(),
  };
}
