import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { nextOccurrence, parseNaturalWhen } from "../src/lib/dates";
import { parseCapture } from "../src/lib/parse";

describe("natural language dates", () => {
  const now = new Date(2026, 7, 28, 9, 0, 0); // Fri Aug 28 2026

  it("parses tomorrow", () => {
    const when = parseNaturalWhen("propane tomorrow", now);
    assert.ok(when);
    assert.match(when.at, /^2026-08-29/);
  });

  it("parses friday 9am as today when it is friday morning", () => {
    const when = parseNaturalWhen("callback friday 9am", now);
    assert.ok(when);
    assert.match(when.at, /^2026-08-28T09:00/);
  });

  it("parses in 2 days", () => {
    const when = parseNaturalWhen("follow up in 2 days", now);
    assert.ok(when);
    assert.match(when.at, /^2026-08-30/);
  });
});

describe("capture parser", () => {
  it("pulls site, list, priority, and due date out of a desk phrase", () => {
    const draft = parseCapture("site 14 not ready tomorrow high", new Date(2026, 7, 28));
    assert.equal(draft.site, "14");
    assert.equal(draft.kind, "site_not_ready");
    assert.equal(draft.listSlug, "arrivals");
    assert.equal(draft.priority, "high");
    assert.ok(draft.dueAt);
    assert.match(draft.title, /not ready/i);
  });
});

describe("recurrence", () => {
  it("advances a daily task", () => {
    const next = nextOccurrence("2026-08-28T09:00:00", { freq: "daily", interval: 1 });
    assert.match(next, /^2026-08-29/);
  });
});
