import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

const root = path.resolve(import.meta.dirname, "..");

function read(rel: string) {
  return fs.readFileSync(path.join(root, rel), "utf8");
}

function walk(dir: string, acc: string[] = []) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walk(full, acc);
    else acc.push(full);
  }
  return acc;
}

describe("installable apps", () => {
  it("iOS Xcode project never ships XAI_API_KEY and uses the documented realtime path", () => {
    assert.ok(fs.existsSync(path.join(root, "ios/AtlasVoice.xcodeproj/project.pbxproj")));
    const sources = walk(path.join(root, "ios")).filter((file) =>
      /\.(swift|plist|pbxproj|md)$/.test(file),
    );
    const blob = sources.map((file) => fs.readFileSync(file, "utf8")).join("\n");
    assert.equal(/XAI_API_KEY\s*=/.test(blob), false);
    assert.match(blob, /wss:\/\/api\.x\.ai\/v1\/realtime/);
    assert.match(blob, /grok-voice-think-fast-2\.0/);
    assert.match(blob, /xai-client-secret\./);
    assert.match(blob, /\/api\/voice\/token/);
    assert.match(blob, /\/api\/voice\/plan/);
    assert.match(blob, /park\.crr\.atlas\.voice/);
    assert.match(blob, /mobile-ios-mac/);
    assert.match(blob, /desk\.crookedriverranchrv\.com/);
    assert.match(blob, /X-Atlas-Device-Token/);
    assert.match(blob, /deviceToken/);
    assert.equal(/crookedriverranch\.com/.test(blob.replaceAll("crookedriverranchrv.com", "")), false);
  });

  it("desktop is a Tauri sidecar around the local desk, not a browser product", () => {
    assert.ok(fs.existsSync(path.join(root, "src-tauri/tauri.conf.json")));
    assert.ok(fs.existsSync(path.join(root, "src-tauri/src/office.rs")));
    assert.ok(fs.existsSync(path.join(root, "scripts/prepare-desktop.mjs")));
    const conf = read("src-tauri/tauri.conf.json");
    assert.match(conf, /park\.crr\.atlas\.desk/);
    assert.match(conf, /1080/);
    assert.match(conf, /1760/);
    assert.doesNotMatch(conf, /appimage/);
    const rust = read("src-tauri/src/office.rs");
    assert.match(rust, /DATABASE_PATH/);
    assert.match(rust, /0\.0\.0\.0/);
    assert.match(read("package.json"), /desktop:build/);
  });

  it("README says how to install both apps and what is still blocked", () => {
    const readme = read("README.md");
    assert.match(readme, /not the product/i);
    assert.match(readme, /desktop:build/);
    assert.match(readme, /AtlasVoice\.xcodeproj/);
    assert.match(readme, /mobile-ios-mac/);
    assert.match(readme, /XAI_API_KEY/);
    assert.match(readme, /OAuth/);
    assert.match(readme, /live bench/i);
    assert.match(readme, /atlas\.env/);
    assert.match(readme, /desk\.crookedriverranchrv\.com/);
    assert.match(readme, /token:mint/);
    assert.match(readme, /one\.dash\.cloudflare\.com/);
    assert.match(readme, /CNAME/);
    assert.match(readme, /not created/i);
    assert.match(readme, /Access/);
    assert.match(readme, /www\.crookedriverranchrv\.com/);
  });

  it("cloudflared config exposes only /api and every API route is guarded", () => {
    const conf = read("cloudflared/config.yml");
    assert.match(conf, /desk\.crookedriverranchrv\.com/);
    assert.match(conf, /\/api\*/);
    assert.match(conf, /http_status:401/);
    assert.match(conf, /127\.0\.0\.1:3000/);
    assert.doesNotMatch(conf, /^\s+hostname: www\./m);
    const apiRoot = path.join(root, "src/app/api");
    const routes = walk(apiRoot).filter((file) => file.endsWith("route.ts"));
    assert.ok(routes.length >= 20);
    for (const file of routes) {
      assert.match(fs.readFileSync(file, "utf8"), /guarded/, file);
    }
  });
});
