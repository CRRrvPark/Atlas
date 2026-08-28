import { getDb } from "./db";
import { nowISO } from "./dates";
import { newId } from "./ids";
import type { BenchCallback, BenchInbound } from "./types";
import { logActivity } from "./activity";

export function listInbound(): BenchInbound[] {
  return (
    getDb().prepare(`SELECT * FROM bench_inbound ORDER BY received_at DESC LIMIT 50`).all() as Record<string, unknown>[]
  ).map((row) => ({
    id: String(row.id),
    receivedAt: String(row.received_at),
    payloadJson: String(row.payload_json),
    secretOk: Boolean(row.secret_ok),
    status: String(row.status),
  }));
}

export function listCallbacks(): BenchCallback[] {
  return (getDb().prepare(`SELECT * FROM bench_callbacks ORDER BY created_at DESC`).all() as Record<string, unknown>[]).map(
    (row) => ({
      id: String(row.id),
      url: String(row.url),
      label: String(row.label ?? ""),
      createdAt: String(row.created_at),
    }),
  );
}

export function acceptInbound(payload: unknown, secretHeader?: string | null) {
  const expected = process.env.ATLAS_BENCH_WEBHOOK_SECRET;
  const secretOk = expected ? secretHeader === expected : true;
  const status = secretOk ? "accepted" : "rejected";
  const id = newId();
  getDb()
    .prepare(`INSERT INTO bench_inbound (id, received_at, payload_json, secret_ok, status) VALUES (?,?,?,?,?)`)
    .run(id, nowISO(), JSON.stringify(payload ?? {}), secretOk ? 1 : 0, status);
  logActivity({
    action: "bench_inbound",
    entityType: "bench",
    entityId: id,
    summary: secretOk ? "Logged inbound bench job. No live bench link." : "Rejected inbound bench job (secret).",
  });
  return { id, status, liveLink: false as const };
}

export function registerCallback(url: string, label = "") {
  const id = newId();
  getDb()
    .prepare(`INSERT INTO bench_callbacks (id, url, label, created_at) VALUES (?,?,?,?)`)
    .run(id, url.trim(), label.trim(), nowISO());
  return listCallbacks().find((item) => item.id === id)!;
}

export function removeCallback(id: string) {
  getDb().prepare(`DELETE FROM bench_callbacks WHERE id=?`).run(id);
}

export function mcpHandle(body: { jsonrpc?: string; id?: string | number; method?: string; params?: Record<string, unknown> }) {
  const id = body.id ?? 1;
  const method = body.method ?? "";
  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "atlas-bench-stub", version: "0.1.0" },
      },
    };
  }
  if (method === "tools/list") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        tools: [
          {
            name: "park.ping",
            description: "Health check for the Atlas bench adapter. Does not reach a live bench.",
            inputSchema: { type: "object", properties: {} },
          },
          {
            name: "park.status",
            description: "Honest adapter status.",
            inputSchema: { type: "object", properties: {} },
          },
        ],
      },
    };
  }
  if (method === "tools/call") {
    const name = String(body.params?.name ?? "");
    const text =
      name === "park.status"
        ? "Adapter ready. No live bench link. Inbound jobs are logged. Outbound callbacks are registered only."
        : "pong — Atlas bench stub. This is not a live Grok Bot park bench.";
    return {
      jsonrpc: "2.0",
      id,
      result: { content: [{ type: "text", text }] },
    };
  }
  return {
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: `Unknown method ${method}` },
  };
}
