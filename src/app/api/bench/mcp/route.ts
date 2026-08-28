import { mcpHandle } from "@/lib/bench";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  return Response.json({
    ...mcpHandle(body),
    note: "MCP-shaped stub only. No live bench, Drew, or specialist connection.",
  });
}

export async function GET() {
  return Response.json({
    name: "atlas-bench-stub",
    liveLink: false,
    methods: ["initialize", "tools/list", "tools/call"],
  });
}
