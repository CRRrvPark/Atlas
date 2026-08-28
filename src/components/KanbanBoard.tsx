"use client";

import { DndContext, PointerSensor, useDraggable, useDroppable, useSensor, useSensors } from "@dnd-kit/core";
import type { DragEndEvent } from "@dnd-kit/core";
import { BOARD_COLUMNS } from "@/lib/park";
import type { BoardStatus, TaskRecord } from "@/lib/types";
import { useOffice } from "./OfficeProvider";
import { Card, cx } from "./ui";
import { formatWhen } from "@/lib/dates";
import { SectionTitle } from "./AppShell";

function CardItem({ task }: { task: TaskRecord }) {
  const { setSelectedId } = useOffice();
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: task.id });
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined;
  return (
    <button
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={() => setSelectedId(task.id)}
      className={cx(
        "mb-2 w-full rounded-2xl border border-rule bg-paper px-3 py-3 text-left",
        isDragging && "opacity-60",
      )}
    >
      <p className="text-[16px] leading-5">{task.title}</p>
      <p className="mt-1 text-[12px] text-ink-soft">
        {[task.site && `Site ${task.site}`, task.dueAt && formatWhen(task.dueAt), task.waitingOn].filter(Boolean).join(" · ")}
      </p>
    </button>
  );
}

function Column({ id, label, tasks }: { id: BoardStatus; label: string; tasks: TaskRecord[] }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <Card className={cx("flex min-h-[220px] flex-col p-3", isOver && "ring-4 ring-sage/15")}>
      <p className="mb-2 px-1 text-[12px] uppercase tracking-[0.16em] text-ink-faint">
        {label} · {tasks.length}
      </p>
      <div ref={setNodeRef} className="min-h-[160px] flex-1">
        {tasks.map((task) => (
          <CardItem key={task.id} task={task} />
        ))}
      </div>
    </Card>
  );
}

export function KanbanBoard() {
  const { desk, patch } = useOffice();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  const tasks = desk?.tasks ?? [];

  function onDragEnd(event: DragEndEvent) {
    const over = event.over?.id;
    if (!over) return;
    const status = String(over) as BoardStatus;
    if (!BOARD_COLUMNS.some((col) => col.id === status)) return;
    void patch(String(event.active.id), { action: "move", status });
  }

  return (
    <div>
      <SectionTitle kicker="Same tasks as the lists" title="Board" />
      <DndContext sensors={sensors} onDragEnd={onDragEnd}>
        <div className="grid grid-cols-1 gap-3 min-[720px]:grid-cols-2">
          {BOARD_COLUMNS.map((col) => (
            <Column
              key={col.id}
              id={col.id}
              label={col.label}
              tasks={tasks.filter((task) => task.status === col.id)}
            />
          ))}
        </div>
      </DndContext>
    </div>
  );
}
