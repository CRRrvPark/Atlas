import { guarded } from "@/lib/guard";
import { deskSnapshot } from "@/lib/snapshot";

export const runtime = "nodejs";

export const GET = guarded(async () => {
  return Response.json(deskSnapshot());
});
