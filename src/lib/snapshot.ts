import type { DeskSnapshot } from "./types";
import { listActivity } from "./activity";
import { listEvents } from "./events";
import { listCallbacks, listInbound } from "./bench";
import { connectionStatuses, voiceStatus } from "./connections";
import { getShiftNote } from "./handoff";
import { listDrafts, mailAccounts } from "./mail";
import { PERSONAL_GMAIL_DENY } from "./park";
import { listAllChecklist, listLists, listReminders, listTasks } from "./tasks";
import { nowISO } from "./dates";

export function deskSnapshot(): DeskSnapshot {
  return {
    lists: listLists(),
    tasks: listTasks(),
    checklists: listAllChecklist(),
    reminders: listReminders(),
    events: listEvents(),
    activity: listActivity(30),
    shiftNote: getShiftNote(),
    mail: {
      accounts: mailAccounts(),
      messages: [],
      drafts: listDrafts(),
      personalBlocked: PERSONAL_GMAIL_DENY,
    },
    bench: {
      status: "adapter_ready",
      liveLink: false,
      inboundUrl: "/api/bench/inbound",
      inbound: listInbound(),
      callbacks: listCallbacks(),
    },
    voice: voiceStatus(),
    connections: connectionStatuses(),
    generatedAt: nowISO(),
  };
}
