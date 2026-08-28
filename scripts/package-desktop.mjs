import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");

function run(cmd, args) {
  const result = spawnSync(cmd, args, {
    cwd: root,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

run("npx", ["tauri", "build"]);

const bundle = path.join(root, "src-tauri", "target", "release", "bundle");
const found = [];

function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) walk(full);
    else if (/\.(deb|AppImage|rpm|dmg|msi|exe)$/i.test(name) || name.endsWith(".app")) {
      found.push(full);
    }
  }
}

walk(bundle);

console.log("\nAtlas office desktop packages for this OS:");
if (found.length === 0) {
  console.log(`  (look under ${bundle})`);
} else {
  for (const file of found) console.log(`  ${file}`);
}
console.log(
  "\nBuild the installer on the office computer's OS. better-sqlite3 and the window shell are native.",
);
console.log("This is the product: double-click Atlas. Not Chrome. Not localhost in a browser.");
