/**
 * Every limit in the app. The daily totals keep it inside the free plans.
 *
 * The tightest free limit is Groq's: 100 distress checks a day for the whole app
 * (checked on 2026-12-23: https://console.groq.com/docs/rate-limits). Each turn needs one.
 * Days start at midnight UTC.
 */
export const DAILY_LIMITS = {
  /** Turns with Margaret. */
  chat: { visitor: 50, total: 90 },
  /** Higher than chat allows (2 turns each), so students who used up their turns still get feedback. */
  feedback: { visitor: 25, total: 45 },
  /** Recordings turned into text. */
  stt: { visitor: 70, total: 130 },
  /** Lines read aloud. After this, the browser's own voice is used. */
  tts: { visitor: 90, total: 200 },
  /** Finished sessions saved. Deleting is never limited. */
  save: { visitor: 30, total: 300 },
} as const;
export type LimitKind = keyof typeof DAILY_LIMITS;

/** Student turns in one session. */
export const MAX_TURNS = 25;
export const MAX_RECORDING_MS = 60_000;
/** One minute of very fast speech is about 1,400 characters. */
export const MAX_MESSAGE_CHARACTERS = 1_500;
/** A minute of sound is about 0.5 MB, or 1.5 MB in some browsers. Vercel's own limit is 4.5 MB. */
export const MAX_AUDIO_BYTES = 2_000_000;
export const MAX_JSON_CHARACTERS = 300_000;

/** The browser waits this long. Each server route is set to finish sooner. */
export const CLIENT_TIMEOUT_MS = 30_000;
