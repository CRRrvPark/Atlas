import { connectionStatuses, voiceStatus } from "@/lib/connections";

export const runtime = "nodejs";

export async function GET() {
  return Response.json({ connections: connectionStatuses(), voice: voiceStatus() });
}
