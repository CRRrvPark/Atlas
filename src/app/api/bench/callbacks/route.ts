import { listCallbacks, registerCallback, removeCallback } from "@/lib/bench";
import { guarded } from "@/lib/guard";

export const runtime = "nodejs";

export const GET = guarded(async () => {
  return Response.json({ callbacks: listCallbacks(), liveLink: false });
});

export const POST = guarded(async (request) => {
  const body = await request.json();
  if (body.deleteId) {
    removeCallback(body.deleteId);
    return Response.json({ callbacks: listCallbacks() });
  }
  if (!body.url) return Response.json({ error: "url required" }, { status: 400 });
  return Response.json({ callback: registerCallback(body.url, body.label), callbacks: listCallbacks() });
});
