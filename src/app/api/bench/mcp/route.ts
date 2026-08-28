import { mcpHandle } from "@/lib/bench";
import { guarded } from "@/lib/guard";

export const runtime = "nodejs";

export const POST = guarded(async (request) => {
  const body = await request.json().catch(() => ({}));
  return Response.json({
    ...mcpHandle(body),
    note: "MCP-shaped stub only. No live bench, Drew, or specialist connection.",
  });
});

export const GET = guarded(async () => {
  return Response.json({
    name: "atlas-bench-stub",
    liveLink: false,
    methods: ["initialize", "tools/list", "tools/call"],
  });
});
