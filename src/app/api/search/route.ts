import { searchTasks } from "@/lib/tasks";
import { listLists } from "@/lib/tasks";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q") ?? "";
  const lists = listLists().filter((list) => list.name.toLowerCase().includes(q.toLowerCase()));
  return Response.json({ tasks: searchTasks(q), lists, q });
}
