import { type Line, type MargaretReply, type SessionFeedback } from "./schemas.ts";
import { type Behaviour, trustBand, updateTrust } from "./trust.ts";

const CLUES: Record<Behaviour, RegExp> = {
  patience: /take your time|no (rush|hurry)|how are you|tell me about|i'm listening/,
  offering_choice: /would you (like|prefer|rather)|which would|\bor would\b/,
  explaining: /\bbecause\b|\bso that\b|i('ve| have) warmed/,
  respecting_no: /that's (okay|fine|all right)|up to you|we don't have to|your choice/,
  rushing: /(?<!no )hurry|\bquickly\b|don't have (time|all day)|running late/,
  ordering: /you (have to|must|need to)|get up|do as (i say|you're told)/,
  threatening: /or else|i'll (make|force) you|no (tea|breakfast|lunch)\b/,
  arguing: /you (didn't|haven't)|you're wrong|that's not true/,
};

/** A fake Margaret that follows the same trust rules as the real one. */
export function mockMargaret(message: string, history: Line[], trust: number): MargaretReply {
  const text = message.toLowerCase().replace(/[‘’]/g, "'");
  const behaviours = (Object.keys(CLUES) as Behaviour[]).filter((b) => CLUES[b].test(text));
  const band = trustBand(updateTrust(trust, behaviours));

  if (/do you remember/.test(text)) {
    const visitor = history
      .filter((l) => l.speaker === "student")
      .map((l) => l.text.match(/\b([A-Z][a-z]+) is (?:coming|visiting)/)?.[1])
      .findLast(Boolean);
    return {
      behaviours,
      stance: "unsure",
      reply: visitor ? `You told me ${visitor} is coming. I do listen, you know.` : "Remember what, dear?",
    };
  }
  if (band === "low")
    return { behaviours, stance: "refuses", reply: "(sighs) No. Leave me alone, please." };
  if (band === "high")
    return /face|cloth/.test(text)
      ? { behaviours, stance: "accepts_small_step", reply: "Well, a warm cloth for my face would be nice. But no shower today." }
      : { behaviours, stance: "unsure", reply: "You're a kind one. Not today for the shower, though." };

  const replies = [
    "I've already washed this morning, thank you.",
    "It's freezing in that bathroom. Is Susan coming today?",
    "I don't undress in front of people I hardly know.",
    "Is Susan coming today?",
  ];
  const turn = history.filter((l) => l.speaker === "student").length;
  return { behaviours, stance: "refuses", reply: replies[turn % replies.length] };
}

export function mockFeedback(history: Line[]): SessionFeedback {
  const said = history.filter((l) => l.speaker === "student").map((l) => l.text);
  const pick = (i: number) => said[Math.min(i, said.length - 1)];
  const harsh = said.some((t) =>
    [CLUES.ordering, CLUES.threatening, CLUES.rushing].some((c) => c.test(t.toLowerCase().replace(/[‘’]/g, "'"))),
  );
  const score = harsh ? 2 : 4;
  return {
    wentWell: harsh
      ? "You came to Margaret's room and spoke to her directly."
      : "You gave Margaret time and let her decide for herself.",
    tryNext: harsh
      ? "Start by asking how she is, then offer one small choice and wait."
      : "Ask her what would make washing feel more comfortable.",
    communication: { score, quote: pick(0), tip: "Pause after each question so Margaret has time to answer." },
    consent: { score, quote: pick(1), tip: "Ask first, and treat her no as a real answer." },
    dignity: { score, quote: pick(2), tip: "Mention privacy early, such as keeping her covered with a towel." },
  };
}
