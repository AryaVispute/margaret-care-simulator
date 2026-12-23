import { MAX_TURNS } from "@/config/limits";
import { keywordCheck } from "@/lib/ai/distress";
import { chatRequest } from "@/lib/ai/schemas";
import { chatTurn } from "@/lib/ai/session";
import { limitReached, readJson, refuseOtherSites, withinLimit } from "@/lib/server/guard";

export const maxDuration = 25;

export async function POST(request: Request) {
  const refused = refuseOtherSites(request);
  if (refused) return refused;
  const body = chatRequest.safeParse(await readJson(request));
  if (!body.success) return Response.json({ error: "That message could not be read." }, { status: 400 });
  const { history, message } = body.data;

  // Clear distress words come before every limit. chatTurn answers them without any AI.
  if (keywordCheck(message).label !== "distressed") {
    if (history.filter((l) => l.speaker === "student").length >= MAX_TURNS)
      return limitReached(
        `That was ${MAX_TURNS} turns, the most for one practice. Well done for staying with it. Choose End session to see your feedback.`,
      );
    if (!(await withinLimit(request, "chat")))
      return limitReached(
        "That's all the free practice for today. Thank you for talking with Margaret. Choose End session to finish, and come back tomorrow.",
      );
  }
  try {
    return Response.json(await chatTurn(body.data));
  } catch (error) {
    console.error("[chat] failed:", (error as Error).name);
    return Response.json({ error: "Margaret can't answer right now. Wait a minute, then send it again." }, { status: 503 });
  }
}
