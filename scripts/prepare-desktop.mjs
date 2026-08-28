import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const dest = path.join(root, "src-tauri", "resources", "office");

function findServerJs(dir) {
  const direct = path.join(dir, "server.js");
  if (fs.existsSync(direct)) return dir;
  if (!fs.existsSync(dir)) return null;
  for (const name of fs.readdirSync(dir)) {
    const nested = path.join(dir, name, "server.js");
    if (fs.existsSync(nested)) return path.join(dir, name);
  }
  return null;
}

const standaloneRoot = path.join(root, ".next", "standalone");
if (!findServerJs(standaloneRoot)) {
  console.log("Building Next standalone sidecar…");
  execSync("npx next build", { cwd: root, stdio: "inherit" });
}

const source = findServerJs(standaloneRoot);
if (!source) {
  console.error("next build did not produce .next/standalone/server.js");
  process.exit(1);
}

fs.rmSync(dest, { recursive: true, force: true });
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.cpSync(source, dest, { recursive: true });

const staticSrc = path.join(root, ".next", "static");
const staticDest = path.join(dest, ".next", "static");
if (fs.existsSync(staticSrc)) {
  fs.mkdirSync(path.dirname(staticDest), { recursive: true });
  fs.cpSync(staticSrc, staticDest, { recursive: true });
}

const publicSrc = path.join(root, "public");
if (fs.existsSync(publicSrc)) {
  fs.cpSync(publicSrc, path.join(dest, "public"), { recursive: true });
}

const sqliteSrc = path.join(root, "node_modules", "better-sqlite3");
const sqliteDest = path.join(dest, "node_modules", "better-sqlite3");
if (fs.existsSync(sqliteSrc)) {
  fs.cpSync(sqliteSrc, sqliteDest, { recursive: true });
}

const bindingsSrc = path.join(root, "node_modules", "better-sqlite3", "build", "Release");
if (!fs.existsSync(path.join(sqliteDest, "build", "Release")) && fs.existsSync(bindingsSrc)) {
  fs.cpSync(bindingsSrc, path.join(sqliteDest, "build", "Release"), { recursive: true });
}

console.log(`Office sidecar staged at ${dest}`);
