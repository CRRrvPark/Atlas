import { addDays, nowDate, parseNaturalWhen, toLocalISO } from "./dates";
import { matchTaskQuery, parseCapture } from "./parse";
import {
  addReminder,
  captureText,
  completeTask,
  listTasks,
  reopenTask,
  searchTasks,
  snoozeTask,
  smartFilter,
  updateTask,
} from "./tasks";
import { fileMailFollowUp, saveDraft, sendBlocked } from "./mail";
import { handoffBuckets } from "./handoff";
import { PARK_MAIL_ACCOUNTS } from "./park";

export type PlanResult = {
  spoken: string;
  actions: string[];
  taskIds: string[];
};

function findTask(query: string) {
  const open = listTasks().filter((task) => task.status !== "done");
  return open.find((task) => matchTaskQuery(task.title, query)) ?? searchTasks(query)[0] ?? null;
}

function afterVerb(text: string, verbs: RegExp) {
  return text.replace(verbs, "").trim();
}

export function planFromText(text: string): PlanResult {
  const raw = text.trim();
  if (!raw) return { spoken: "Say or type what you need on the desk.", actions: [], taskIds: [] };
  const lower = raw.toLowerCase();

  if (/^(today|what(?:'| i)?s on|read today|run sheet|what do i have)/i.test(lower)) {
    const today = smartFilter(listTasks(), "today");
    const overdue = smartFilter(listTasks(), "overdue");
    const lines = [
      overdue.length ? `${overdue.length} overdue: ${overdue.map((t) => t.title).join("; ")}` : "Nothing overdue.",
      today.length ? `Today: ${today.map((t) => t.title).join("; ")}` : "Today is clear besides any recurring work already done.",
    ];
    return { spoken: lines.join(" "), actions: ["list_today"], taskIds: [...overdue, ...today].map((t) => t.id) };
  }

  if (/^handoff|what(?:'| i)?s open|waiting on/i.test(lower)) {
    const buckets = handoffBuckets();
    return {
      spoken: `Open ${buckets.open.length}. Started ${buckets.started.length}. Waiting ${buckets.waiting.length}.`,
      actions: ["handoff"],
      taskIds: buckets.waiting.map((t) => t.id),
    };
  }

  if (/^(complete|done|check off|finish|mark)\b/i.test(lower)) {
    const q = afterVerb(raw, /^(complete|done|check off|finish|mark)\s+/i);
    const task = findTask(q);
    if (!task) return { spoken: `I could not find a task matching “${q}”.`, actions: [], taskIds: [] };
    completeTask(task.id);
    return { spoken: `Completed ${task.title}.`, actions: ["complete"], taskIds: [task.id] };
  }

  if (/^reopen\b/i.test(lower)) {
    const q = afterVerb(raw, /^reopen\s+/i);
    const task = findTask(q);
    if (!task) return { spoken: `I could not find “${q}”.`, actions: [], taskIds: [] };
    reopenTask(task.id);
    return { spoken: `Reopened ${task.title}.`, actions: ["reopen"], taskIds: [task.id] };
  }

  if (/^(snooze)\b/i.test(lower)) {
    const rest = afterVerb(raw, /^snooze\s+/i);
    const when = parseNaturalWhen(rest) ?? { at: toLocalISO(addDays(nowDate(), 1)), consumed: [] };
    const q = rest;
    const task = findTask(q);
    if (!task) return { spoken: `Nothing to snooze for “${q}”.`, actions: [], taskIds: [] };
    snoozeTask(task.id, when.at);
    addReminder(task.id, { remindAt: when.at, kind: "snooze" });
    return { spoken: `Snoozed ${task.title} until ${when.at.slice(0, 16)}.`, actions: ["snooze"], taskIds: [task.id] };
  }

  if (/^(reschedule|move|due)\b/i.test(lower)) {
    const rest = afterVerb(raw, /^(reschedule|move|due)\s+/i);
    const when = parseNaturalWhen(rest);
    const task = findTask(rest);
    if (!task || !when) return { spoken: "Name the task and a day to reschedule.", actions: [], taskIds: [] };
    updateTask(task.id, { dueAt: when.at });
    return { spoken: `Moved ${task.title} to ${when.at.slice(0, 10)}.`, actions: ["reschedule"], taskIds: [task.id] };
  }

  if (/^remind\b/i.test(lower)) {
    const when = parseNaturalWhen(raw);
    const task = findTask(afterVerb(raw, /^remind(?:er| me)?(?:\s+to)?\s+/i));
    if (task && when) {
      addReminder(task.id, { remindAt: when.at, kind: "custom" });
      return { spoken: `Reminder set on ${task.title}.`, actions: ["remind"], taskIds: [task.id] };
    }
    const created = captureText(raw, "voice");
    return { spoken: `Captured “${created.task.title}” with a reminder.`, actions: ["create", "remind"], taskIds: [created.task.id] };
  }

  if (/^draft\b/i.test(lower)) {
    if (/\bsend\b/i.test(lower)) {
      const blocked = sendBlocked();
      return { spoken: blocked.reason, actions: ["send_blocked"], taskIds: [] };
    }
    const account = /zoho/i.test(lower) ? PARK_MAIL_ACCOUNTS[1] : PARK_MAIL_ACCOUNTS[0];
    const subject = afterVerb(raw, /^draft(?:\s+(?:park\s+)?(?:gmail|zoho)?(?:\s+mail)?)?(?:\s+to)?\s+/i);
    const draft = saveDraft({
      accountId: account.id,
      subject: subject || "Park desk draft",
      body: "",
    });
    const created = fileMailFollowUp({
      accountId: account.id,
      fromHint: "",
      subject: draft.subject,
      notes: "Draft only. Send is not connected.",
    });
    return {
      spoken: `Draft started on ${account.label}. It is not sent.`,
      actions: ["draft_mail"],
      taskIds: [created.task.id],
    };
  }

  if (/^search\b/i.test(lower)) {
    const q = afterVerb(raw, /^search\s+/i);
    const hits = searchTasks(q).slice(0, 5);
    return {
      spoken: hits.length ? `Found ${hits.map((t) => t.title).join("; ")}.` : `No tasks match “${q}”.`,
      actions: ["search"],
      taskIds: hits.map((t) => t.id),
    };
  }

  if (/^start checklist|start the checklist|start open|start close|start walk/i.test(lower)) {
    const task =
      findTask("open the office") ||
      findTask("close the office") ||
      findTask("morning walk") ||
      smartFilter(listTasks(), "today")[0];
    if (!task) return { spoken: "No checklist to start.", actions: [], taskIds: [] };
    updateTask(task.id, { status: "doing" });
    return { spoken: `Started ${task.title}. Work the checklist on the task.`, actions: ["start_checklist"], taskIds: [task.id] };
  }

  const parsed = parseCapture(raw);
  const created = captureText(raw, "voice");
  const extra = parsed.dueAt ? ` Due ${parsed.dueAt.slice(0, 10)}.` : "";
  return { spoken: `Added “${created.task.title}”.${extra}`, actions: ["create"], taskIds: [created.task.id] };
}

export const VOICE_TOOLS = [
  {
    type: "function",
    name: "create_task",
    description: "Capture a park desk task from natural language.",
    parameters: {
      type: "object",
      properties: { text: { type: "string" } },
      required: ["text"],
    },
  },
  {
    type: "function",
    name: "complete_task",
    description: "Complete a task by title fragment.",
    parameters: { type: "object", properties: { query: { type: "string" } }, required: ["query"] },
  },
  {
    type: "function",
    name: "reschedule_task",
    description: "Move a task due date.",
    parameters: {
      type: "object",
      properties: { query: { type: "string" }, when: { type: "string" } },
      required: ["query", "when"],
    },
  },
  {
    type: "function",
    name: "read_today",
    description: "Read Today and overdue for the desk.",
    parameters: { type: "object", properties: {} },
  },
  {
    type: "function",
    name: "start_checklist",
    description: "Start a recurring office checklist (open, close, walk).",
    parameters: { type: "object", properties: { query: { type: "string" } } },
  },
  {
    type: "function",
    name: "draft_park_mail",
    description: "Create a draft on a park work account. Never send. Never use personal Gmail.",
    parameters: {
      type: "object",
      properties: {
        account: { type: "string", enum: ["park-gmail", "park-zoho"] },
        subject: { type: "string" },
        body: { type: "string" },
        to: { type: "string" },
      },
      required: ["subject"],
    },
  },
  {
    type: "function",
    name: "set_reminder",
    description: "Set a first-class reminder on a task.",
    parameters: {
      type: "object",
      properties: { query: { type: "string" }, when: { type: "string" } },
      required: ["query", "when"],
    },
  },
];

export function runVoiceTool(name: string, args: Record<string, unknown>): PlanResult {
  if (name === "create_task") return planFromText(String(args.text ?? ""));
  if (name === "complete_task") return planFromText(`complete ${args.query ?? ""}`);
  if (name === "reschedule_task") return planFromText(`reschedule ${args.query ?? ""} ${args.when ?? ""}`);
  if (name === "read_today") return planFromText("today");
  if (name === "start_checklist") return planFromText(`start checklist ${args.query ?? ""}`);
  if (name === "set_reminder") return planFromText(`remind ${args.query ?? ""} ${args.when ?? ""}`);
  if (name === "draft_park_mail") {
    return planFromText(`draft ${args.account === "park-zoho" ? "zoho" : "gmail"} ${args.subject ?? ""}`);
  }
  return { spoken: `Unknown tool ${name}.`, actions: [], taskIds: [] };
}
