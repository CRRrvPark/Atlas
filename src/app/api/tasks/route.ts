import { captureText, createTask, listTasks } from "@/lib/tasks";

export const runtime = "nodejs";

export async function GET() {
  return Response.json({ tasks: listTasks() });
}

export async function POST(request: Request) {
  const body = await request.json();
  if (typeof body.text === "string" && body.text.trim()) {
    return Response.json(captureText(body.text, body.source ?? "capture"));
  }
  if (!body.title) {
    return Response.json({ error: "title or text is required" }, { status: 400 });
  }
  return Response.json(createTask(body));
}
