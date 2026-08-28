import { listActivity } from "@/lib/activity";
import { guarded } from "@/lib/guard";

export const runtime = "nodejs";

export const GET = guarded(async () => {
  return Response.json({ activity: listActivity(80) });
});
