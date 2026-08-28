import { guarded } from "@/lib/guard";
import { listLists, searchTasks } from "@/lib/tasks";

export const runtime = "nodejs";

export const GET = guarded(async (request) => {
  const q = new URL(request.url).searchParams.get("q") ?? "";
  const lists = listLists().filter((list) => list.name.toLowerCase().includes(q.toLowerCase()));
  return Response.json({ tasks: searchTasks(q), lists, q });
});
