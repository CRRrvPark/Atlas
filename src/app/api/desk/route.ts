import { deskSnapshot } from "@/lib/snapshot";

export const runtime = "nodejs";

export async function GET() {
  return Response.json(deskSnapshot());
}
