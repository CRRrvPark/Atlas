import { guarded } from "@/lib/guard";
import { undoLast } from "@/lib/undo";

export const runtime = "nodejs";

export const POST = guarded(async () => {
  return Response.json(undoLast());
});
