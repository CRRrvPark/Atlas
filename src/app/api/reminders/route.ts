import { guarded } from "@/lib/guard";
import { addReminder, dismissReminder, listReminders } from "@/lib/tasks";

export const runtime = "nodejs";

export const GET = guarded(async () => {
  return Response.json({ reminders: listReminders() });
});

export const POST = guarded(async (request) => {
  const body = await request.json();
  if (body.dismissId) {
    dismissReminder(body.dismissId);
    return Response.json({ reminders: listReminders() });
  }
  if (!body.taskId || !body.remindAt) {
    return Response.json({ error: "taskId and remindAt required" }, { status: 400 });
  }
  return Response.json({ reminders: addReminder(body.taskId, body) });
});
