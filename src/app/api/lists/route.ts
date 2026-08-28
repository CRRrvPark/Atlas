import { createList, listLists } from "@/lib/tasks";

export const runtime = "nodejs";

export async function GET() {
  return Response.json({ lists: listLists() });
}

export async function POST(request: Request) {
  const body = await request.json();
  if (!body.name) return Response.json({ error: "name required" }, { status: 400 });
  return Response.json(createList(body.name, body.color));
}
