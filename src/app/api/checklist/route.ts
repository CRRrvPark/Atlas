import { guarded } from "@/lib/guard";
import { addChecklistItem, toggleChecklistItem } from "@/lib/tasks";

export const runtime = "nodejs";

export const POST = guarded(async (request) => {
  const body = await request.json();
  if (body.itemId) return Response.json({ items: toggleChecklistItem(body.itemId, Boolean(body.done)) });
  if (!body.taskId || !body.title) return Response.json({ error: "taskId and title required" }, { status: 400 });
  return Response.json({ items: addChecklistItem(body.taskId, body.title) });
});
