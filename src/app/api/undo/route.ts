import { undoLast } from "@/lib/undo";

export const runtime = "nodejs";

export async function POST() {
  return Response.json(undoLast());
}
