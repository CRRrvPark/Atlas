import { guarded } from "@/lib/guard";
import { mintEphemeralToken } from "@/lib/voice";

export const runtime = "nodejs";

export const POST = guarded(async () => {
  const minted = await mintEphemeralToken();
  return Response.json(minted, { status: minted.ok ? 200 : 409 });
});

export const GET = POST;
