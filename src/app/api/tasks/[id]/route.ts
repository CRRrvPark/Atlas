import { guarded } from "@/lib/guard";
import { completeTask, getTask, moveTask, reopenTask, softDeleteTask, updateTask } from "@/lib/tasks";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export const GET = guarded(async (_request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const task = getTask(id);
  if (!task) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({ task });
});

export const PATCH = guarded(async (request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const body = await request.json();
  if (body.action === "complete") return Response.json(completeTask(id));
  if (body.action === "reopen") return Response.json(reopenTask(id));
  if (body.action === "move") return Response.json(moveTask(id, body.status, body.boardOrder));
  return Response.json(updateTask(id, body));
});

export const DELETE = guarded(async (_request, ctx: Ctx) => {
  const { id } = await ctx.params;
  return Response.json(softDeleteTask(id));
});
