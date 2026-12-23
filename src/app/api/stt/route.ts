import { ACCENTS, MIN_CONFIDENCE } from "@/config/voice";
import { keywordCheck } from "@/lib/ai/distress";
import { DeepgramError, transcribe } from "@/lib/voice/deepgram";
import { mockTranscript } from "@/lib/voice/mock";
import { wordsPerMinute } from "@/lib/voice/speech";

const MAX_BYTES = 12_000_000;

export type SttResponse = {
  text: string;
  /** False when nothing useful was heard, so it must not go to Margaret. */
  clear: boolean;
  audioSeconds: number;
  wordsPerMinute: number | null;
};

/** The audio is only ever held in memory for this one request. */
export async function POST(request: Request) {
  const type = request.headers.get("content-type") ?? "";
  const language = new URL(request.url).searchParams.get("language") ?? "en";
  const tooBig = Number(request.headers.get("content-length") ?? 0) > MAX_BYTES;
  const audio = tooBig ? null : await request.arrayBuffer();
  if (!type.startsWith("audio/") || !ACCENTS.some((a) => a.code === language) || !audio?.byteLength || audio.byteLength > MAX_BYTES)
    return Response.json({ error: "That recording could not be read." }, { status: 400 });

  const started = performance.now();
  try {
    const heard = process.env.MOCK_AI === "true" ? mockTranscript() : await transcribe(audio, type, language);
    const result: SttResponse = {
      text: heard.text,
      // Crying can be hard to make out, so clear distress words always count as heard.
      clear:
        /[a-z]/i.test(heard.text) &&
        (heard.confidence >= MIN_CONFIDENCE || keywordCheck(heard.text).label === "distressed"),
      audioSeconds: heard.seconds,
      wordsPerMinute: wordsPerMinute(heard.words),
    };
    console.info("[voice-usage]", JSON.stringify({ step: "stt", audioSeconds: heard.seconds, ms: Math.round(performance.now() - started) }));
    return Response.json(result);
  } catch (error) {
    console.error("[stt]", (error as Error).message);
    const problem = error instanceof DeepgramError ? error.problem : "failed";
    return Response.json({ problem }, { status: 503 });
  }
}
