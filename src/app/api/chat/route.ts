import { chatRequest } from "@/lib/ai/schemas";
import { chatTurn } from "@/lib/ai/session";

export async function POST(request: Request) {
  const body = chatRequest.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "That message could not be read." }, { status: 400 });
  try {
    return Response.json(await chatTurn(body.data));
  } catch (error) {
    console.error("[chat]", (error as Error).message);
    return Response.json({ error: "Margaret can't answer right now. Wait a minute, then send it again." }, { status: 503 });
  }
}
