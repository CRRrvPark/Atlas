import { guarded } from "@/lib/guard";
import { captureText } from "@/lib/tasks";

export const runtime = "nodejs";

export const POST = guarded(async (request) => {
  const body = await request.json();
  if (!body.text?.trim()) return Response.json({ error: "text required" }, { status: 400 });
  return Response.json(captureText(body.text, body.source ?? "capture"));
});
