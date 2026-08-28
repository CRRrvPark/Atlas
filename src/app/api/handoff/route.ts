import { guarded } from "@/lib/guard";
import { handoffBuckets, saveShiftNote } from "@/lib/handoff";

export const runtime = "nodejs";

export const GET = guarded(async () => {
  return Response.json(handoffBuckets());
});

export const POST = guarded(async (request) => {
  const body = await request.json();
  return Response.json({ note: saveShiftNote(String(body.body ?? "")), buckets: handoffBuckets() });
});

export const PUT = POST;
