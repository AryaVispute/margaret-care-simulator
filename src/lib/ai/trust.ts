export const START_TRUST = 40;
export const OPENING = { speaker: "margaret" as const, text: "Oh, hello. I don't think I know you, do I?" };
/** Margaret only accepts a small step, such as a face wash, from here up. */
export const HIGH_TRUST = 70;
const LOW_TRUST = 35;

/** Trust points for each thing the student can do. */
const POINTS = {
  patience: 5,
  offering_choice: 6,
  explaining: 5,
  respecting_no: 8,
  rushing: -10,
  ordering: -12,
  threatening: -25,
  arguing: -10,
} as const;

export type Behaviour = keyof typeof POINTS;
export const BEHAVIOURS = Object.keys(POINTS) as [Behaviour, ...Behaviour[]];

/** Very fast speech adds a little to rushing. On its own it changes nothing. */
const FAST_SPEECH = -3;
const MAX_RISE = 12;
const MAX_FALL = -30;

export function updateTrust(trust: number, behaviours: Behaviour[], fastSpeech = false): number {
  const extra = fastSpeech && behaviours.includes("rushing") ? FAST_SPEECH : 0;
  const sum = [...new Set(behaviours)].reduce((t, b) => t + POINTS[b], extra);
  const change = Math.max(MAX_FALL, Math.min(MAX_RISE, sum));
  return Math.max(0, Math.min(100, trust + change));
}

export function trustBand(trust: number): "low" | "middle" | "high" {
  if (trust < LOW_TRUST) return "low";
  return trust < HIGH_TRUST ? "middle" : "high";
}

export type Mood = "upset" | "unsure" | "calm" | "warm";

/** How Margaret looks to the student, who never sees the number. */
export function moodFor(trust: number): Mood {
  if (trust < LOW_TRUST) return "upset";
  if (trust < 55) return "unsure";
  return trust < HIGH_TRUST ? "calm" : "warm";
}
