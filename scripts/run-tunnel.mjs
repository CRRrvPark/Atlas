import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");

function loadEnvFile(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const eq = trimmed.indexOf("=");
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim().replace(/^['"]|['"]$/g, "");
    if (key && process.env[key] === undefined) process.env[key] = value;
  }
}

const home = os.homedir();
for (const file of [
  path.join(home, "Library/Application Support/park.crr.atlas.desk/atlas.env"),
  path.join(home, ".local/share/park.crr.atlas.desk/atlas.env"),
  path.join(process.env.APPDATA || "", "park.crr.atlas.desk/atlas.env"),
  path.join(root, ".env.local"),
  path.join(root, "atlas.env"),
]) {
  if (file) loadEnvFile(file);
}

const token = process.env.CLOUDFLARE_TUNNEL_TOKEN;
const config = path.join(root, "cloudflared/config.yml");
const binary = process.env.CLOUDFLARED || "cloudflared";

if (spawnSync(binary, ["--version"], { encoding: "utf8" }).error) {
  console.error("cloudflared is not on PATH. Install it on the office computer, then retry.");
  process.exit(1);
}

if (token) {
  console.log("Starting cloudflared with CLOUDFLARE_TUNNEL_TOKEN from the office env. Public path must be /api only.");
  const child = spawn(binary, ["tunnel", "run", "--token", token], { stdio: "inherit" });
  child.on("exit", (code) => process.exit(code ?? 1));
} else if (fs.existsSync(config) && !fs.readFileSync(config, "utf8").includes("TUNNEL_UUID")) {
  console.log("Starting cloudflared with in-repo config.yml");
  const child = spawn(binary, ["tunnel", "--config", config, "run"], { stdio: "inherit" });
  child.on("exit", (code) => process.exit(code ?? 1));
} else {
  console.error(
    "No CLOUDFLARE_TUNNEL_TOKEN and cloudflared/config.yml still has TUNNEL_UUID placeholder.\n" +
      "Matt must create the tunnel in Cloudflare Zero Trust first. See cloudflared/README.md.\n" +
      "The desk CNAME is not created yet. This script will not invent DNS.",
  );
  process.exit(1);
}
