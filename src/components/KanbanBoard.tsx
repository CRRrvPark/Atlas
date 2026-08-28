"use client";

import { DndContext, PointerSensor, closestCorners, useDraggable, useDroppable, useSensor, useSensors } from "@dnd-kit/core";
import type { DragEndEvent } from "@dnd-kit/core";
import { BOARD_COLUMNS } from "@/lib/park";
import type { BoardStatus, TaskRecord } from "@/lib/types";
import { useOffice } from "./OfficeProvider";
import { Card, cx } from "./ui";
import { formatWhen } from "@/lib/dates";
import { SectionTitle } from "./AppShell";

function CardItem({ task }: { task: TaskRecord }) {
  const { setSelectedId } = useOffice();
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
    data: { status: task.status, type: "task" },
  });
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined;
  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cx(
        "mb-2 w-full rounded-2xl border border-rule bg-paper px-3 py-3 text-left",
        isDragging && "opacity-60",
      )}
    >
      <button
        type="button"
        className="mb-1 text-[11px] uppercase tracking-[0.16em] text-ink-faint"
        {...listeners}
        {...attributes}
      >
        Drag
      </button>
      <button type="button" className="block w-full text-left" onClick={() => setSelectedId(task.id)}>
        <p className="text-[16px] leading-5">{task.title}</p>
        <p className="mt-1 text-[12px] text-ink-soft">
          {[task.site && `Site ${task.site}`, task.dueAt && formatWhen(task.dueAt), task.waitingOn].filter(Boolean).join(" · ")}
        </p>
      </button>
    </div>
  );
}

function Column({ id, label, tasks }: { id: BoardStatus; label: string; tasks: TaskRecord[] }) {
  const { setNodeRef, isOver } = useDroppable({ id, data: { status: id, type: "column" } });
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

function resolveStatus(overId: string | undefined, overStatus: unknown, tasks: TaskRecord[]): BoardStatus | null {
  if (typeof overStatus === "string" && BOARD_COLUMNS.some((col) => col.id === overStatus)) {
    return overStatus as BoardStatus;
  }
  if (overId && BOARD_COLUMNS.some((col) => col.id === overId)) {
    return overId as BoardStatus;
  }
  const overTask = tasks.find((task) => task.id === overId);
  return overTask ? overTask.status : null;
}

export function KanbanBoard() {
  const { desk, patch } = useOffice();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));
  const tasks = desk?.tasks ?? [];

  function onDragEnd(event: DragEndEvent) {
    const status = resolveStatus(
      event.over ? String(event.over.id) : undefined,
      event.over?.data.current?.status,
      tasks,
    );
    if (!status || status === event.active.data.current?.status) return;
    void patch(String(event.active.id), { action: "move", status });
  }

  return (
    <div>
      <SectionTitle kicker="Same tasks as the lists" title="Board" />
      <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={onDragEnd}>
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
