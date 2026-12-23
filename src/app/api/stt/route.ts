import { MAX_AUDIO_BYTES, MAX_MESSAGE_CHARACTERS, MAX_RECORDING_MS } from "@/config/limits";
import { ACCENTS, MIN_CONFIDENCE } from "@/config/voice";
import { keywordCheck } from "@/lib/ai/distress";
import { DeepgramError, transcribe } from "@/lib/voice/deepgram";
import { mockTranscript } from "@/lib/voice/mock";
import { limitReached, refuseOtherSites, withinLimit } from "@/lib/server/guard";
import { mockAi } from "@/lib/server/environment";
import { isRecording, wordsPerMinute } from "@/lib/voice/speech";

export const maxDuration = 20;

export type SttResponse = {
  text: string;
  /** False when nothing useful was heard, so it must not go to Margaret. */
  clear: boolean;
  audioSeconds: number;
  wordsPerMinute: number | null;
};

/** The audio is only ever held in memory for this one request. */
export async function POST(request: Request) {
  const refused = refuseOtherSites(request);
  if (refused) return refused;
  const type = request.headers.get("content-type") ?? "";
  const language = new URL(request.url).searchParams.get("language") ?? "en";
  const tooBig = Number(request.headers.get("content-length") ?? 0) > MAX_AUDIO_BYTES;
  const audio = tooBig ? null : await request.arrayBuffer();
  // The first bytes must really be a recording, whatever the browser calls it.
  const readable = audio && audio.byteLength <= MAX_AUDIO_BYTES && isRecording(type, audio);
  if (!readable || !ACCENTS.some((a) => a.code === language))
    return Response.json({ error: "That recording could not be read." }, { status: 400 });
  if (!(await withinLimit(request, "stt"))) return limitReached("That's all the free voice practice for today.");

  const started = performance.now();
  try {
    const heard = mockAi() ? mockTranscript() : await transcribe(audio, type, language);
    if (heard.seconds * 1000 > MAX_RECORDING_MS + 5_000)
      return Response.json({ error: "That recording was longer than one minute." }, { status: 400 });
    const result: SttResponse = {
      text: heard.text.slice(0, MAX_MESSAGE_CHARACTERS),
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
    console.error("[stt] failed:", error instanceof DeepgramError ? error.message : (error as Error).name);
    const problem = error instanceof DeepgramError ? error.problem : "failed";
    return Response.json({ problem }, { status: 503 });
  }
}
