"use client";

import { useMemo, useState } from "react";
import { addDays, dayKey, formatDay, isSameDay, monthGrid, monthLabel, weekDays } from "@/lib/dates";
import { useOffice } from "./OfficeProvider";
import { Button, Card, Empty, Input } from "./ui";
import { SectionTitle } from "./AppShell";

export function CalendarViews() {
  const { desk, setSelectedId, addEvent } = useOffice();
  const [mode, setMode] = useState<"month" | "week">("month");
  const [anchor, setAnchor] = useState(() => new Date());
  const [title, setTitle] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const days = mode === "month" ? monthGrid(anchor) : weekDays(anchor);
  const items = useMemo(() => {
    const tasks = (desk?.tasks ?? [])
      .filter((task) => task.dueAt)
      .map((task) => ({ id: task.id, title: task.title, at: task.dueAt!, kind: "task" as const }));
    const events = (desk?.events ?? []).map((event) => ({
      id: event.id,
      title: event.title,
      at: event.startsAt,
      kind: "event" as const,
    }));
    return [...tasks, ...events];
  }, [desk]);

  return (
    <div>
      <SectionTitle
        kicker="Local due dates · not a live Google Calendar"
        title={monthLabel(anchor)}
        aside={
          <div className="flex gap-2">
            <Button tone="paper" onClick={() => setAnchor(addDays(anchor, mode === "month" ? -30 : -7))}>
              Prev
            </Button>
            <Button tone="paper" onClick={() => setMode(mode === "month" ? "week" : "month")}>
              {mode === "month" ? "Week" : "Month"}
            </Button>
            <Button tone="paper" onClick={() => setAnchor(addDays(anchor, mode === "month" ? 30 : 7))}>
              Next
            </Button>
          </div>
        }
      />
      <div className={mode === "month" ? "grid grid-cols-7 gap-1.5" : "grid grid-cols-1 gap-2"}>
        {mode === "month" &&
          ["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
            <p key={`${d}-${i}`} className="text-center text-[11px] uppercase tracking-[0.16em] text-ink-faint">
              {d}
            </p>
          ))}
        {days.map((day) => {
          const key = dayKey(day);
          const onDay = items.filter((item) => isSameDay(item.at, day));
          const inMonth = day.getMonth() === anchor.getMonth();
          return (
            <Card
              key={key}
              className={`min-h-[92px] p-2 ${mode === "week" ? "min-h-[110px]" : ""} ${inMonth || mode === "week" ? "" : "opacity-40"}`}
            >
              <p className={`text-[13px] ${isSameDay(day, new Date()) ? "text-sage" : "text-ink-faint"}`}>
                {mode === "week" ? formatDay(day, { weekday: true }) : day.getDate()}
              </p>
              {onDay.map((item) => (
                <button
                  key={`${item.kind}-${item.id}`}
                  className="mt-1 block w-full truncate text-left text-[13px]"
                  onClick={() => (item.kind === "task" ? setSelectedId(item.id) : undefined)}
                >
                  {item.title}
                </button>
              ))}
            </Card>
          );
        })}
      </div>
      <form
        className="mt-6 grid gap-2 md:grid-cols-[1fr_auto_auto]"
        onSubmit={(event) => {
          event.preventDefault();
          if (!title || !startsAt) return;
          void addEvent({ title, startsAt });
          setTitle("");
        }}
      >
        <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Local event (not Google sync)" />
        <Input type="date" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} />
        <Button type="submit">Add event</Button>
      </form>
      {items.length === 0 && (
        <Empty title="Calendar is quiet." detail="It shows task due dates and optional local events. Google Calendar overlay comes later." />
      )}
    </div>
  );
}
