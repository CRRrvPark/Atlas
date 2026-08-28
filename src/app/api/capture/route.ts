import { captureText } from "@/lib/tasks";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = await request.json();
  if (!body.text?.trim()) return Response.json({ error: "text required" }, { status: 400 });
  return Response.json(captureText(body.text, body.source ?? "capture"));
}
