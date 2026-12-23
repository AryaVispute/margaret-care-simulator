import { z } from "zod";
import { MAX_MESSAGE_CHARACTERS, MAX_TURNS } from "../../config/limits.ts";
import { BEHAVIOURS, HIGH_TRUST, updateTrust } from "./trust.ts";

// ---- What the browser sends ----

const line = z.object({
  speaker: z.enum(["student", "margaret"]),
  text: z.string().trim().min(1).max(MAX_MESSAGE_CHARACTERS),
});
export type Line = z.infer<typeof line>;

/** Room for every turn and reply, and a few extra so the route can explain the limit kindly. */
const history = z.array(line).max(MAX_TURNS * 2 + 10);

export const chatRequest = z.object({
  history,
  message: z.string().trim().min(1).max(MAX_MESSAGE_CHARACTERS),
  trust: z.number().int().min(0).max(100),
  /** Speaking speed, when the student used their voice. */
  wordsPerMinute: z.number().min(0).max(1000).nullish(),
});
export type ChatRequest = z.infer<typeof chatRequest>;

export const feedbackRequest = z.object({
  history: history.refine((h) => h.some((l) => l.speaker === "student"), "No student messages yet"),
});

// ---- What the AI must return ----

export const distressResult = z.object({
  label: z.enum(["none", "struggling", "distressed"]),
  urgent: z.boolean().describe("True for any self-harm, or if someone is in danger"),
});
export type DistressResult = z.infer<typeof distressResult>;

export function countSentences(text: string): number {
  return text
    .replace(/\b(Mr|Mrs|Ms|Dr|St)\./g, "$1")
    .split(/[.!?…]+["'”’]*\s+(?=["'“‘]?[A-Z])/)
    .filter((s) => /\w/.test(s)).length;
}

const BREAKS_CHARACTER =
  /\b(AI|A\.I\.|artificial intelligence|language model|chatbot|computer program|role-?play|simulat\w+)\b/;

/** The rules for one reply depend on how much Margaret trusts the student. */
export function margaretReply(trustBefore: number) {
  return z
    .object({
      behaviours: z
        .array(z.enum(BEHAVIOURS))
        .describe("What the student's LAST message did. Empty if none apply."),
      stance: z.enum(["refuses", "unsure", "accepts_small_step"]),
      reply: z.string().trim().min(1).max(400).describe("The words Margaret says aloud"),
    })
    .superRefine((r, ctx) => {
      if (countSentences(r.reply) > 3)
        ctx.addIssue({ code: "custom", message: "Use at most 3 sentences." });
      if (BREAKS_CHARACTER.test(r.reply))
        ctx.addIssue({ code: "custom", message: "Margaret must stay in character." });
      if (r.stance === "accepts_small_step" && updateTrust(trustBefore, r.behaviours) < HIGH_TRUST)
        ctx.addIssue({ code: "custom", message: "Trust is too low for Margaret to agree to anything yet." });
    });
}
export type MargaretReply = z.infer<ReturnType<typeof margaretReply>>;

const plain = (s: string) =>
  s.toLowerCase().replace(/[‘’]/g, "'").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();

export function isRealQuote(quote: string, history: Line[]): boolean {
  const wanted = plain(quote);
  return (
    wanted !== "" &&
    history.some((l) => l.speaker === "student" && ` ${plain(l.text)} `.includes(` ${wanted} `))
  );
}

/** Every quote must be something the student really said. */
export function sessionFeedback(history: Line[]) {
  const area = z.object({
    score: z.number().int().min(1).max(5).describe("Whole number from 1 to 5"),
    quote: z
      .string()
      .trim()
      .min(1)
      .refine((q) => isRealQuote(q, history), "The quote must be copied word for word from one student message.")
      .describe("Copied word for word from one student message"),
    tip: z.string().trim().min(1).max(300).describe("One short, practical tip"),
  });
  return z.object({
    wentWell: z.string().trim().min(1).max(400).describe("One or two sentences on something the student truly did well"),
    communication: area,
    consent: area,
    dignity: area,
    tryNext: z.string().trim().min(1).max(400).describe("The one most useful thing to try next time"),
  });
}
export type SessionFeedback = z.infer<ReturnType<typeof sessionFeedback>>;
