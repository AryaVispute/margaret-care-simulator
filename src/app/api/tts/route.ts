import { z } from "zod";
import { MARGARET_VOICES, VOICE } from "@/config/voice";
import { DeepgramError, synthesise } from "@/lib/voice/deepgram";
import { devPages, mockAi } from "@/lib/server/environment";
import { limitReached, readJson, refuseOtherSites, withinLimit } from "@/lib/server/guard";
import { mockSpeech } from "@/lib/voice/mock";
import { spokenOnly } from "@/lib/voice/speech";

export const maxDuration = 15;

const ttsRequest = z.object({
  text: z.string().max(600).transform(spokenOnly).pipe(z.string().min(1)),
  voice: z.enum([VOICE.margaret, VOICE.trainer, ...MARGARET_VOICES.map((v) => v.id)]),
});

export async function POST(request: Request) {
  const refused = refuseOtherSites(request);
  if (refused) return refused;
  const body = ttsRequest.safeParse(await readJson(request));
  // The other voices are only for the voice chooser, which the real site does not have.
  const known = body.success && (devPages() || Object.values<string>(VOICE).includes(body.data.voice));
  if (!body.success || !known) return Response.json({ error: "There is nothing to say." }, { status: 400 });
  const { text, voice } = body.data;
  if (!(await withinLimit(request, "tts"))) return limitReached("That's all the free speech for today.");
  const started = performance.now();
  try {
    const mock = mockAi();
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
    console.error("[tts] failed:", error instanceof DeepgramError ? error.message : (error as Error).name);
    const problem = error instanceof DeepgramError ? error.problem : "failed";
    return Response.json({ problem }, { status: 503 });
  }
}
