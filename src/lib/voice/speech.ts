import { FAST_WORDS_PER_MINUTE } from "../../config/voice.ts";

/** Removes actions such as (sighs) or *looks away*, which are shown but never read aloud. */
export function spokenOnly(text: string): string {
  return text
    .replace(/\([^)]*\)|\[[^\]]*\]|\*[^*]*\*/g, " ")
    .replace(/\s+/g, " ")
    .replace(/ ([.,!?])/g, "$1")
    .trim();
}

const starts = (bytes: Uint8Array, at: number, text: string) =>
  [...text].every((c, i) => bytes[at + i] === c.charCodeAt(0));

/** True for the three kinds of file browsers record: WebM, MP4 (Safari) and Ogg. */
export function isRecording(type: string, audio: ArrayBuffer): boolean {
  const bytes = new Uint8Array(audio, 0, Math.min(12, audio.byteLength));
  if (type.startsWith("audio/webm")) return starts(bytes, 0, "\x1A\x45\xDF\xA3");
  if (type.startsWith("audio/mp4")) return starts(bytes, 4, "ftyp");
  return type.startsWith("audio/ogg") && starts(bytes, 0, "OggS");
}

/** Null when the clip is too short to judge fairly. */
export function wordsPerMinute(words: { start: number; end: number }[]): number | null {
  if (words.length < 5) return null;
  const seconds = words[words.length - 1].end - words[0].start;
  return seconds < 1 ? null : Math.round((words.length / seconds) * 60);
}

export const isFast = (wpm: number | null | undefined) => (wpm ?? 0) > FAST_WORDS_PER_MINUTE;
