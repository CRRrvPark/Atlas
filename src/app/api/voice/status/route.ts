import { voiceStatus } from "@/lib/connections";
import { VOICE_MODEL } from "@/lib/park";

export const runtime = "nodejs";

export async function GET() {
  return Response.json({ ...voiceStatus(), model: VOICE_MODEL });
}
