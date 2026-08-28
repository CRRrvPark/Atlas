import { voiceStatus } from "@/lib/connections";
import { guarded } from "@/lib/guard";
import { VOICE_MODEL } from "@/lib/park";

export const runtime = "nodejs";

export const GET = guarded(async () => {
  return Response.json({ ...voiceStatus(), model: VOICE_MODEL });
});
