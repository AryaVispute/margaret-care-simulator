import { z } from "zod";
import { MARGARET_VOICES, VOICE } from "@/config/voice";
import { DeepgramError, synthesise } from "@/lib/voice/deepgram";
import { mockSpeech } from "@/lib/voice/mock";
import { spokenOnly } from "@/lib/voice/speech";

const ttsRequest = z.object({
  text: z.string().max(600).transform(spokenOnly).pipe(z.string().min(1)),
  voice: z.enum([VOICE.margaret, VOICE.trainer, ...MARGARET_VOICES.map((v) => v.id)]),
});

export async function POST(request: Request) {
  const body = ttsRequest.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "There is nothing to say." }, { status: 400 });
  const { text, voice } = body.data;
  const started = performance.now();
  try {
    const mock = process.env.MOCK_AI === "true";
    const audio = mock ? mockSpeech(text) : await synthesise(text, voice);
    console.info("[voice-usage]", JSON.stringify({ step: "tts", characters: text.length, ms: Math.round(performance.now() - started) }));
    return new Response(audio, {
      headers: {
        "Content-Type": mock ? "audio/wav" : "audio/mpeg",
        "Cache-Control": "no-store",
        "X-Characters": String(text.length),
      },
    });
  } catch (error) {
    console.error("[tts]", (error as Error).message);
    const problem = error instanceof DeepgramError ? error.problem : "failed";
    return Response.json({ problem }, { status: 503 });
  }
}
