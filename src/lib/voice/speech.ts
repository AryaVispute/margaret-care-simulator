import { FAST_WORDS_PER_MINUTE } from "../../config/voice.ts";

/** Removes actions such as (sighs) or *looks away*, which are shown but never read aloud. */
export function spokenOnly(text: string): string {
  return text
    .replace(/\([^)]*\)|\[[^\]]*\]|\*[^*]*\*/g, " ")
    .replace(/\s+/g, " ")
    .replace(/ ([.,!?])/g, "$1")
    .trim();
}

/** Null when the clip is too short to judge fairly. */
export function wordsPerMinute(words: { start: number; end: number }[]): number | null {
  if (words.length < 5) return null;
  const seconds = words[words.length - 1].end - words[0].start;
  return seconds < 1 ? null : Math.round((words.length / seconds) * 60);
}

export const isFast = (wpm: number | null | undefined) => (wpm ?? 0) > FAST_WORDS_PER_MINUTE;
