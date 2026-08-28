import { guarded } from "@/lib/guard";
import { fileMailFollowUp, listDrafts, mailAccounts, sendBlocked } from "@/lib/mail";
import { PERSONAL_GMAIL_DENY } from "@/lib/park";

export const runtime = "nodejs";

export const GET = guarded(async () => {
  return Response.json({
    accounts: mailAccounts(),
    messages: [],
    drafts: listDrafts(),
    personalBlocked: PERSONAL_GMAIL_DENY,
    connected: false,
    note: "Park mail inboxes are empty until OAuth exists. This is not a live mailbox.",
  });
});

export const POST = guarded(async (request) => {
  const body = await request.json();
  if (body.action === "send") return Response.json(sendBlocked(), { status: 409 });
  if (body.action === "file") {
    try {
      return Response.json(fileMailFollowUp(body));
    } catch (error) {
      return Response.json({ error: error instanceof Error ? error.message : "Mail error" }, { status: 400 });
    }
  }
  return Response.json({ error: "Unknown action" }, { status: 400 });
});
