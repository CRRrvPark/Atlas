import { guarded } from "@/lib/guard";
import { planFromText, runVoiceTool } from "@/lib/planner";

export const runtime = "nodejs";

export const POST = guarded(async (request) => {
  const body = await request.json();
  if (body.tool) {
    return Response.json(runVoiceTool(String(body.tool), body.arguments ?? {}));
  }
  return Response.json(planFromText(String(body.text ?? "")));
});
