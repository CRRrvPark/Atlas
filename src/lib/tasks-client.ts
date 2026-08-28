import type { TaskRecord } from "./types";

function dayKey(value: string | Date) {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    return value.slice(0, 10);
  }
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function isSnoozed(task: TaskRecord, now = new Date()) {
  return Boolean(task.snoozeUntil && new Date(task.snoozeUntil) > now);
}

export function smartFilter(tasks: TaskRecord[], slug: string, now = new Date()) {
  const open = tasks.filter((task) => !task.deletedAt && task.status !== "done");
  switch (slug) {
    case "today":
      return open.filter(
        (task) =>
          !isSnoozed(task, now) &&
          ((task.dueAt && dayKey(task.dueAt) === dayKey(now)) ||
            (task.reminderAt && dayKey(task.reminderAt) === dayKey(now))),
      );
    case "overdue":
      return open.filter((task) => task.dueAt && dayKey(task.dueAt) < dayKey(now) && !isSnoozed(task, now));
    case "upcoming":
      return open.filter((task) => task.dueAt && dayKey(task.dueAt) > dayKey(now));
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
