import { connectionStatuses, voiceStatus } from "@/lib/connections";
import { guarded } from "@/lib/guard";

export const runtime = "nodejs";

export const GET = guarded(async () => {
  return Response.json({ connections: connectionStatuses(), voice: voiceStatus() });
});
