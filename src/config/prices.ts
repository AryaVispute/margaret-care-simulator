/**
 * Paid prices in US dollars, used only to estimate what a session would cost.
 * The app itself runs on free tiers. All checked on 2026-12-23.
 */
export const PRICES_CHECKED = "2026-12-23";

/** Per million tokens. */
export const TOKEN_PRICES: Record<string, { input: number; output: number; source: string }> = {
  "gemini-3.1-flash-lite": {
    input: 0.25, output: 1.5, source: "https://ai.google.dev/gemini-api/docs/models/gemini-3.1-flash-lite",
  },
  "openai/gpt-oss-120b": {
    input: 0.33, output: 0.71, source: "https://console.groq.com/docs/model/openai/gpt-oss-120b",
  },
  "openai/gpt-oss-20b": {
    input: 0.17, output: 0.36, source: "https://console.groq.com/docs/model/openai/gpt-oss-20b",
  },
};

/** Nova-3 English, pre-recorded, pay as you go. */
export const STT_PER_MINUTE = { price: 0.0043, source: "https://deepgram.com/pricing" };
/** Aura-2, pay as you go. */
export const TTS_PER_1000_CHARACTERS = { price: 0.03, source: "https://deepgram.com/pricing" };
