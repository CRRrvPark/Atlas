import { PARK_MAIL_ACCOUNTS, PERSONAL_GMAIL_DENY } from "./park";
import type { MailAccount, MailDraft } from "./types";
import { getDb } from "./db";
import { nowISO } from "./dates";
import { newId } from "./ids";
import { addReminder, createTask } from "./tasks";
import { logActivity } from "./activity";

export function mailAccounts(): MailAccount[] {
  return PARK_MAIL_ACCOUNTS.map((account) => ({
    ...account,
    connected: false,
  }));
}

export function assertParkMailAccount(accountId: string) {
  const account = PARK_MAIL_ACCOUNTS.find((item) => item.id === accountId);
  if (!account) {
    throw new Error("Only the two park work accounts can be used: rv-park Gmail and Park Zoho Mail.");
  }
  return account;
}

export function assertNotPersonal(address: string) {
  const lower = address.trim().toLowerCase();
  if (PERSONAL_GMAIL_DENY.includes(lower) || lower.includes("mathew.birchard25")) {
    throw new Error("Personal Gmail is not allowed in Atlas.");
  }
}

export function listDrafts(): MailDraft[] {
  return (getDb().prepare(`SELECT * FROM mail_drafts ORDER BY updated_at DESC`).all() as Record<string, unknown>[]).map(
    (row) => ({
      id: String(row.id),
      taskId: (row.task_id as string) ?? null,
      accountId: String(row.account_id),
      toAddr: String(row.to_addr),
      subject: String(row.subject),
      body: String(row.body),
      status: "draft",
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    }),
  );
}

export function saveDraft(input: {
  taskId?: string | null;
  accountId: string;
  toAddr?: string;
  subject?: string;
  body?: string;
}) {
  assertParkMailAccount(input.accountId);
  if (input.toAddr) assertNotPersonal(input.toAddr);
  const now = nowISO();
  const id = newId();
  getDb()
    .prepare(
      `INSERT INTO mail_drafts (id, task_id, account_id, to_addr, subject, body, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'draft', ?, ?)`,
    )
    .run(id, input.taskId ?? null, input.accountId, input.toAddr ?? "", input.subject ?? "", input.body ?? "", now, now);
  logActivity({
    action: "create",
    entityType: "draft",
    entityId: id,
    summary: "Saved a park mail draft. Send is not connected.",
  });
  return listDrafts().find((draft) => draft.id === id)!;
}

export function fileMailFollowUp(input: {
  accountId: string;
  fromHint: string;
  subject: string;
  notes?: string;
  remindAt?: string;
  draftTo?: string;
  draftSubject?: string;
  draftBody?: string;
}) {
  assertParkMailAccount(input.accountId);
  if (input.fromHint) assertNotPersonal(input.fromHint);
  if (input.draftTo) assertNotPersonal(input.draftTo);
  const created = createTask({
    title: input.subject.trim() || "Park mail follow-up",
    notes: [input.fromHint && `From: ${input.fromHint}`, input.notes].filter(Boolean).join("\n"),
    listId: "follow-ups",
    kind: "hoa",
    source: "mail",
    mailAccountId: input.accountId,
    draftAccountId: input.accountId,
    draftTo: input.draftTo ?? input.fromHint ?? null,
    draftSubject: input.draftSubject ?? `Re: ${input.subject}`,
    draftBody: input.draftBody ?? "",
    priority: "normal",
  });
  if (input.remindAt) {
    addReminder(created.task.id, {
      remindAt: input.remindAt,
      kind: "mail_followup",
      note: "Follow up if this thread is still sitting.",
    });
  }
  if (input.draftBody || input.draftSubject) {
    saveDraft({
      taskId: created.task.id,
      accountId: input.accountId,
      toAddr: input.draftTo ?? input.fromHint,
      subject: input.draftSubject ?? `Re: ${input.subject}`,
      body: input.draftBody,
    });
  }
  return created;
}

export function sendBlocked() {
  return {
    ok: false as const,
    sent: false,
    reason: "Send is not connected. Drafts only until park mail OAuth exists.",
  };
}
