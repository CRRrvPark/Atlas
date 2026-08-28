"use client";

import { useState } from "react";
import { formatWhen } from "@/lib/dates";
import { BOARD_COLUMNS } from "@/lib/park";
import type { BoardStatus, Priority, Recurrence, TaskWrite } from "@/lib/types";
import { useOffice } from "./OfficeProvider";
import { Button, Card, Field, Input, Textarea } from "./ui";

export function TaskEditor() {
  const { desk, selectedId, setSelectedId, patch, remove, addCheck, toggleCheck, addReminder } = useOffice();
  const selected = desk?.tasks.find((item) => item.id === selectedId);
  const items = desk?.checklists.filter((item) => item.taskId === selectedId) ?? [];
  const reminders = desk?.reminders.filter((item) => item.taskId === selectedId) ?? [];
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [checkTitle, setCheckTitle] = useState("");
  const [remindAt, setRemindAt] = useState("");

  if (!selected) return null;
  const task = selected;
  const save = (body: TaskWrite) => patch(task.id, body);

  return (
    <div className="fixed inset-0 z-40 bg-[#1c1914]/25 px-3 py-6 backdrop-blur-sm md:px-8" onClick={() => setSelectedId(null)}>
      <Card className="mx-auto flex max-h-[92vh] max-w-xl flex-col overflow-hidden" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-rule px-5 py-3">
          <p className="text-[12px] uppercase tracking-[0.16em] text-ink-faint">Task</p>
          <button onClick={() => setSelectedId(null)} className="text-ink-soft">
            Close
          </button>
        </div>
        <div className="desk-scroll flex-1 space-y-4 overflow-auto px-5 py-4">
          <Input defaultValue={task.title} onBlur={(event) => void save({ title: event.target.value })} />
          <Textarea
            defaultValue={task.notes}
            rows={3}
            placeholder="Notes"
            onBlur={(event) => void save({ notes: event.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Field label="List">
              <select
                className="w-full rounded-2xl border border-rule bg-paper px-3 py-2.5"
                value={task.listId}
                onChange={(event) => void save({ listId: event.target.value })}
              >
                {desk?.lists.map((list) => (
                  <option key={list.id} value={list.id}>
                    {list.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Board">
              <select
                className="w-full rounded-2xl border border-rule bg-paper px-3 py-2.5"
                value={task.status}
                onChange={(event) => void patch(task.id, { action: "move", status: event.target.value as BoardStatus })}
              >
                {BOARD_COLUMNS.map((col) => (
                  <option key={col.id} value={col.id}>
                    {col.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Priority">
              <select
                className="w-full rounded-2xl border border-rule bg-paper px-3 py-2.5"
                value={task.priority}
                onChange={(event) => void save({ priority: event.target.value as Priority })}
              >
                {["none", "low", "normal", "high", "urgent"].map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </Field>
            <Field label="Due">
              <Input
                type="datetime-local"
                defaultValue={task.dueAt?.slice(0, 16) ?? ""}
                onBlur={(event) => void save({ dueAt: event.target.value || null })}
              />
            </Field>
          </div>
          <Field label="Waiting on">
            <Input
              defaultValue={task.waitingOn ?? ""}
              onBlur={(event) => void save({ waitingOn: event.target.value || null })}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Site">
              <Input
                defaultValue={task.site ?? ""}
                placeholder="14"
                onBlur={(event) => void save({ site: event.target.value || null })}
              />
            </Field>
            <Field label="Why they came">
              <Input
                defaultValue={task.stayWhy ?? ""}
                placeholder="Family weekend — not occupancy"
                onBlur={(event) => void save({ stayWhy: event.target.value || null })}
              />
            </Field>
            <Field label="Arrive">
              <Input
                type="date"
                defaultValue={task.stayArrive?.slice(0, 10) ?? ""}
                onBlur={(event) => void save({ stayArrive: event.target.value || null })}
              />
            </Field>
            <Field label="Depart">
              <Input
                type="date"
                defaultValue={task.stayDepart?.slice(0, 10) ?? ""}
                onBlur={(event) => void save({ stayDepart: event.target.value || null })}
              />
            </Field>
          </div>
          <Field label="Recurrence">
            <select
              className="w-full rounded-2xl border border-rule bg-paper px-3 py-2.5"
              value={task.recurrence?.freq ?? ""}
              onChange={(event) => {
                const freq = event.target.value as Recurrence["freq"] | "";
                void save({ recurrence: freq ? { freq, interval: 1 } : null });
              }}
            >
              <option value="">Does not repeat</option>
              <option value="daily">Daily</option>
              <option value="weekdays">Weekdays</option>
              <option value="weekly">Weekly</option>
            </select>
          </Field>

          <div>
            <p className="mb-2 text-[12px] uppercase tracking-[0.16em] text-ink-faint">Checklist</p>
            {items.map((item) => (
              <label key={item.id} className="flex items-center gap-3 py-1.5">
                <input type="checkbox" checked={item.done} onChange={(event) => void toggleCheck(item.id, event.target.checked)} />
                <span className={item.done ? "text-ink-faint line-through" : ""}>{item.title}</span>
              </label>
            ))}
            <form
              className="mt-2 flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                if (!checkTitle.trim()) return;
                void addCheck(task.id, checkTitle);
                setCheckTitle("");
              }}
            >
              <Input value={checkTitle} onChange={(event) => setCheckTitle(event.target.value)} placeholder="Add a step" />
              <Button type="submit" tone="paper">
                Add
              </Button>
            </form>
          </div>

          <div>
            <p className="mb-2 text-[12px] uppercase tracking-[0.16em] text-ink-faint">Reminders</p>
            {reminders.length === 0 && (
              <p className="text-[14px] text-ink-soft">None yet. Reminders are first-class, not decoration.</p>
            )}
            {reminders.map((item) => (
              <p key={item.id} className="py-1 text-[15px]">
                {formatWhen(item.remindAt)} · {item.kind}
              </p>
            ))}
            <form
              className="mt-2 flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                if (!remindAt) return;
                void addReminder(task.id, remindAt);
                setRemindAt("");
              }}
            >
              <Input type="datetime-local" value={remindAt} onChange={(event) => setRemindAt(event.target.value)} />
              <Button type="submit" tone="paper">
                Remind
              </Button>
            </form>
          </div>

          <div>
            <p className="mb-2 text-[12px] uppercase tracking-[0.16em] text-ink-faint">Park mail draft</p>
            <p className="mb-2 text-[13px] text-ink-soft">Draft only. Send is not connected. Park accounts only.</p>
            <Field label="Account">
              <select
                className="w-full rounded-2xl border border-rule bg-paper px-3 py-2.5"
                value={task.draftAccountId ?? "park-gmail"}
                onChange={(event) => void save({ draftAccountId: event.target.value })}
              >
                <option value="park-gmail">Park Gmail (rv-park)</option>
                <option value="park-zoho">Park Zoho Mail</option>
              </select>
            </Field>
            <div className="mt-2 space-y-2">
              <Input
                defaultValue={task.draftTo ?? ""}
                placeholder="To"
                onBlur={(event) => void save({ draftTo: event.target.value || null })}
              />
              <Input
                defaultValue={task.draftSubject ?? ""}
                placeholder="Subject"
                onBlur={(event) => void save({ draftSubject: event.target.value || null })}
              />
              <Textarea
                defaultValue={task.draftBody ?? ""}
                placeholder="Draft body"
                rows={4}
                onBlur={(event) => void save({ draftBody: event.target.value || null })}
              />
              <Button type="button" tone="paper" disabled>
                Send is blocked until OAuth
              </Button>
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-rule px-5 py-3">
          {task.status === "done" ? (
            <Button tone="paper" onClick={() => void patch(task.id, { action: "reopen" })}>
              Reopen
            </Button>
          ) : (
            <Button onClick={() => void patch(task.id, { action: "complete" })}>Complete</Button>
          )}
          {confirmDelete ? (
            <Button tone="clay" onClick={() => void remove(task.id)}>
              Confirm trash
            </Button>
          ) : (
            <Button tone="ghost" onClick={() => setConfirmDelete(true)}>
              Trash
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
