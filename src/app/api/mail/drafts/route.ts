import { listDrafts, saveDraft, sendBlocked } from "@/lib/mail";

export const runtime = "nodejs";

export async function GET() {
  return Response.json({ drafts: listDrafts(), send: sendBlocked() });
}

export async function POST(request: Request) {
  const body = await request.json();
  if (body.action === "send") return Response.json(sendBlocked(), { status: 409 });
  try {
    return Response.json({ draft: saveDraft(body), send: sendBlocked() });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Draft error" }, { status: 400 });
  }
}
