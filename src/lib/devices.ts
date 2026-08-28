import { createHash, randomBytes } from "node:crypto";
import { getDb } from "./db";
import { nowISO } from "./dates";
import { newId } from "./ids";
import {
  PARK_DEVICE_IDENTITIES,
  containsPersonalGmail,
  type ParkDeviceIdentity,
} from "./park";

export function hashDeviceToken(token: string) {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

function assertIdentity(raw: string): ParkDeviceIdentity {
  if (containsPersonalGmail(raw)) {
    throw new Error("Personal Gmail is not allowed in Atlas.");
  }
  const identity = raw.trim().toLowerCase();
  if (!(PARK_DEVICE_IDENTITIES as readonly string[]).includes(identity)) {
    throw new Error(
      "Device identity must be iphone, desk, park-gmail, or park-zoho. Mailbox addresses are not stored — they are not in this repo.",
    );
  }
  return identity as ParkDeviceIdentity;
}

export function mintDeviceToken(input: { label: string; identity?: string }) {
  if (containsPersonalGmail(input.label) || containsPersonalGmail(input.identity ?? "")) {
    throw new Error("Personal Gmail is not allowed in Atlas.");
  }
  const label = input.label.trim();
  if (!label) throw new Error("A device label is required (for example: Matt iPhone).");
  const identity = assertIdentity(input.identity || "iphone");
  const token = `atlas.${randomBytes(24).toString("base64url")}`;
  const id = newId();
  const now = nowISO();
  getDb()
    .prepare(
      `INSERT INTO device_tokens (id, label, identity, token_hash, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(id, label, identity, hashDeviceToken(token), now);
  return { id, token, label, identity, createdAt: now };
}

export function verifyDeviceToken(token: string | null | undefined) {
  if (!token) return null;
  const trimmed = token.trim();
  if (!trimmed || containsPersonalGmail(trimmed)) return null;
  const row = getDb()
    .prepare(
      `SELECT id, label, identity FROM device_tokens
       WHERE token_hash = ? AND revoked_at IS NULL`,
    )
    .get(hashDeviceToken(trimmed)) as { id: string; label: string; identity: string } | undefined;
  if (!row) return null;
  getDb().prepare(`UPDATE device_tokens SET last_used_at = ? WHERE id = ?`).run(nowISO(), row.id);
  return row;
}

export function listDeviceTokens() {
  return (
    getDb()
      .prepare(
        `SELECT id, label, identity, created_at AS createdAt, last_used_at AS lastUsedAt, revoked_at AS revokedAt
         FROM device_tokens ORDER BY created_at DESC`,
      )
      .all() as Array<{
      id: string;
      label: string;
      identity: string;
      createdAt: string;
      lastUsedAt: string | null;
      revokedAt: string | null;
    }>
  ).map((row) => ({
    ...row,
    active: !row.revokedAt,
  }));
}

export function countActiveDeviceTokens() {
  const row = getDb()
    .prepare(`SELECT COUNT(*) AS n FROM device_tokens WHERE revoked_at IS NULL`)
    .get() as { n: number };
  return Number(row.n);
}

export function revokeDeviceToken(id: string) {
  getDb().prepare(`UPDATE device_tokens SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL`).run(nowISO(), id);
}
