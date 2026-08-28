import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { PARK_LISTS } from "./park";
import { applyParkTz, nowISO, toLocalISO, addDays, startOfDay, nowDate } from "./dates";
import { newId } from "./ids";

applyParkTz();

type Db = Database.Database;

const globalForDb = globalThis as unknown as { atlasDb?: Db; atlasDbPath?: string };

export function databasePath() {
  return process.env.DATABASE_PATH || path.join(process.cwd(), "data", "atlas.db");
}

export function getDb(): Db {
  const file = databasePath();
  if (globalForDb.atlasDb && globalForDb.atlasDbPath === file) {
    return globalForDb.atlasDb;
  }
  if (globalForDb.atlasDb) {
    try {
      globalForDb.atlasDb.close();
    } catch {
      /* ignore */
    }
    globalForDb.atlasDb = undefined;
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  migrate(db);
  globalForDb.atlasDb = db;
  globalForDb.atlasDbPath = file;
  return db;
}

export function resetDbForTests(file: string) {
  process.env.DATABASE_PATH = file;
  if (globalForDb.atlasDb) {
    try {
      globalForDb.atlasDb.close();
    } catch {
      /* ignore */
    }
    globalForDb.atlasDb = undefined;
    globalForDb.atlasDbPath = undefined;
  }
  for (const suffix of ["", "-wal", "-shm"]) {
    const p = file + suffix;
    if (fs.existsSync(p)) fs.unlinkSync(p);
  }
  return getDb();
}

function migrate(db: Db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS lists (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      color TEXT NOT NULL DEFAULT '#3e5347',
      sort_order INTEGER NOT NULL DEFAULT 0,
      system INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      list_id TEXT NOT NULL REFERENCES lists(id),
      title TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'inbox',
      priority TEXT NOT NULL DEFAULT 'normal',
      kind TEXT NOT NULL DEFAULT 'general',
      due_at TEXT,
      reminder_at TEXT,
      snooze_until TEXT,
      completed_at TEXT,
      started_at TEXT,
      waiting_on TEXT,
      parent_id TEXT,
      recurrence_json TEXT,
      site TEXT,
      stay_arrive TEXT,
      stay_depart TEXT,
      stay_why TEXT,
      source TEXT NOT NULL DEFAULT 'capture',
      mail_account_id TEXT,
      mail_message_id TEXT,
      draft_account_id TEXT,
      draft_to TEXT,
      draft_subject TEXT,
      draft_body TEXT,
      board_order INTEGER NOT NULL DEFAULT 0,
      list_order INTEGER NOT NULL DEFAULT 0,
      deleted_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS checklist_items (
      id TEXT PRIMARY KEY,
      task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      done INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reminders (
      id TEXT PRIMARY KEY,
      task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
      remind_at TEXT NOT NULL,
      kind TEXT NOT NULL DEFAULT 'custom',
      note TEXT,
      dismissed_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      starts_at TEXT NOT NULL,
      ends_at TEXT,
      all_day INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS activity (
      id TEXT PRIMARY KEY,
      at TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      summary TEXT NOT NULL,
      before_json TEXT,
      after_json TEXT
    );

    CREATE TABLE IF NOT EXISTS shift_notes (
      id TEXT PRIMARY KEY,
      body TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS mail_drafts (
      id TEXT PRIMARY KEY,
      task_id TEXT,
      account_id TEXT NOT NULL,
      to_addr TEXT NOT NULL DEFAULT '',
      subject TEXT NOT NULL DEFAULT '',
      body TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'draft',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bench_inbound (
      id TEXT PRIMARY KEY,
      received_at TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      secret_ok INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'accepted'
    );

    CREATE TABLE IF NOT EXISTS bench_callbacks (
      id TEXT PRIMARY KEY,
      url TEXT NOT NULL,
      label TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS device_tokens (
      id TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      identity TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL,
      last_used_at TEXT,
      revoked_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_tasks_list ON tasks(list_id);
    CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
    CREATE INDEX IF NOT EXISTS idx_tasks_due ON tasks(due_at);
    CREATE INDEX IF NOT EXISTS idx_tasks_deleted ON tasks(deleted_at);
    CREATE INDEX IF NOT EXISTS idx_reminders_at ON reminders(remind_at);
    CREATE INDEX IF NOT EXISTS idx_activity_at ON activity(at);
  `);

  seed(db);
}

function seed(db: Db) {
  const now = nowISO();
  const insertList = db.prepare(
    `INSERT OR IGNORE INTO lists (id, slug, name, color, sort_order, system, created_at, updated_at)
     VALUES (@id, @slug, @name, @color, @sort, 1, @now, @now)`,
  );
  PARK_LISTS.forEach((list, index) => {
    insertList.run({
      id: list.slug,
      slug: list.slug,
      name: list.name,
      color: list.color,
      sort: index,
      now,
    });
  });

  const existing = db.prepare(`SELECT COUNT(*) AS n FROM tasks`).get() as { n: number };
  if (existing.n > 0) return;

  const morning = toLocalISO(startOfDay(nowDate()));
  const openId = newId();
  const closeId = newId();
  const walkId = newId();
  const trashId = newId();

  const insertTask = db.prepare(
    `INSERT INTO tasks (
      id, list_id, title, notes, status, priority, kind, due_at, recurrence_json,
      source, board_order, list_order, created_at, updated_at
    ) VALUES (
      @id, @listId, @title, '', 'inbox', 'normal', 'office', @due, @recurrence,
      'recurring', 0, @order, @now, @now
    )`,
  );

  insertTask.run({
    id: openId,
    listId: "office",
    title: "Open the office",
    due: morning,
    recurrence: JSON.stringify({ freq: "daily", interval: 1 }),
    order: 0,
    now,
  });
  insertTask.run({
    id: closeId,
    listId: "office",
    title: "Close the office",
    due: morning,
    recurrence: JSON.stringify({ freq: "daily", interval: 1 }),
    order: 1,
    now,
  });
  insertTask.run({
    id: walkId,
    listId: "maintenance",
    title: "Morning walk",
    due: morning,
    recurrence: JSON.stringify({ freq: "daily", interval: 1 }),
    order: 0,
    now,
  });
  insertTask.run({
    id: trashId,
    listId: "maintenance",
    title: "Trash and dumpsters",
    due: morning,
    recurrence: JSON.stringify({ freq: "daily", interval: 1 }),
    order: 1,
    now,
  });

  const item = db.prepare(
    `INSERT INTO checklist_items (id, task_id, title, done, sort_order, created_at)
     VALUES (?, ?, ?, 0, ?, ?)`,
  );
  [
    [openId, "Lights and porch"],
    [openId, "Voicemail"],
    [openId, "Cash drawer"],
    [closeId, "Lock the door"],
    [closeId, "Lights off"],
    [closeId, "Night voicemail"],
    [walkId, "Restrooms"],
    [walkId, "Laundry"],
    [walkId, "Office lot"],
    [trashId, "Office cans"],
    [trashId, "Dumpster lids"],
  ].forEach(([taskId, title], index) => {
    item.run(newId(), taskId, title, index, now);
  });

  db.prepare(`INSERT INTO shift_notes (id, body, updated_at) VALUES ('current', '', ?)`).run(now);
}

export function rowToTask(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    listId: String(row.list_id),
    title: String(row.title),
    notes: String(row.notes ?? ""),
    status: row.status as never,
    priority: row.priority as never,
    kind: row.kind as never,
    dueAt: (row.due_at as string) ?? null,
    reminderAt: (row.reminder_at as string) ?? null,
    snoozeUntil: (row.snooze_until as string) ?? null,
    completedAt: (row.completed_at as string) ?? null,
    startedAt: (row.started_at as string) ?? null,
    waitingOn: (row.waiting_on as string) ?? null,
    parentId: (row.parent_id as string) ?? null,
    recurrence: row.recurrence_json ? JSON.parse(String(row.recurrence_json)) : null,
    site: (row.site as string) ?? null,
    stayArrive: (row.stay_arrive as string) ?? null,
    stayDepart: (row.stay_depart as string) ?? null,
    stayWhy: (row.stay_why as string) ?? null,
    source: row.source as never,
    mailAccountId: (row.mail_account_id as string) ?? null,
    mailMessageId: (row.mail_message_id as string) ?? null,
    draftAccountId: (row.draft_account_id as string) ?? null,
    draftTo: (row.draft_to as string) ?? null,
    draftSubject: (row.draft_subject as string) ?? null,
    draftBody: (row.draft_body as string) ?? null,
    boardOrder: Number(row.board_order ?? 0),
    listOrder: Number(row.list_order ?? 0),
    deletedAt: (row.deleted_at as string) ?? null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export { addDays };
