export type BoardStatus = "inbox" | "doing" | "waiting" | "done";
export type Priority = "none" | "low" | "normal" | "high" | "urgent";
export type TaskKind =
  | "general"
  | "site_not_ready"
  | "arrival"
  | "departure"
  | "maintenance"
  | "hoa"
  | "office";
export type TaskSource = "capture" | "mail" | "voice" | "bench" | "recurring" | "handoff";
export type RecurrenceFreq = "daily" | "weekly" | "weekdays";

export type Recurrence = {
  freq: RecurrenceFreq;
  interval: number;
};

export type ListRecord = {
  id: string;
  slug: string;
  name: string;
  color: string;
  sortOrder: number;
  system: boolean;
  createdAt: string;
  updatedAt: string;
};

export type TaskRecord = {
  id: string;
  listId: string;
  title: string;
  notes: string;
  status: BoardStatus;
  priority: Priority;
  kind: TaskKind;
  dueAt: string | null;
  reminderAt: string | null;
  snoozeUntil: string | null;
  completedAt: string | null;
  startedAt: string | null;
  waitingOn: string | null;
  parentId: string | null;
  recurrence: Recurrence | null;
  site: string | null;
  stayArrive: string | null;
  stayDepart: string | null;
  stayWhy: string | null;
  source: TaskSource;
  mailAccountId: string | null;
  mailMessageId: string | null;
  draftAccountId: string | null;
  draftTo: string | null;
  draftSubject: string | null;
  draftBody: string | null;
  boardOrder: number;
  listOrder: number;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ChecklistItem = {
  id: string;
  taskId: string;
  title: string;
  done: boolean;
  sortOrder: number;
};

export type ReminderRecord = {
  id: string;
  taskId: string;
  remindAt: string;
  kind: "due" | "follow_up" | "custom" | "mail_followup" | "snooze";
  note: string | null;
  dismissedAt: string | null;
  createdAt: string;
};

export type EventRecord = {
  id: string;
  title: string;
  notes: string;
  startsAt: string;
  endsAt: string | null;
  allDay: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ActivityRecord = {
  id: string;
  at: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  beforeJson: string | null;
  afterJson: string | null;
};

export type MailAccount = {
  id: string;
  label: string;
  provider: "gmail" | "zoho";
  workHint: string;
  connected: boolean;
};

export type MailDraft = {
  id: string;
  taskId: string | null;
  accountId: string;
  toAddr: string;
  subject: string;
  body: string;
  status: "draft";
  createdAt: string;
  updatedAt: string;
};

export type BenchInbound = {
  id: string;
  receivedAt: string;
  payloadJson: string;
  secretOk: boolean;
  status: string;
};

export type BenchCallback = {
  id: string;
  url: string;
  label: string;
  createdAt: string;
};

export type ShiftNote = {
  id: string;
  body: string;
  updatedAt: string;
};

export type CaptureDraft = {
  title: string;
  notes?: string;
  dueAt?: string | null;
  reminderAt?: string | null;
  priority?: Priority;
  listSlug?: string;
  site?: string | null;
  stayWhy?: string | null;
  waitingOn?: string | null;
  kind?: TaskKind;
  status?: BoardStatus;
};

export type TaskWrite = {
  listId?: string;
  title?: string;
  notes?: string;
  status?: BoardStatus;
  priority?: Priority;
  kind?: TaskKind;
  dueAt?: string | null;
  reminderAt?: string | null;
  snoozeUntil?: string | null;
  waitingOn?: string | null;
  recurrence?: Recurrence | null;
  site?: string | null;
  stayArrive?: string | null;
  stayDepart?: string | null;
  stayWhy?: string | null;
  source?: TaskSource;
  mailAccountId?: string | null;
  mailMessageId?: string | null;
  draftAccountId?: string | null;
  draftTo?: string | null;
  draftSubject?: string | null;
  draftBody?: string | null;
  boardOrder?: number;
  listOrder?: number;
  startedAt?: string | null;
};

export type DeskSnapshot = {
  lists: ListRecord[];
  tasks: TaskRecord[];
  checklists: ChecklistItem[];
  reminders: ReminderRecord[];
  events: EventRecord[];
  activity: ActivityRecord[];
  shiftNote: ShiftNote | null;
  mail: {
    accounts: MailAccount[];
    messages: [];
    drafts: MailDraft[];
    personalBlocked: string[];
  };
  bench: {
    status: "adapter_ready";
    liveLink: false;
    inboundUrl: string;
    inbound: BenchInbound[];
    callbacks: BenchCallback[];
  };
  voice: {
    ready: boolean;
    model: string;
    blockedReason: string | null;
  };
  connections: ConnectionStatus[];
  generatedAt: string;
};

export type ConnectionStatus = {
  id: string;
  label: string;
  detail: string;
  state: "live" | "ready" | "blocked" | "later";
};
