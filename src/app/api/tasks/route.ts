import { guarded } from "@/lib/guard";
import { captureText, createTask, listTasks } from "@/lib/tasks";

export const runtime = "nodejs";

export const GET = guarded(async () => {
  return Response.json({ tasks: listTasks() });
});

export const POST = guarded(async (request) => {
  const body = await request.json();
  if (typeof body.text === "string" && body.text.trim()) {
    return Response.json(captureText(body.text, body.source ?? "capture"));
  }
  if (!body.title) {
    return Response.json({ error: "title or text is required" }, { status: 400 });
  }
  return Response.json(createTask(body));
});
