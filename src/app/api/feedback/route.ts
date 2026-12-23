import { feedbackRequest } from "@/lib/ai/schemas";
import { giveFeedback } from "@/lib/ai/session";

export async function POST(request: Request) {
  const body = feedbackRequest.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Say something to Margaret first." }, { status: 400 });
  try {
    return Response.json(await giveFeedback(body.data.history));
  } catch (error) {
    console.error("[feedback]", (error as Error).message);
    return Response.json({ error: "Feedback isn't ready. Wait a minute, then try again." }, { status: 503 });
  }
}
