import fs from "node:fs";
import path from "node:path";
import { listBackups, writeBackup } from "@/lib/backup";
import { guarded } from "@/lib/guard";

export const runtime = "nodejs";

export const GET = guarded(async () => {
  return Response.json({ backups: listBackups() });
});

export const POST = guarded(async (request) => {
  const dest = await writeBackup();
  const url = new URL(request.url);
  if (url.searchParams.get("download") === "1") {
    const buf = fs.readFileSync(dest);
    return new Response(buf, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${path.basename(dest)}"`,
      },
    });
  }
  return Response.json({ backup: path.basename(dest), backups: listBackups() });
});
