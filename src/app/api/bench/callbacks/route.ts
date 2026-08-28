import { listCallbacks, registerCallback, removeCallback } from "@/lib/bench";

export const runtime = "nodejs";

export async function GET() {
  return Response.json({ callbacks: listCallbacks(), liveLink: false });
}

export async function POST(request: Request) {
  const body = await request.json();
  if (body.deleteId) {
    removeCallback(body.deleteId);
    return Response.json({ callbacks: listCallbacks() });
  }
  if (!body.url) return Response.json({ error: "url required" }, { status: 400 });
  return Response.json({ callback: registerCallback(body.url, body.label), callbacks: listCallbacks() });
}
