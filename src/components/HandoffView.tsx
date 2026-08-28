"use client";

import Link from "next/link";
import { useState } from "react";
import { useOffice } from "./OfficeProvider";
import { TaskRow } from "./TaskRow";
import { Button, Card, Empty, Textarea } from "./ui";
import { SectionTitle } from "./AppShell";

export function HandoffView() {
  const { desk, saveNote } = useOffice();
  const [body, setBody] = useState<string | null>(null);
  const note = body ?? desk?.shiftNote?.body ?? "";
  const tasks = desk?.tasks.filter((task) => task.status !== "done") ?? [];
  const open = tasks.filter((task) => task.status === "inbox" || task.status === "doing");
  const started = tasks.filter((task) => task.startedAt);
  const waiting = tasks.filter((task) => task.status === "waiting");

  return (
    <div>
      <SectionTitle kicker="Shift handoff" title="What the next person needs" />
      <div className="mb-4 flex flex-wrap gap-2 md:hidden">
        {[
          ["/calendar", "Calendar"],
          ["/mail", "Mail"],
          ["/bench", "Bench"],
          ["/connections", "Connect"],
        ].map(([href, label]) => (
          <Link key={href} href={href} className="rounded-full bg-paper-deep px-3 py-1.5 text-[13px] text-ink-soft">
            {label}
          </Link>
        ))}
      </div>
      <p className="mb-6 max-w-xl text-[16px] leading-7 text-ink-soft">
        Open work, what you started, and what is waiting on someone. Leave a note. No invented occupancy.
      </p>
      <Card className="mb-6 p-4">
        <Textarea
          rows={4}
          value={note}
          onChange={(event) => setBody(event.target.value)}
          placeholder="What the next person at the desk should know…"
        />
        <div className="mt-3 flex justify-end">
          <Button onClick={() => void saveNote(note)}>Save note</Button>
        </div>
      </Card>
      <div className="grid gap-6">
        <section>
          <h3 className="serif text-[24px]">Open</h3>
          {open.length === 0 ? <Empty title="Nothing open." detail="The desk is clear." /> : open.map((task) => <TaskRow key={task.id} task={task} />)}
        </section>
        <section>
          <h3 className="serif text-[24px]">Started</h3>
          {started.length === 0 ? (
            <p className="mt-2 text-[15px] text-ink-soft">Nothing marked in progress.</p>
          ) : (
            started.map((task) => <TaskRow key={task.id} task={task} />)
          )}
        </section>
        <section>
          <h3 className="serif text-[24px]">Waiting</h3>
          {waiting.length === 0 ? (
            <p className="mt-2 text-[15px] text-ink-soft">Nobody is waiting on a callback.</p>
          ) : (
            waiting.map((task) => <TaskRow key={task.id} task={task} />)
          )}
        </section>
      </div>
    </div>
  );
}
