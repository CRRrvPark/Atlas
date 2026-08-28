import { createEvent, deleteEvent, listEvents } from "@/lib/events";
import { guarded } from "@/lib/guard";

export const runtime = "nodejs";

export const GET = guarded(async () => {
  return Response.json({ events: listEvents() });
});

export const POST = guarded(async (request) => {
  const body = await request.json();
  if (body.deleteId) {
    deleteEvent(body.deleteId);
    return Response.json({ events: listEvents() });
  }
  if (!body.title || !body.startsAt) {
    return Response.json({ error: "title and startsAt required" }, { status: 400 });
  }
  return Response.json({ event: createEvent(body), events: listEvents() });
});
