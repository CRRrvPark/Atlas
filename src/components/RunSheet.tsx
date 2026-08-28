"use client";

import { formatDay } from "@/lib/dates";
import { smartFilter } from "@/lib/tasks-client";
import { useOffice } from "./OfficeProvider";
import { TaskRow } from "./TaskRow";
import { Empty } from "./ui";
import { SectionTitle } from "./AppShell";

export function RunSheet() {
  const { desk } = useOffice();
  const tasks = desk?.tasks ?? [];
  const overdue = smartFilter(tasks, "overdue");
  const today = smartFilter(tasks, "today");
  const arrivals = tasks.filter((task) => task.listId === "arrivals" && task.status !== "done");
  const departures = tasks.filter((task) => task.listId === "departures" && task.status !== "done");
  const notReady = tasks.filter((task) => task.kind === "site_not_ready" && task.status !== "done");

  return (
    <div>
      <SectionTitle kicker="Daily run sheet" title={formatDay(new Date(), { weekday: true })} />
      <p className="mb-8 max-w-xl text-[16px] leading-7 text-ink-soft">
        Today, overdue, arrivals, and departures — readable at arm’s length. No occupancy or revenue. Capture anything that must not die in the inbox.
      </p>

      {overdue.length > 0 && (
        <section className="mb-8">
          <h3 className="serif text-[26px] text-clay">Overdue</h3>
          {overdue.map((task) => (
            <TaskRow key={task.id} task={task} large items={desk?.checklists.filter((item) => item.taskId === task.id)} />
          ))}
        </section>
      )}

      <section className="mb-8">
        <h3 className="serif text-[26px]">Today</h3>
        {today.length === 0 ? (
          <Empty title="Today is clear." detail="Recurring open, close, walk, and trash live here when they are due. Nothing is invented." />
        ) : (
          today.map((task) => (
            <TaskRow key={task.id} task={task} large items={desk?.checklists.filter((item) => item.taskId === task.id)} />
          ))
        )}
      </section>

      {notReady.length > 0 && (
        <section className="mb-8">
          <h3 className="serif text-[26px]">Site not ready</h3>
          {notReady.map((task) => (
            <TaskRow key={task.id} task={task} large />
          ))}
        </section>
      )}

      <section className="mb-8">
        <h3 className="serif text-[26px]">Arrivals</h3>
        {arrivals.length === 0 ? (
          <p className="mt-2 text-[15px] text-ink-soft">No arrival work on the desk. Firefly remains source of truth for stay history.</p>
        ) : (
          arrivals.map((task) => <TaskRow key={task.id} task={task} large />)
        )}
      </section>

      <section>
        <h3 className="serif text-[26px]">Departures</h3>
        {departures.length === 0 ? (
          <p className="mt-2 text-[15px] text-ink-soft">No departure work on the desk.</p>
        ) : (
          departures.map((task) => <TaskRow key={task.id} task={task} large />)
        )}
      </section>
    </div>
  );
}
