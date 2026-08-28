import { acceptInbound } from "@/lib/bench";
import { guarded } from "@/lib/guard";

export const runtime = "nodejs";

export const POST = guarded(
  async (request) => {
    const payload = await request.json().catch(() => ({}));
    const secret = request.headers.get("x-bench-secret") ?? request.headers.get("authorization");
    const result = acceptInbound(payload, secret);
    return Response.json(
      {
        ...result,
        liveLink: false,
        note: "Inbound job logged. Adapter ready. No live bench link.",
      },
      { status: result.status === "accepted" ? 202 : 401 },
    );
  },
  { allowBenchSecret: true },
);
