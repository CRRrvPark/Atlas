import fs from "node:fs";
import path from "node:path";
import { databasePath, getDb } from "./db";
import { nowDate, pad } from "./dates";

export function backupDir() {
  const dir = path.join(path.dirname(databasePath()), "backups");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export async function writeBackup() {
  const d = nowDate();
  const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
  const dest = path.join(backupDir(), `atlas-${stamp}.db`);
  await getDb().backup(dest);
  pruneBackups();
  return dest;
}

function pruneBackups() {
  const files = fs
    .readdirSync(backupDir())
    .filter((name) => name.endsWith(".db"))
    .map((name) => ({ name, full: path.join(backupDir(), name) }))
    .sort((a, b) => fs.statSync(b.full).mtimeMs - fs.statSync(a.full).mtimeMs);
  files.slice(14).forEach((file) => fs.unlinkSync(file.full));
}

export function listBackups() {
  return fs
    .readdirSync(backupDir())
    .filter((name) => name.endsWith(".db"))
    .map((name) => {
      const full = path.join(backupDir(), name);
      return { name, path: full, bytes: fs.statSync(full).size, at: fs.statSync(full).mtime.toISOString() };
    })
    .sort((a, b) => (a.at < b.at ? 1 : -1));
}
