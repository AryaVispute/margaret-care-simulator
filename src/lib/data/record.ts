import { z } from "zod";
import { TOKEN_PRICES } from "../../config/prices.ts";
import { STT_MODEL, VOICE } from "../../config/voice.ts";
import { mockAi } from "../server/environment.ts";
import { keywordCheck } from "../ai/distress.ts";
import { costInDollars } from "../voice/cost.ts";
import { clean } from "./clean.ts";

// ---- What the browser sends when a session ends ----

const count = (max: number) => z.number().int().min(0).max(max);
const trust = count(100);
const score = z.number().int().min(1).max(5);
const text = (max: number) => z.string().trim().min(1).max(max);

export const deleteRequest = z.strictObject({
  id: z.uuid(),
  code: z.string().regex(/^[0-9a-f]{64}$/),
});

const call = z.discriminatedUnion("step", [
  z.strictObject({ step: z.literal("speech_to_text"), audioSeconds: z.number().min(0).max(600), ms: count(600_000) }),
  z.strictObject({ step: z.literal("text_to_speech"), characters: count(600), ms: count(600_000) }),
  z.strictObject({
    step: z.enum(["distress_check", "margaret_reply", "feedback"]),
    model: z.string().max(100),
    inputTokens: count(1_000_000),
    outputTokens: count(1_000_000),
    ms: count(600_000),
  }),
]);
export type Call = z.infer<typeof call>;

/** Only sent when the student ticked the box. */
const transcript = z.strictObject({
  lines: z
    .array(z.strictObject({ speaker: z.enum(["student", "margaret"]), text: text(2000), before: trust, after: trust }))
    .min(1)
    .max(401),
  notes: z
    .strictObject({
      wentWell: text(400),
      quotes: z.strictObject({ communication: text(2000), consent: text(2000), dignity: text(2000) }),
      tips: z.strictObject({ communication: text(300), consent: text(300), dignity: text(300) }),
    })
    .nullable(),
});

const numbers = {
  ...deleteRequest.shape,
  seconds: z.number().min(0).max(86_400),
  turns: count(200),
  input: z.enum(["voice", "text", "mixed"]).nullable(),
  trust,
  calls: z.array(call).max(1000),
};

/** Strict, so a field that shouldn't be there is refused, not quietly dropped. */
export const sessionRecord = z.discriminatedUnion("ended", [
  z.strictObject({ ended: z.literal("distress") }),
  z.strictObject({ ended: z.literal("stopped"), ...numbers }),
  z.strictObject({
    ended: z.literal("completed"),
    ...numbers,
    scores: z.strictObject({ communication: score, consent: score, dignity: score }).nullable(),
    transcript: transcript.nullable(),
  }),
]);
export type SessionRecord = z.infer<typeof sessionRecord>;

// ---- What goes into the database ----

const PROVIDERS: Record<string, "google" | "groq"> = { gemini: "google", openai: "groq" };

function usageRow(c: Call) {
  const empty = { input_tokens: 0, output_tokens: 0, audio_seconds: 0, tts_characters: 0 };
  const used = { audioSeconds: 0, ttsCharacters: 0, usage: [] };
  if (c.step === "speech_to_text")
    return {
      ...empty, step: c.step, provider: "deepgram", model: STT_MODEL, audio_seconds: c.audioSeconds,
      duration_ms: c.ms, cost_usd: costInDollars({ ...used, audioSeconds: c.audioSeconds }),
    };
  if (c.step === "text_to_speech")
    return {
      ...empty, step: c.step, provider: "deepgram", model: VOICE.margaret, tts_characters: c.characters,
      duration_ms: c.ms, cost_usd: costInDollars({ ...used, ttsCharacters: c.characters }),
    };
  const { model, inputTokens, outputTokens } = c;
  return {
    ...empty, step: c.step, provider: PROVIDERS[model.split(/[-/]/)[0]] ?? "mock", model,
    input_tokens: inputTokens, output_tokens: outputTokens, duration_ms: c.ms,
    cost_usd: costInDollars({ ...used, usage: [{ task: c.step, attempts: 1, ms: c.ms, model, inputTokens, outputTokens }] }),
  };
}

/** True if any part of the session used the fake AI. */
export const usedMock = (record: SessionRecord) =>
  record.ended !== "distress" && record.calls.some((c) => "model" in c && !(c.model in TOKEN_PRICES));

/** Prices and times are worked out here, and every word is cleaned. The browser is never trusted with either. */
export function toRows(record: SessionRecord, codeHash: string, now = new Date()) {
  // A last check, in case the browser missed something.
  const saysDistress =
    record.ended === "completed" &&
    record.transcript?.lines.some((l) => l.speaker === "student" && keywordCheck(l.text).label === "distressed");
  if (record.ended === "distress" || saysDistress)
    return { session: { ended_how: "distress" as const }, turns: [], feedback: null, usage: [] };

  const scores = record.ended === "completed" ? record.scores : null;
  const words = record.ended === "completed" ? record.transcript : null;
  const notes = words?.notes;
  return {
    session: {
      id: record.id,
      started_at: new Date(now.getTime() - record.seconds * 1000).toISOString(),
      ended_at: now.toISOString(),
      ended_how: record.ended,
      turn_count: record.turns,
      input_type: record.input,
      final_trust: record.trust,
      delete_code_hash: codeHash,
    },
    turns: (words?.lines ?? []).map((l, i) => ({
      turn_number: i, speaker: l.speaker, cleaned_text: clean(l.text), trust_before: l.before, trust_after: l.after,
    })),
    feedback: scores && {
      communication_score: scores.communication,
      consent_score: scores.consent,
      dignity_score: scores.dignity,
      ...(notes && {
        communication_quote: clean(notes.quotes.communication),
        consent_quote: clean(notes.quotes.consent),
        dignity_quote: clean(notes.quotes.dignity),
        communication_tip: clean(notes.tips.communication),
        consent_tip: clean(notes.tips.consent),
        dignity_tip: clean(notes.tips.dignity),
        went_well: clean(notes.wentWell),
      }),
    },
    usage: record.calls.map(usageRow),
  };
}
export type Rows = ReturnType<typeof toRows>;

// ---- What /dev/stats reads ----

const average = z.number().nullable();
export const sessionStats = z.object({
  sessions: z.number(),
  completed: z.number(),
  stopped: z.number(),
  distress: z.number(),
  measured: z.number(),
  averageSeconds: average,
  costed: z.number(),
  averageCost: average,
  highestCost: average,
  steps: z.array(z.object({ step: z.string(), calls: z.number(), averageMs: z.number() })),
});
export type SessionStats = z.infer<typeof sessionStats>;

/** Where to save. Mock mode only ever reaches this computer, never the real database. */
export function whereToSave(env: Record<string, string | undefined>): "database" | "memory" | "nowhere" {
  const url = env.SUPABASE_URL?.trim();
  const ready = Boolean(url && env.SUPABASE_SECRET_KEY?.trim());
  if (mockAi(env)) return ready && /^http:\/\/127\.0\.0\.1:\d+$/.test(url!) ? "database" : "memory";
  return ready ? "database" : "nowhere";
}
