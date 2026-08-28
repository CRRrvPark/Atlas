import { listActivity } from "@/lib/activity";

export const runtime = "nodejs";

export async function GET() {
  return Response.json({ activity: listActivity(80) });
}
