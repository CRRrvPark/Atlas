import { listDeviceTokens, revokeDeviceToken } from "@/lib/devices";
import { guarded } from "@/lib/guard";

export const runtime = "nodejs";

export const GET = guarded(
  async () => {
    return Response.json({
      devices: listDeviceTokens(),
      mint: "On the office machine: npm run token:mint -- --label \"Matt iPhone\" --identity iphone",
    });
  },
  { localOnly: true },
);

export const DELETE = guarded(
  async (request) => {
    const body = (await request.json().catch(() => ({}))) as { id?: string };
    if (!body.id) return Response.json({ error: "id required" }, { status: 400 });
    revokeDeviceToken(body.id);
    return Response.json({ ok: true, devices: listDeviceTokens() });
  },
  { localOnly: true },
);
