import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { resetDbForTests } from "../src/lib/db";
import { mintDeviceToken, verifyDeviceToken, listDeviceTokens } from "../src/lib/devices";
import { assertApiAccess } from "../src/lib/guard";
import { middleware } from "../src/middleware";
import { containsPersonalGmail, PUBLIC_DESK_HOST, PUBLIC_DESK_URL } from "../src/lib/park";
import { assertNotPersonal } from "../src/lib/mail";
import { NextRequest } from "next/server";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "atlas-door-"));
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

function publicReq(pathName: string, headers: Record<string, string> = {}) {
  return new Request(`http://${PUBLIC_DESK_HOST}${pathName}`, {
    headers: { host: PUBLIC_DESK_HOST, ...headers },
  });
}

function localReq(pathName: string, headers: Record<string, string> = {}) {
  return new Request(`http://127.0.0.1:3000${pathName}`, {
    headers: { host: "127.0.0.1:3000", ...headers },
  });
}

describe("public door and device tokens", () => {
  it("uses the approved hostname and refuses personal Gmail", () => {
    assert.equal(PUBLIC_DESK_HOST, "desk.crookedriverranchrv.com");
    assert.equal(PUBLIC_DESK_URL, "https://desk.crookedriverranchrv.com");
    assert.equal(containsPersonalGmail("mathew.birchard25@gmail.com"), true);
    assert.throws(() => assertNotPersonal("mathew.birchard25@gmail.com"));
    assert.equal(containsPersonalGmail("park-gmail"), false);
  });

  it("mints a device token, stores only the hash, and refuses personal Gmail identities", () => {
    const minted = mintDeviceToken({ label: "Matt iPhone", identity: "iphone" });
    assert.match(minted.token, /^atlas\./);
    const listed = listDeviceTokens();
    assert.equal(listed.some((row) => row.label === "Matt iPhone"), true);
    assert.equal(JSON.stringify(listed).includes(minted.token), false);
    assert.ok(verifyDeviceToken(minted.token));
    assert.equal(verifyDeviceToken("atlas.nope"), null);
    assert.throws(() => mintDeviceToken({ label: "personal", identity: "mathew.birchard25@gmail.com" }));
    assert.throws(() => mintDeviceToken({ label: "x", identity: "guest@example.com" }));
  });

  it("requires a device token on the public host and not on the local sidecar", () => {
    const minted = mintDeviceToken({ label: "second desk", identity: "desk" });
    assert.equal(assertApiAccess(localReq("/api/desk")), null);
    const denied = assertApiAccess(publicReq("/api/desk"));
    assert.ok(denied);
    assert.equal(denied.status, 401);
    const ok = assertApiAccess(
      publicReq("/api/desk", { "x-atlas-device-token": minted.token }),
    );
    assert.equal(ok, null);
    const personal = assertApiAccess(
      publicReq("/api/desk", { "cf-access-authenticated-user-email": "mathew.birchard25@gmail.com" }),
    );
    assert.ok(personal);
    assert.equal(personal.status, 403);
  });

  it("returns empty 401 noindex HTML for non-API paths on the public host", () => {
    const blocked = middleware(new NextRequest(`https://${PUBLIC_DESK_HOST}/`));
    assert.equal(blocked.status, 401);
    assert.equal(blocked.headers.get("x-robots-tag"), "noindex, nofollow, noarchive");
    const api = middleware(new NextRequest(`https://${PUBLIC_DESK_HOST}/api/voice/status`));
    assert.equal(api.headers.get("x-middleware-next") === "1" || api.status === 200, true);
    const local = middleware(new NextRequest("http://127.0.0.1:3000/"));
    assert.equal(local.headers.get("x-middleware-next") === "1" || local.status === 200, true);
  });
});
