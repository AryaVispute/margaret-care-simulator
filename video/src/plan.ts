import data from "./timeline.json";

export type Mood = "upset" | "unsure" | "calm" | "warm" | "trainer";
export type Segment = { clip: string; from: number; rate: number; start: number; end: number; zoom: number[][] };
export type Scene = {
  kind: string; start: number; end: number; segments: Segment[]; still?: boolean; title?: number;
  cues?: Record<string, number>; clip?: { clip: string; from: number };
};
export type Words = { text: string; start: number; end: number };
export type Ring = Words & { box: number[] };

const plan = data as unknown as {
  total: number; scenes: Scene[]; audio: { file: string; start: number; end: number }[]; captions: (Words & { who: string })[];
  labels: Words[]; notes: Words[]; moods: { t: number; mood: Mood }[]; rings: Ring[]; disclosure: { start: number; end: number }; music: number[];
};
export const { total, scenes, audio, captions, labels, notes, moods, rings, disclosure, music } = plan;
