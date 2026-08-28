import { acceptInbound } from "@/lib/bench";

export const runtime = "nodejs";

export async function POST(request: Request) {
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
}
