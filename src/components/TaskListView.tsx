"use client";

import { useMemo, useState } from "react";
import { SMART_LISTS } from "@/lib/park";
import { smartFilter } from "@/lib/tasks-client";
import { useOffice } from "./OfficeProvider";
import { TaskRow } from "./TaskRow";
import { Empty } from "./ui";
import { SectionTitle } from "./AppShell";

export function TaskListView({ initial = "today" }: { initial?: string }) {
  const { desk } = useOffice();
  const [slug, setSlug] = useState(initial);
  const lists = desk?.lists ?? [];
  const tasks = desk?.tasks;
  const shown = useMemo(() => {
    const all = tasks ?? [];
    if (SMART_LISTS.some((item) => item.slug === slug)) return smartFilter(all, slug);
    return all.filter((task) => task.listId === slug && task.status !== "done");
  }, [slug, tasks]);
  const done = (tasks ?? []).filter((task) => task.listId === slug && task.status === "done").slice(0, 8);

  return (
    <div>
      <SectionTitle kicker="Same tasks as the board" title="Lists" />
      <div className="mb-5 flex flex-wrap gap-1.5">
        {SMART_LISTS.map((item) => (
          <button
            key={item.slug}
            onClick={() => setSlug(item.slug)}
            className={`rounded-full px-3 py-1.5 text-[14px] ${slug === item.slug ? "bg-ink text-[#f7f2e8]" : "bg-paper-deep/80 text-ink-soft"}`}
          >
            {item.name}
          </button>
        ))}
        {lists.map((item) => (
          <button
            key={item.id}
            onClick={() => setSlug(item.id)}
            className={`rounded-full px-3 py-1.5 text-[14px] ${slug === item.id ? "bg-ink text-[#f7f2e8]" : "bg-paper-deep/80 text-ink-soft"}`}
          >
            {item.name}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <Empty title="Nothing here." detail="This list is empty. Capture above — Atlas will not invent arrivals, occupancy, or mail." />
      ) : (
        shown.map((task) => (
          <TaskRow key={task.id} task={task} items={desk?.checklists.filter((item) => item.taskId === task.id)} large />
        ))
      )}
      {done.length > 0 && SMART_LISTS.every((item) => item.slug !== slug) && (
        <div className="mt-8">
          <p className="mb-2 text-[12px] uppercase tracking-[0.16em] text-ink-faint">Completed</p>
          {done.map((task) => (
            <TaskRow key={task.id} task={task} />
          ))}
        </div>
      )}
    </div>
  );
}
