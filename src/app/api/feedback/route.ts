import { feedbackRequest } from "@/lib/ai/schemas";
import { giveFeedback } from "@/lib/ai/session";
import { limitReached, readJson, refuseOtherSites, withinLimit } from "@/lib/server/guard";

export const maxDuration = 30;

export async function POST(request: Request) {
  const refused = refuseOtherSites(request);
  if (refused) return refused;
  const body = feedbackRequest.safeParse(await readJson(request));
  if (!body.success) return Response.json({ error: "Say something to Margaret first." }, { status: 400 });
  if (!(await withinLimit(request, "feedback"))) return limitReached("That's all the free AI feedback for today.");
  try {
    return Response.json(await giveFeedback(body.data.history));
  } catch (error) {
    console.error("[feedback] failed:", (error as Error).name);
    return Response.json({ error: "Feedback isn't ready yet. Please choose End session again." }, { status: 503 });
  }
}
