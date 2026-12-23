import { STT_PER_MINUTE, TOKEN_PRICES, TTS_PER_1000_CHARACTERS } from "../../config/prices.ts";
import type { Usage } from "../ai/generate.ts";

/** What one turn used. Holds no words and no audio. */
export type TurnRecord = {
  audioSeconds: number;
  wordsPerMinute: number | null;
  ttsCharacters: number;
  voice: "deepgram" | "browser" | "text only";
  usage: Usage[];
  /** Milliseconds for each step. Total runs from letting go of the button to hearing a reply. */
  ms: { stt: number; distress: number; margaret: number; tts: number; total: number };
};

export function costInDollars(turn: Pick<TurnRecord, "audioSeconds" | "ttsCharacters" | "usage">): number {
  const tokens = turn.usage.reduce((sum, u) => {
    const price = TOKEN_PRICES[u.model];
    return price ? sum + (u.inputTokens * price.input + u.outputTokens * price.output) / 1e6 : sum;
  }, 0);
  return (
    tokens +
    (turn.audioSeconds / 60) * STT_PER_MINUTE.price +
    (turn.ttsCharacters / 1000) * TTS_PER_1000_CHARACTERS.price
  );
}
