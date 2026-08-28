import { addReminder, dismissReminder, listReminders } from "@/lib/tasks";

export const runtime = "nodejs";

export async function GET() {
  return Response.json({ reminders: listReminders() });
}

export async function POST(request: Request) {
  const body = await request.json();
  if (body.dismissId) {
    dismissReminder(body.dismissId);
    return Response.json({ reminders: listReminders() });
  }
  if (!body.taskId || !body.remindAt) {
    return Response.json({ error: "taskId and remindAt required" }, { status: 400 });
  }
  return Response.json({ reminders: addReminder(body.taskId, body) });
}
