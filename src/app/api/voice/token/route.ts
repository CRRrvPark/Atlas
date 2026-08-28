import { mintEphemeralToken } from "@/lib/voice";

export const runtime = "nodejs";

export async function POST() {
  const minted = await mintEphemeralToken();
  return Response.json(minted, { status: minted.ok ? 200 : 409 });
}

export async function GET() {
  return POST();
}
