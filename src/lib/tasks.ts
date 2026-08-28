import type {
  BoardStatus,
  CaptureDraft,
  ChecklistItem,
  ListRecord,
  Priority,
  Recurrence,
  ReminderRecord,
  TaskKind,
  TaskRecord,
  TaskSource,
  TaskWrite,
} from "./types";
import { getDb, rowToTask } from "./db";
import { nowISO, nowDate, nextOccurrence, isBeforeDay, isSameDay, isAfterDay } from "./dates";
import { logActivity } from "./activity";
import { newId } from "./ids";
import { parseCapture } from "./parse";

function db() {
  return getDb();
}

export function listLists(): ListRecord[] {
  const rows = db()
    .prepare(`SELECT * FROM lists ORDER BY sort_order, name`)
    .all() as Record<string, unknown>[];
  return rows.map((row) => ({
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    color: String(row.color),
    sortOrder: Number(row.sort_order),
    system: Boolean(row.system),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  }));
}

export function createList(name: string, color = "#3e5347") {
  const now = nowISO();
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || newId().slice(0, 8);
  const id = newId();
  db()
    .prepare(
      `INSERT INTO lists (id, slug, name, color, sort_order, system, created_at, updated_at)
       VALUES (?, ?, ?, ?, 50, 0, ?, ?)`,
    )
    .run(id, slug, name.trim(), color, now, now);
  logActivity({ action: "create", entityType: "list", entityId: id, summary: `Created list ${name}` });
  return getList(id)!;
}

export function getList(id: string) {
  return listLists().find((list) => list.id === id || list.slug === id) ?? null;
}

export function listTasks(includeDeleted = false): TaskRecord[] {
  const sql = includeDeleted
    ? `SELECT * FROM tasks ORDER BY list_order, created_at`
    : `SELECT * FROM tasks WHERE deleted_at IS NULL ORDER BY list_order, created_at`;
  return (db().prepare(sql).all() as Record<string, unknown>[]).map(rowToTask);
}

export function getTask(id: string, includeDeleted = false) {
  const row = db().prepare(`SELECT * FROM tasks WHERE id = ?`).get(id) as Record<string, unknown> | undefined;
  if (!row) return null;
  const task = rowToTask(row);
  if (task.deletedAt && !includeDeleted) return null;
  return task;
}

function nextBoardOrder(status: BoardStatus) {
  const row = db()
    .prepare(`SELECT COALESCE(MAX(board_order), 0) + 1 AS n FROM tasks WHERE status = ? AND deleted_at IS NULL`)
    .get(status) as { n: number };
  return row.n;
}

export function createTask(input: TaskWrite & { title: string }) {
  const lists = listLists();
  const list = lists.find((item) => item.id === input.listId) ?? lists.find((item) => item.slug === "office") ?? lists[0];
  const now = nowISO();
  const id = newId();
  const status = input.status ?? "inbox";
  const row = {
    id,
    list_id: list.id,
    title: input.title.trim(),
    notes: input.notes ?? "",
    status,
    priority: input.priority ?? "normal",
    kind: input.kind ?? "general",
    due_at: input.dueAt ?? null,
    reminder_at: input.reminderAt ?? null,
    snooze_until: input.snoozeUntil ?? null,
    completed_at: status === "done" ? now : null,
    started_at: input.startedAt ?? (status === "doing" ? now : null),
    waiting_on: input.waitingOn ?? null,
    parent_id: null,
    recurrence_json: input.recurrence ? JSON.stringify(input.recurrence) : null,
    site: input.site ?? null,
    stay_arrive: input.stayArrive ?? null,
    stay_depart: input.stayDepart ?? null,
    stay_why: input.stayWhy ?? null,
    source: input.source ?? "capture",
    mail_account_id: input.mailAccountId ?? null,
    mail_message_id: input.mailMessageId ?? null,
    draft_account_id: input.draftAccountId ?? null,
    draft_to: input.draftTo ?? null,
    draft_subject: input.draftSubject ?? null,
    draft_body: input.draftBody ?? null,
    board_order: input.boardOrder ?? nextBoardOrder(status),
    list_order: input.listOrder ?? 0,
    deleted_at: null,
    created_at: now,
    updated_at: now,
  };
  db()
    .prepare(
      `INSERT INTO tasks (
        id, list_id, title, notes, status, priority, kind, due_at, reminder_at, snooze_until,
        completed_at, started_at, waiting_on, parent_id, recurrence_json, site, stay_arrive,
        stay_depart, stay_why, source, mail_account_id, mail_message_id, draft_account_id,
        draft_to, draft_subject, draft_body, board_order, list_order, deleted_at, created_at, updated_at
      ) VALUES (
        @id, @list_id, @title, @notes, @status, @priority, @kind, @due_at, @reminder_at, @snooze_until,
        @completed_at, @started_at, @waiting_on, @parent_id, @recurrence_json, @site, @stay_arrive,
        @stay_depart, @stay_why, @source, @mail_account_id, @mail_message_id, @draft_account_id,
        @draft_to, @draft_subject, @draft_body, @board_order, @list_order, @deleted_at, @created_at, @updated_at
      )`,
    )
    .run(row);
  if (input.reminderAt) {
    addReminder(id, { remindAt: input.reminderAt, kind: "custom" });
  }
  const task = getTask(id)!;
  const activityId = logActivity({
    action: "create",
    entityType: "task",
    entityId: id,
    summary: `Captured “${task.title}”`,
    after: task,
  });
  return { task, activityId };
}

export function captureText(text: string, source: TaskSource = "capture") {
  const parsed = parseCapture(text);
  const list = parsed.listSlug ? getList(parsed.listSlug) : getList("office");
  return createTask({
    title: parsed.title,
    notes: parsed.notes,
    listId: list?.id,
    status: parsed.status ?? "inbox",
    priority: parsed.priority,
    kind: parsed.kind,
    dueAt: parsed.dueAt,
    reminderAt: parsed.reminderAt,
    waitingOn: parsed.waitingOn,
    site: parsed.site,
    stayWhy: parsed.stayWhy,
    source,
  });
}

export function updateTask(id: string, patch: TaskWrite) {
  const before = getTask(id, true);
  if (!before) throw new Error("Task not found");
  const now = nowISO();
  const next = {
    list_id: patch.listId ?? before.listId,
    title: patch.title?.trim() ?? before.title,
    notes: patch.notes ?? before.notes,
    status: patch.status ?? before.status,
    priority: (patch.priority ?? before.priority) as Priority,
    kind: (patch.kind ?? before.kind) as TaskKind,
    due_at: patch.dueAt === undefined ? before.dueAt : patch.dueAt,
    reminder_at: patch.reminderAt === undefined ? before.reminderAt : patch.reminderAt,
    snooze_until: patch.snoozeUntil === undefined ? before.snoozeUntil : patch.snoozeUntil,
    waiting_on: patch.waitingOn === undefined ? before.waitingOn : patch.waitingOn,
    recurrence_json:
      patch.recurrence === undefined
        ? before.recurrence
          ? JSON.stringify(before.recurrence)
          : null
        : patch.recurrence
          ? JSON.stringify(patch.recurrence)
          : null,
    site: patch.site === undefined ? before.site : patch.site,
    stay_arrive: patch.stayArrive === undefined ? before.stayArrive : patch.stayArrive,
    stay_depart: patch.stayDepart === undefined ? before.stayDepart : patch.stayDepart,
    stay_why: patch.stayWhy === undefined ? before.stayWhy : patch.stayWhy,
    source: patch.source ?? before.source,
    mail_account_id: patch.mailAccountId === undefined ? before.mailAccountId : patch.mailAccountId,
    mail_message_id: patch.mailMessageId === undefined ? before.mailMessageId : patch.mailMessageId,
    draft_account_id: patch.draftAccountId === undefined ? before.draftAccountId : patch.draftAccountId,
    draft_to: patch.draftTo === undefined ? before.draftTo : patch.draftTo,
    draft_subject: patch.draftSubject === undefined ? before.draftSubject : patch.draftSubject,
    draft_body: patch.draftBody === undefined ? before.draftBody : patch.draftBody,
    board_order: patch.boardOrder ?? before.boardOrder,
    list_order: patch.listOrder ?? before.listOrder,
    started_at:
      patch.startedAt === undefined
        ? patch.status === "doing" && !before.startedAt
          ? now
          : before.startedAt
        : patch.startedAt,
    completed_at: before.completedAt,
    updated_at: now,
    id,
  };
  db()
    .prepare(
      `UPDATE tasks SET
        list_id=@list_id, title=@title, notes=@notes, status=@status, priority=@priority, kind=@kind,
        due_at=@due_at, reminder_at=@reminder_at, snooze_until=@snooze_until, waiting_on=@waiting_on,
        recurrence_json=@recurrence_json, site=@site, stay_arrive=@stay_arrive, stay_depart=@stay_depart,
        stay_why=@stay_why, source=@source, mail_account_id=@mail_account_id, mail_message_id=@mail_message_id,
        draft_account_id=@draft_account_id, draft_to=@draft_to, draft_subject=@draft_subject,
        draft_body=@draft_body, board_order=@board_order, list_order=@list_order, started_at=@started_at,
        updated_at=@updated_at
       WHERE id=@id`,
    )
    .run(next);
  const after = getTask(id, true)!;
  const activityId = logActivity({
    action: "update",
    entityType: "task",
    entityId: id,
    summary: `Updated “${after.title}”`,
    before,
    after,
  });
  return { task: after, activityId };
}

export function completeTask(id: string) {
  const before = getTask(id);
  if (!before) throw new Error("Task not found");
  const now = nowISO();
  if (before.recurrence) {
    const nextDue = nextOccurrence(before.dueAt ?? nowDate(), before.recurrence);
    db()
      .prepare(
        `UPDATE tasks SET completed_at=NULL, status='inbox', due_at=?, started_at=NULL,
          snooze_until=NULL, updated_at=? WHERE id=?`,
      )
      .run(nextDue, now, id);
    db().prepare(`UPDATE checklist_items SET done=0 WHERE task_id=?`).run(id);
    const after = getTask(id)!;
    const activityId = logActivity({
      action: "complete",
      entityType: "task",
      entityId: id,
      summary: `Completed recurring “${before.title}”; next ${nextDue.slice(0, 10)}`,
      before,
      after,
    });
    return { task: after, activityId, recurring: true as const };
  }
  db()
    .prepare(`UPDATE tasks SET status='done', completed_at=?, updated_at=? WHERE id=?`)
    .run(now, now, id);
  const after = getTask(id)!;
  const activityId = logActivity({
    action: "complete",
    entityType: "task",
    entityId: id,
    summary: `Completed “${before.title}”`,
    before,
    after,
  });
  return { task: after, activityId, recurring: false as const };
}

export function reopenTask(id: string) {
  const before = getTask(id);
  if (!before) throw new Error("Task not found");
  const now = nowISO();
  db()
    .prepare(`UPDATE tasks SET status='inbox', completed_at=NULL, updated_at=? WHERE id=?`)
    .run(now, id);
  const after = getTask(id)!;
  const activityId = logActivity({
    action: "reopen",
    entityType: "task",
    entityId: id,
    summary: `Reopened “${before.title}”`,
    before,
    after,
  });
  return { task: after, activityId };
}

export function softDeleteTask(id: string) {
  const before = getTask(id);
  if (!before) throw new Error("Task not found");
  const now = nowISO();
  db().prepare(`UPDATE tasks SET deleted_at=?, updated_at=? WHERE id=?`).run(now, now, id);
  const activityId = logActivity({
    action: "delete",
    entityType: "task",
    entityId: id,
    summary: `Moved “${before.title}” to trash`,
    before,
  });
  return { activityId };
}

export function restoreTask(id: string) {
  const before = getTask(id, true);
  if (!before) throw new Error("Task not found");
  const now = nowISO();
  db().prepare(`UPDATE tasks SET deleted_at=NULL, updated_at=? WHERE id=?`).run(now, id);
  const after = getTask(id)!;
  const activityId = logActivity({
    action: "restore",
    entityType: "task",
    entityId: id,
    summary: `Restored “${after.title}”`,
    before,
    after,
  });
  return { task: after, activityId };
}

export function moveTask(id: string, status: BoardStatus, boardOrder?: number) {
  return updateTask(id, {
    status,
    boardOrder: boardOrder ?? nextBoardOrder(status),
    startedAt: status === "doing" ? nowISO() : undefined,
  });
}

export function snoozeTask(id: string, until: string) {
  return updateTask(id, { snoozeUntil: until, reminderAt: until });
}

export function listChecklist(taskId: string): ChecklistItem[] {
  return (
    db()
      .prepare(`SELECT * FROM checklist_items WHERE task_id=? ORDER BY sort_order`)
      .all(taskId) as Record<string, unknown>[]
  ).map((row) => ({
    id: String(row.id),
    taskId: String(row.task_id),
    title: String(row.title),
    done: Boolean(row.done),
    sortOrder: Number(row.sort_order),
  }));
}

export function listAllChecklist(): ChecklistItem[] {
  return (
    db().prepare(`SELECT * FROM checklist_items ORDER BY sort_order`).all() as Record<string, unknown>[]
  ).map((row) => ({
    id: String(row.id),
    taskId: String(row.task_id),
    title: String(row.title),
    done: Boolean(row.done),
    sortOrder: Number(row.sort_order),
  }));
}

export function addChecklistItem(taskId: string, title: string) {
  const now = nowISO();
  const id = newId();
  const sort = (
    db().prepare(`SELECT COALESCE(MAX(sort_order),0)+1 AS n FROM checklist_items WHERE task_id=?`).get(taskId) as {
      n: number;
    }
  ).n;
  db()
    .prepare(`INSERT INTO checklist_items (id, task_id, title, done, sort_order, created_at) VALUES (?,?,?,0,?,?)`)
    .run(id, taskId, title.trim(), sort, now);
  logActivity({
    action: "checklist",
    entityType: "task",
    entityId: taskId,
    summary: `Added checklist item “${title.trim()}”`,
  });
  return listChecklist(taskId);
}

export function toggleChecklistItem(id: string, done: boolean) {
  db().prepare(`UPDATE checklist_items SET done=? WHERE id=?`).run(done ? 1 : 0, id);
  const row = db().prepare(`SELECT * FROM checklist_items WHERE id=?`).get(id) as { task_id: string; title: string };
  logActivity({
    action: "checklist",
    entityType: "task",
    entityId: row.task_id,
    summary: `${done ? "Checked" : "Unchecked"} “${row.title}”`,
  });
  return listChecklist(row.task_id);
}

export function listReminders(taskId?: string): ReminderRecord[] {
  const rows = (
    taskId
      ? db().prepare(`SELECT * FROM reminders WHERE task_id=? AND dismissed_at IS NULL ORDER BY remind_at`).all(taskId)
      : db().prepare(`SELECT * FROM reminders WHERE dismissed_at IS NULL ORDER BY remind_at`).all()
  ) as Record<string, unknown>[];
  return rows.map((row) => ({
    id: String(row.id),
    taskId: String(row.task_id),
    remindAt: String(row.remind_at),
    kind: row.kind as ReminderRecord["kind"],
    note: (row.note as string) ?? null,
    dismissedAt: (row.dismissed_at as string) ?? null,
    createdAt: String(row.created_at),
  }));
}

export function addReminder(
  taskId: string,
  input: { remindAt: string; kind?: ReminderRecord["kind"]; note?: string },
) {
  const id = newId();
  db()
    .prepare(`INSERT INTO reminders (id, task_id, remind_at, kind, note, created_at) VALUES (?,?,?,?,?,?)`)
    .run(id, taskId, input.remindAt, input.kind ?? "custom", input.note ?? null, nowISO());
  db().prepare(`UPDATE tasks SET reminder_at=?, updated_at=? WHERE id=?`).run(input.remindAt, nowISO(), taskId);
  logActivity({
    action: "reminder",
    entityType: "task",
    entityId: taskId,
    summary: `Reminder set for ${input.remindAt}`,
    after: { id, ...input },
  });
  return listReminders(taskId);
}

export function dismissReminder(id: string) {
  db().prepare(`UPDATE reminders SET dismissed_at=? WHERE id=?`).run(nowISO(), id);
}

export function isSnoozed(task: TaskRecord, now = nowDate()) {
  if (!task.snoozeUntil) return false;
  return new Date(task.snoozeUntil) > now;
}

export function visibleTask(task: TaskRecord, now = nowDate()) {
  if (task.deletedAt) return false;
  if (task.status === "done") return false;
  return !isSnoozed(task, now);
}

export function smartFilter(tasks: TaskRecord[], slug: string, now = nowDate()) {
  const open = tasks.filter((task) => !task.deletedAt && task.status !== "done");
  switch (slug) {
    case "today":
      return open.filter(
        (task) =>
          !isSnoozed(task, now) &&
          ((task.dueAt && isSameDay(task.dueAt, now)) ||
            (task.reminderAt && isSameDay(task.reminderAt, now)) ||
            task.kind === "office"),
      );
    case "overdue":
      return open.filter((task) => task.dueAt && isBeforeDay(task.dueAt, now) && !isSnoozed(task, now));
    case "upcoming":
      return open.filter((task) => task.dueAt && isAfterDay(task.dueAt, now));
    case "waiting":
      return open.filter((task) => task.status === "waiting");
    case "inbox":
      return open.filter((task) => task.status === "inbox" && !task.dueAt);
    case "reminders":
      return open.filter((task) => task.reminderAt && !isSnoozed(task, now));
    default:
      return open.filter((task) => task.listId === slug);
  }
}

export function searchTasks(query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return listTasks().filter((task) => {
    const hay = [
      task.title,
      task.notes,
      task.site,
      task.stayWhy,
      task.waitingOn,
      task.draftSubject,
      task.draftBody,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return q.split(/\s+/).every((word) => hay.includes(word));
  });
}

export function restoreTaskFromSnapshot(task: TaskRecord) {
  const now = nowISO();
  db()
    .prepare(
      `UPDATE tasks SET
        list_id=?, title=?, notes=?, status=?, priority=?, kind=?, due_at=?, reminder_at=?,
        snooze_until=?, completed_at=?, started_at=?, waiting_on=?, recurrence_json=?, site=?,
        stay_arrive=?, stay_depart=?, stay_why=?, draft_account_id=?, draft_to=?, draft_subject=?,
        draft_body=?, board_order=?, list_order=?, deleted_at=?, updated_at=?
       WHERE id=?`,
    )
    .run(
      task.listId,
      task.title,
      task.notes,
      task.status,
      task.priority,
      task.kind,
      task.dueAt,
      task.reminderAt,
      task.snoozeUntil,
      task.completedAt,
      task.startedAt,
      task.waitingOn,
      task.recurrence ? JSON.stringify(task.recurrence) : null,
      task.site,
      task.stayArrive,
      task.stayDepart,
      task.stayWhy,
      task.draftAccountId,
      task.draftTo,
      task.draftSubject,
      task.draftBody,
      task.boardOrder,
      task.listOrder,
      task.deletedAt,
      now,
      task.id,
    );
}

export type { CaptureDraft, Recurrence };
