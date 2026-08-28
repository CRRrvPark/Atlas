import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { resetDbForTests } from "../src/lib/db";
import {
  captureText,
  completeTask,
  listReminders,
  listTasks,
  searchTasks,
  smartFilter,
  softDeleteTask,
} from "../src/lib/tasks";
import { undoLast } from "../src/lib/undo";
import { fileMailFollowUp } from "../src/lib/mail";
import { acceptInbound, mcpHandle } from "../src/lib/bench";
import { connectionStatuses, voiceStatus } from "../src/lib/connections";
import { planFromText } from "../src/lib/planner";
import { PERSONAL_GMAIL_DENY } from "../src/lib/park";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "atlas-"));
const file = path.join(dir, "atlas.db");

before(() => {
  resetDbForTests(file);
});

after(() => {
  try {
    fs.rmSync(dir, { recursive: true, force: true });
  } catch {
    /* ignore */
  }
});

describe("desk tasks", () => {
  it("seeds park lists and recurring office work without guest inventing", () => {
    const tasks = listTasks();
    assert.ok(tasks.some((task) => task.title === "Open the office"));
    assert.equal(tasks.every((task) => !/occupancy|revenue|guest count/i.test(task.title)), true);
  });

  it("captures, completes, and undoes", () => {
    const created = captureText("HOA callback waiting on board");
    assert.equal(created.task.waitingOn, "board");
    assert.equal(created.task.status, "waiting");
    completeTask(created.task.id);
    assert.equal(listTasks().find((task) => task.id === created.task.id)?.status, "done");
    undoLast();
    assert.equal(listTasks().find((task) => task.id === created.task.id)?.status, "waiting");
  });

  it("soft-deletes and restores via undo", () => {
    const created = captureText("Order receipt tape");
    softDeleteTask(created.task.id);
    assert.equal(listTasks().some((task) => task.id === created.task.id), false);
    undoLast();
    assert.ok(listTasks().some((task) => task.id === created.task.id));
  });

  it("advances recurring completion instead of inventing a new guest task", () => {
    const open = listTasks().find((task) => task.title === "Open the office");
    assert.ok(open);
    const beforeDue = open.dueAt;
    completeTask(open.id);
    const after = listTasks().find((task) => task.id === open.id);
    assert.ok(after);
    assert.equal(after.status, "inbox");
    assert.notEqual(after.dueAt, beforeDue);
  });

  it("builds smart lists from due dates", () => {
    const created = captureText("Restock coffee today");
    const today = smartFilter(listTasks(), "today");
    assert.ok(today.some((task) => task.id === created.task.id));
  });

  it("searches notes and site metadata", () => {
    captureText("site 22 checkout why: family weekend");
    assert.ok(searchTasks("family weekend").length >= 1);
    assert.ok(searchTasks("22").length >= 1);
  });
});

describe("mail", () => {
  it("never lists personal Gmail and refuses it as a recipient", () => {
    assert.ok(PERSONAL_GMAIL_DENY.includes("mathew.birchard25@gmail.com"));
    assert.throws(() =>
      fileMailFollowUp({
        accountId: "park-gmail",
        fromHint: "mathew.birchard25@gmail.com",
        subject: "nope",
      }),
    );
  });

  it("files a follow-up as a task with a reminder and a draft", () => {
    const created = fileMailFollowUp({
      accountId: "park-zoho",
      fromHint: "hoa@example.com",
      subject: "Covenant question",
      remindAt: "2026-08-30T09:00:00",
      draftBody: "Draft only",
    });
    assert.equal(created.task.source, "mail");
    assert.equal(created.task.listId, "follow-ups");
    assert.ok(listReminders(created.task.id).some((item) => item.kind === "mail_followup"));
  });
});

describe("bench and connections", () => {
  it("logs inbound jobs and does not claim a live link", () => {
    const result = acceptInbound({ ping: true });
    assert.equal(result.liveLink, false);
    assert.equal(result.status, "accepted");
  });

  it("answers the MCP stub honestly", () => {
    const listed = mcpHandle({ jsonrpc: "2.0", id: 1, method: "tools/list" });
    assert.ok("result" in listed);
  });

  it("keeps voice blocked without a key", () => {
    delete process.env.XAI_API_KEY;
    const voice = voiceStatus();
    assert.equal(voice.ready, false);
    const connections = connectionStatuses();
    assert.ok(connections.every((item) => item.id !== "personal-gmail"));
    assert.equal(connections.find((item) => item.id === "park-gmail")?.state, "blocked");
    assert.equal(connections.find((item) => item.id === "bench")?.state, "ready");
  });
});

describe("planner", () => {
  it("reads today and can complete by name", () => {
    const created = captureText("Walk laundry rooms");
    const done = planFromText(`complete ${created.task.title}`);
    assert.ok(done.actions.includes("complete"));
    const today = planFromText("today");
    assert.ok(today.spoken.length > 0);
  });
});
