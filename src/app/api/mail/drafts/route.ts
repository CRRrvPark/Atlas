import { guarded } from "@/lib/guard";
import { listDrafts, saveDraft, sendBlocked } from "@/lib/mail";

export const runtime = "nodejs";

export const GET = guarded(async () => {
  return Response.json({ drafts: listDrafts(), send: sendBlocked() });
});

export const POST = guarded(async (request) => {
  const body = await request.json();
  if (body.action === "send") return Response.json(sendBlocked(), { status: 409 });
  try {
    return Response.json({ draft: saveDraft(body), send: sendBlocked() });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Draft error" }, { status: 400 });
  }
});
