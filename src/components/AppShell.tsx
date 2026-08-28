"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { greeting } from "@/lib/dates";
import { PARK_NAME } from "@/lib/park";
import { OfficeProvider, useOffice } from "./OfficeProvider";
import { Card, cx, Input } from "./ui";
import { TaskEditor } from "./TaskEditor";

const NAV = [
  { href: "/", label: "Run" },
  { href: "/tasks", label: "Tasks" },
  { href: "/board", label: "Board" },
  { href: "/calendar", label: "Calendar" },
  { href: "/handoff", label: "Handoff" },
  { href: "/mail", label: "Mail" },
  { href: "/voice", label: "Voice" },
  { href: "/bench", label: "Bench" },
  { href: "/connections", label: "Connect" },
];

function Clock() {
  const [now, setNow] = useState("");
  useEffect(() => {
    const tick = () =>
      setNow(
        new Date().toLocaleString("en-US", {
          weekday: "short",
          hour: "numeric",
          minute: "2-digit",
        }),
      );
    tick();
    const id = window.setInterval(tick, 15000);
    return () => window.clearInterval(id);
  }, []);
  return <span className="text-[13px] tracking-wide text-ink-soft">{now}</span>;
}

function CaptureBar() {
  const { capture } = useOffice();
  const [text, setText] = useState("");
  const ref = useRef<HTMLInputElement>(null);

  async function submit(event?: React.FormEvent) {
    event?.preventDefault();
    if (!text.trim()) return;
    await capture(text, "capture");
    setText("");
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const typing = target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable;
      if (!typing && (event.key === "c" || event.key === "n" || event.key === "/")) {
        event.preventDefault();
        ref.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <form onSubmit={submit} className="no-print">
      <label className="sr-only" htmlFor="capture">
        Capture a desk task
      </label>
      <div className="flex items-center gap-2 rounded-full border border-rule bg-card px-4 py-2 shadow-[var(--shadow)]">
        <span className="hidden text-[12px] uppercase tracking-[0.18em] text-ink-faint sm:block">Capture</span>
        <input
          id="capture"
          ref={ref}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Site 14 not ready tomorrow 9am"
          className="min-w-0 flex-1 bg-transparent py-1 text-[16px] outline-none placeholder:text-ink-faint"
        />
        <button type="submit" className="text-[13px] text-sage">
          Add
        </button>
      </div>
    </form>
  );
}

function CommandPalette() {
  const { desk, paletteOpen, setPaletteOpen, capture, backup, setSelectedId } = useOffice();
  const router = useRouter();
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setQ("");
        setPaletteOpen(!paletteOpen);
      }
      if (event.key === "Escape") setPaletteOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paletteOpen, setPaletteOpen]);

  useEffect(() => {
    if (paletteOpen) {
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [paletteOpen]);

  if (!paletteOpen) return null;
  const query = q.trim().toLowerCase();
  const tasks = (desk?.tasks ?? []).filter((task) =>
    `${task.title} ${task.notes} ${task.site ?? ""}`.toLowerCase().includes(query),
  );
  const nav = NAV.filter((item) => item.label.toLowerCase().includes(query));

  return (
    <div className="fixed inset-0 z-50 bg-[#1c1914]/30 px-4 py-16 backdrop-blur-sm" onClick={() => setPaletteOpen(false)}>
      <Card className="mx-auto max-w-xl overflow-hidden p-0" onClick={(event) => event.stopPropagation()}>
        <Input
          ref={inputRef}
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder="Search tasks, jump, or capture…"
          className="rounded-none border-0 border-b border-rule bg-card"
          onKeyDown={async (event) => {
            if (event.key === "Enter" && q.trim()) {
              if (event.shiftKey) {
                await capture(q);
                setPaletteOpen(false);
              }
            }
          }}
        />
        <div className="max-h-[60vh] overflow-auto p-3 desk-scroll">
          <p className="px-2 pb-2 text-[11px] uppercase tracking-[0.16em] text-ink-faint">Go</p>
          {nav.map((item) => (
            <button
              key={item.href}
              className="flex w-full rounded-2xl px-3 py-2 text-left hover:bg-paper-deep/70"
              onClick={() => {
                router.push(item.href);
                setPaletteOpen(false);
              }}
            >
              {item.label}
            </button>
          ))}
          <p className="px-2 pb-2 pt-4 text-[11px] uppercase tracking-[0.16em] text-ink-faint">Tasks</p>
          {tasks.slice(0, 8).map((task) => (
            <button
              key={task.id}
              className="flex w-full rounded-2xl px-3 py-2 text-left hover:bg-paper-deep/70"
              onClick={() => {
                setSelectedId(task.id);
                setPaletteOpen(false);
              }}
            >
              {task.title}
            </button>
          ))}
          {query && (
            <button
              className="mt-2 w-full rounded-2xl px-3 py-2 text-left text-sage hover:bg-paper-deep/70"
              onClick={async () => {
                await capture(q);
                setPaletteOpen(false);
              }}
            >
              Capture “{q}”
            </button>
          )}
          <button
            className="mt-2 w-full rounded-2xl px-3 py-2 text-left hover:bg-paper-deep/70"
            onClick={async () => {
              await backup();
              setPaletteOpen(false);
            }}
          >
            Backup local database
          </button>
        </div>
      </Card>
    </div>
  );
}

function ToastBar() {
  const { toast, undo, dismissToast } = useOffice();
  if (!toast) return null;
  return (
    <div className="no-print fixed bottom-20 left-1/2 z-40 w-[min(92vw,420px)] -translate-x-1/2 md:bottom-8">
      <div className="flex items-center justify-between gap-3 rounded-full bg-ink px-4 py-2.5 text-[14px] text-[#f7f2e8] shadow-[var(--shadow)]">
        <span>{toast.message}</span>
        <span className="flex gap-2">
          {toast.undo && (
            <button className="text-brass" onClick={() => void undo()}>
              Undo
            </button>
          )}
          <button onClick={dismissToast}>✕</button>
        </span>
      </div>
    </div>
  );
}

function PhoneDock() {
  const pathname = usePathname();
  const items = [
    { href: "/", label: "Today" },
    { href: "/tasks", label: "Tasks" },
    { href: "/voice", label: "Voice" },
    { href: "/handoff", label: "More" },
  ];
  return (
    <nav className="no-print fixed inset-x-3 bottom-3 z-30 grid grid-cols-4 gap-1 rounded-full border border-rule bg-card/95 px-2 py-2 shadow-[var(--shadow)] backdrop-blur md:hidden">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={cx(
            "rounded-full px-2 py-2 text-center text-[13px]",
            pathname === item.href ? "bg-sage text-[#f7f2e8]" : "text-ink-soft",
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

function ShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { error, selectedId } = useOffice();

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[920px] flex-col px-4 pb-24 pt-5 md:pb-10">
      <header className="no-print mb-5 flex items-end justify-between gap-3">
        <div>
          <p className="text-[12px] uppercase tracking-[0.22em] text-ink-faint">Atlas</p>
          <h1 className="serif text-[34px] leading-none text-ink">{greeting()}.</h1>
          <p className="mt-1 text-[14px] text-ink-soft">{PARK_NAME} · park desk only</p>
        </div>
        <div className="text-right">
          <Clock />
          <p className="mt-1 text-[12px] text-ink-faint">Ctrl/⌘K · C to capture</p>
        </div>
      </header>

      <nav className="no-print mb-4 hidden flex-wrap gap-1.5 md:flex">
        {NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cx(
              "rounded-full px-3.5 py-1.5 text-[14px]",
              pathname === item.href ? "bg-sage text-[#f7f2e8]" : "bg-paper-deep/70 text-ink-soft hover:bg-paper-deep",
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="no-print mb-5">
        <CaptureBar />
      </div>

      {error && (
        <p className="mb-4 rounded-2xl bg-clay/10 px-4 py-3 text-[14px] text-clay">
          {error} Local SQLite still holds the desk on this machine.
        </p>
      )}

      <main className="flex-1">{children}</main>
      <CommandPalette />
      <ToastBar />
      <PhoneDock />
      {selectedId && <TaskEditor />}
      <footer className="no-print mt-10 pb-4 text-center text-[12px] text-ink-faint">
        Not a PMS. Not Strata. Firefly stays source of truth for imported park history.
      </footer>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <OfficeProvider>
      <ShellInner>{children}</ShellInner>
    </OfficeProvider>
  );
}

export function SectionTitle({ kicker, title, aside }: { kicker?: string; title: string; aside?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div>
        {kicker && <p className="text-[11px] uppercase tracking-[0.18em] text-ink-faint">{kicker}</p>}
        <h2 className="serif text-[28px] leading-tight">{title}</h2>
      </div>
      {aside}
    </div>
  );
}
