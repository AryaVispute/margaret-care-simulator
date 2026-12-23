import "server-only";
import { STT_MODEL } from "@/config/voice";

export type ServiceProblem = "limit" | "timeout" | "failed";
export class DeepgramError extends Error {
  problem: ServiceProblem;
  constructor(problem: ServiceProblem, detail: string) {
    super(detail);
    this.problem = problem;
  }
}

async function call(path: string, params: Record<string, string>, contentType: string, body: BodyInit, timeout: number) {
  const key = process.env.DEEPGRAM_API_KEY?.trim();
  if (!key) throw new DeepgramError("failed", "DEEPGRAM_API_KEY is not set");
  // Opting out means Deepgram keeps the data only while it handles the request.
  const query = new URLSearchParams({ ...params, mip_opt_out: "true" });
  let res: Response;
  try {
    res = await fetch(`https://api.deepgram.com/v1/${path}?${query}`, {
      method: "POST",
      headers: { Authorization: `Token ${key}`, "Content-Type": contentType },
      body,
      signal: AbortSignal.timeout(timeout),
    });
  } catch (error) {
    const timedOut = (error as Error).name === "TimeoutError";
    throw new DeepgramError(timedOut ? "timeout" : "failed", `Deepgram ${path}: ${(error as Error).name}`);
  }
  if (!res.ok) {
    // 402 means the free credit has run out.
    const limit = res.status === 429 || res.status === 402;
    throw new DeepgramError(limit ? "limit" : "failed", `Deepgram ${path} returned ${res.status}`);
  }
  return res;
}

export type Transcript = {
  text: string;
  confidence: number;
  seconds: number;
  words: { start: number; end: number }[];
};

export async function transcribe(audio: ArrayBuffer, contentType: string, language: string): Promise<Transcript> {
  const res = await call("listen", { model: STT_MODEL, language, smart_format: "true" }, contentType, audio, 10_000);
  const data = await res.json();
  const best = data.results?.channels?.[0]?.alternatives?.[0];
  return {
    text: best?.transcript?.trim() ?? "",
    confidence: best?.confidence ?? 0,
    seconds: data.metadata?.duration ?? 0,
    words: best?.words ?? [],
  };
}

export async function synthesise(text: string, voice: string): Promise<ArrayBuffer> {
  const res = await call("speak", { model: voice, encoding: "mp3" }, "application/json", JSON.stringify({ text }), 8_000);
  return res.arrayBuffer();
}

