"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { DeskSnapshot, TaskRecord, TaskWrite } from "@/lib/types";

type Toast = { message: string; undo?: boolean } | null;

type OfficeApi = {
  desk: DeskSnapshot | null;
  loading: boolean;
  error: string | null;
  toast: Toast;
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
  refresh: () => Promise<void>;
  capture: (text: string, source?: string) => Promise<TaskRecord | null>;
  patch: (id: string, body: TaskWrite & { action?: string; status?: string }) => Promise<void>;
  remove: (id: string) => Promise<void>;
  undo: () => Promise<void>;
  say: (text: string) => Promise<{ spoken: string; taskIds: string[] }>;
  fileMail: (body: Record<string, unknown>) => Promise<void>;
  saveNote: (body: string) => Promise<void>;
  addCheck: (taskId: string, title: string) => Promise<void>;
  toggleCheck: (itemId: string, done: boolean) => Promise<void>;
  addReminder: (taskId: string, remindAt: string, kind?: string) => Promise<void>;
  addEvent: (body: { title: string; startsAt: string }) => Promise<void>;
  backup: () => Promise<void>;
  registerCallback: (url: string, label?: string) => Promise<void>;
  dismissToast: () => void;
};

const OfficeContext = createContext<OfficeApi | null>(null);

async function json(url: string, init?: RequestInit) {
  const response = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || data.reason || `Request failed (${response.status})`);
  return data;
}

export function OfficeProvider({ children }: { children: React.ReactNode }) {
  const [desk, setDesk] = useState<DeskSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const data = await json("/api/desk");
      setDesk(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reach the office database.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/desk")
      .then((response) => response.json())
      .then((data) => {
        if (!cancelled) {
          setDesk(data);
          setError(null);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not reach the office database.");
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const after = useCallback(
    async (message: string) => {
      await refresh();
      setToast({ message, undo: true });
    },
    [refresh],
  );

  const api = useMemo<OfficeApi>(
    () => ({
      desk,
      loading,
      error,
      toast,
      selectedId,
      setSelectedId,
      paletteOpen,
      setPaletteOpen,
      refresh,
      capture: async (text, source = "capture") => {
        const data = await json("/api/capture", { method: "POST", body: JSON.stringify({ text, source }) });
        await after(`Captured “${data.task.title}”`);
        setSelectedId(data.task.id);
        return data.task;
      },
      patch: async (id, body) => {
        await json(`/api/tasks/${id}`, { method: "PATCH", body: JSON.stringify(body) });
        await after("Saved.");
      },
      remove: async (id) => {
        await json(`/api/tasks/${id}`, { method: "DELETE" });
        if (selectedId === id) setSelectedId(null);
        await after("Moved to trash.");
      },
      undo: async () => {
        const data = await json("/api/undo", { method: "POST" });
        await refresh();
        setToast({ message: data.message, undo: false });
      },
      say: async (text) => {
        const data = await json("/api/voice/plan", { method: "POST", body: JSON.stringify({ text }) });
        await refresh();
        setToast({ message: data.spoken, undo: true });
        return data;
      },
      fileMail: async (body) => {
        await json("/api/mail", { method: "POST", body: JSON.stringify({ action: "file", ...body }) });
        await after("Filed a mail follow-up. Nothing was sent.");
      },
      saveNote: async (body) => {
        await json("/api/handoff", { method: "POST", body: JSON.stringify({ body }) });
        await refresh();
      },
      addCheck: async (taskId, title) => {
        await json("/api/checklist", { method: "POST", body: JSON.stringify({ taskId, title }) });
        await refresh();
      },
      toggleCheck: async (itemId, done) => {
        await json("/api/checklist", { method: "POST", body: JSON.stringify({ itemId, done }) });
        await refresh();
      },
      addReminder: async (taskId, remindAt, kind = "custom") => {
        await json("/api/reminders", { method: "POST", body: JSON.stringify({ taskId, remindAt, kind }) });
        await after("Reminder set.");
      },
      addEvent: async (body) => {
        await json("/api/events", { method: "POST", body: JSON.stringify(body) });
        await refresh();
      },
      backup: async () => {
        await json("/api/backup", { method: "POST" });
        setToast({ message: "Local database backup written.", undo: false });
      },
      registerCallback: async (url, label) => {
        await json("/api/bench/callbacks", { method: "POST", body: JSON.stringify({ url, label }) });
        await refresh();
      },
      dismissToast: () => setToast(null),
    }),
    [after, desk, error, loading, paletteOpen, refresh, selectedId, toast],
  );

  return <OfficeContext.Provider value={api}>{children}</OfficeContext.Provider>;
}

export function useOffice() {
  const value = useContext(OfficeContext);
  if (!value) throw new Error("useOffice must be used inside OfficeProvider");
  return value;
}
