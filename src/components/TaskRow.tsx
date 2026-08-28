"use client";

import { formatWhen } from "@/lib/dates";
import type { ChecklistItem, TaskRecord } from "@/lib/types";
import { useOffice } from "./OfficeProvider";
import { cx, PriorityMark } from "./ui";

export function TaskRow({
  task,
  items = [],
  large = false,
}: {
  task: TaskRecord;
  items?: ChecklistItem[];
  large?: boolean;
}) {
  const { patch, setSelectedId } = useOffice();
  const open = items.filter((item) => !item.done).length;
  const meta = [
    task.site && `Site ${task.site}`,
    task.dueAt && formatWhen(task.dueAt),
    task.reminderAt && `remind ${formatWhen(task.reminderAt)}`,
    task.waitingOn && `waiting on ${task.waitingOn}`,
    task.stayWhy,
    open ? `${open} open on checklist` : "",
  ].filter(Boolean);

  return (
    <div className="group flex items-start gap-3 border-b border-rule/70 py-3.5">
      <button
        aria-label={task.status === "done" ? "Reopen" : "Complete"}
        onClick={() => void patch(task.id, { action: task.status === "done" ? "reopen" : "complete" })}
        className={cx(
          "mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border",
          task.status === "done" ? "border-sage bg-sage text-[#f7f2e8]" : "border-ink/25 hover:border-sage",
        )}
      >
        {task.status === "done" ? "✓" : ""}
      </button>
      <PriorityMark priority={task.priority} />
      <button className="min-w-0 flex-1 text-left" onClick={() => setSelectedId(task.id)}>
        <p className={cx(large ? "text-[20px] leading-7" : "text-[17px] leading-6", task.status === "done" && "text-ink-faint line-through")}>
          {task.title}
        </p>
        {meta.length > 0 && <p className="mt-1 text-[13px] text-ink-soft">{meta.join(" · ")}</p>}
      </button>
    </div>
  );
}
