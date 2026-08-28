import { handoffBuckets, saveShiftNote } from "@/lib/handoff";

export const runtime = "nodejs";

export async function GET() {
  return Response.json(handoffBuckets());
}

export async function POST(request: Request) {
  const body = await request.json();
  return Response.json({ note: saveShiftNote(String(body.body ?? "")), buckets: handoffBuckets() });
}

export async function PUT(request: Request) {
  return POST(request);
}
