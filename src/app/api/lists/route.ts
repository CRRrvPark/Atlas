import { guarded } from "@/lib/guard";
import { createList, listLists } from "@/lib/tasks";

export const runtime = "nodejs";

export const GET = guarded(async () => {
  return Response.json({ lists: listLists() });
});

export const POST = guarded(async (request) => {
  const body = await request.json();
  if (!body.name) return Response.json({ error: "name required" }, { status: 400 });
  return Response.json(createList(body.name, body.color));
});
