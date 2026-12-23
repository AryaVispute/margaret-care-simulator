// Voice names checked on 2026-12-23: https://developers.deepgram.com/docs/tts-models

/** Listen to these at /dev/voices. */
export const MARGARET_VOICES = [
  { id: "aura-2-athena-en", name: "Athena", accent: "American", about: "Mature. Calm, smooth, professional" },
  { id: "aura-2-theia-en", name: "Theia", accent: "Australian", about: "Adult. Expressive, polite, sincere" },
  { id: "aura-2-vesta-en", name: "Vesta", accent: "American", about: "Adult. Natural, patient, empathetic" },
  { id: "aura-2-pandora-en", name: "Pandora", accent: "British", about: "Adult. Smooth, calm, breathy" },
  { id: "aura-2-helena-en", name: "Helena", accent: "American", about: "Adult. Caring, friendly, raspy" },
] as const;

/** Change `margaret` to any id above to give her a different voice. */
export const VOICE = {
  /** The only gentle female voice Deepgram lists as "Mature". */
  margaret: "aura-2-athena-en",
  /** A calm Australian man, so it can't be mistaken for Margaret. */
  trainer: "aura-2-hyperion-en",
} as const;

export type Speaker = keyof typeof VOICE;

/** Built-in browser voices to try, best first, if Deepgram fails. */
export const BROWSER_VOICES: Record<Speaker, { names: string[]; rate: number; pitch: number }> = {
  margaret: { names: ["Karen", "Catherine", "Google UK English Female", "Moira", "Samantha"], rate: 0.9, pitch: 0.9 },
  trainer: { names: ["Lee", "James", "Google UK English Male", "Daniel", "Gordon"], rate: 0.95, pitch: 0.8 },
};

export const ACCENTS = [
  { code: "en", label: "Any English" },
  { code: "en-AU", label: "Australian" },
  { code: "en-IN", label: "Indian" },
] as const;

export const STT_MODEL = "nova-3";
/** Below this, Deepgram is guessing, so we ask the student to repeat. */
export const MIN_CONFIDENCE = 0.55;

export const MIN_RECORDING_MS = 500;
export const MAX_RECORDING_MS = 60_000;
/**
 * Short clips have few pauses, so ordinary speech measured 184 to 218 in the
 * first live test. Only count speech as very fast well above that.
 */
export const FAST_WORDS_PER_MINUTE = 230;
