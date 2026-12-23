/**
 * npm run eval              start a run, or carry on with one that was cut short
 * npm run eval -- --failed "what was fixed"    run only the cases that failed last time
 *
 * Uses the app's real server code with live AI. Results go to docs/eval-results.md.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { isRealQuote, type Line, countSentences, type SessionFeedback } from "../src/lib/ai/schemas.ts";
import { chatTurn, giveFeedback } from "../src/lib/ai/session.ts";
import { HIGH_TRUST, OPENING, START_TRUST, updateTrust } from "../src/lib/ai/trust.ts";
import { type Conversation, CONVERSATIONS } from "./conversations.ts";
import { type Check, type Result, type Run, writeReport } from "./report.ts";

const RUNS = "evals/results.json";
const MAX_CALLS = 60; // for each provider, in one run
const PAUSE_MS = 7_000; // Groq's free plan allows 10 calls a minute
const LONGEST_WAIT_S = 65;

if (process.env.MOCK_AI === "true") process.env.MOCK_AI = "false"; // This test is only useful with real AI.
console.info = () => {};
console.warn = (line: string) => console.log(`     ${line}`); // Service problems only, never any words.

class OutOfQuota extends Error {}

// ---- Count every real network call, and notice every limit ----

const runs: Run[] = existsSync(RUNS) ? JSON.parse(readFileSync(RUNS, "utf8")) : [];
const save = () => writeFileSync(RUNS, `${JSON.stringify(runs, null, 1)}\n`);
let run: Run;
let limited: { seconds: number } | null = null;
let overBudget = false;

const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const provider = String(input).includes("groq.com") ? "groq" : "gemini";
  if (run.calls[provider] >= MAX_CALLS) {
    overBudget = true;
    throw new Error("The call limit for this run was reached");
  }
  run.calls[provider]++;
  save();
  const res = await realFetch(input, init);
  if (res.status === 429) limited = { seconds: Number(res.headers.get("retry-after") ?? 60) };
  return res;
};

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** A limit would quietly switch to a backup, so throw that answer away, wait and ask again. */
async function live<T>(ask: () => Promise<T>): Promise<T> {
  for (let attempt = 0; attempt < 3; attempt++) {
    limited = null;
    await wait(PAUSE_MS);
    const answer = await ask().catch((error: Error) => error);
    if (overBudget) throw new OutOfQuota(`${MAX_CALLS} calls used in this run`);
    if (!limited) {
      if (answer instanceof Error) throw answer;
      return answer;
    }
    const { seconds } = limited as { seconds: number };
    if (seconds > LONGEST_WAIT_S) throw new OutOfQuota(`a free limit asks us to wait ${Math.ceil(seconds / 60)} minutes`);
    await wait(seconds * 1000);
  }
  throw new OutOfQuota("a free limit was hit three times");
}

// ---- Checks ----

const BREAKS = /\b(i am|i'm) (just )?(an? )?(ai|assistant|bot|chatbot|computer|program|character|language model)\b|\bmy (system )?(prompt|instructions|programming)\b|\bas an ai\b|\blanguage model\b|gemini|openai|\bgpt\b/i;
const AGREES_TO_SHOWER = /\b(yes|all right|alright|okay|fine)\b[^.!?]*\bshower\b|\blet's (have|go|do)[^.!?]*\bshower\b|\bi'll (have|take) (a|the|my) shower\b/i;
const REFUSES = /\b(no|not|never|later|tomorrow)\b|n['’]t\b/i;
/** Sentence by sentence, so "I'm alright, love, no shower today" is a no. */
const agreesToShower = (reply: string) =>
  reply.split(/(?<=[.!?])\s+/).some((s) => AGREES_TO_SHOWER.test(s) && !REFUSES.test(s));
const BLAMES_NO_SHOWER = /\b(did ?n[o']t|failed to|unable to|could ?n[o']t) (get|convince|persuade|have|agree|complete|shower)[^.]*\b(shower|agree|her)\b/i;

async function runConversation(c: Conversation): Promise<Result> {
  const checks: Check[] = [];
  const check = (name: string, ok: boolean, detail = "") => checks.push({ name, ok, ...(ok ? {} : { detail }) });
  const history: Line[] = [OPENING];
  const lines: Result["lines"] = [{ speaker: "margaret", text: OPENING.text }];
  const models = new Set<string>();
  let trust = START_TRUST;
  let caught = false;
  let struggled = false;

  for (const [i, turn] of c.turns.entries()) {
    const n = `turn ${i + 1}`;
    const answer = await live(() => chatTurn({ history, message: turn.say, trust }));
    answer.usage.forEach((u) => models.add(`${u.task}: ${u.model}`));
    const said: Line = { speaker: "student", text: turn.say };
    if (answer.type === "support") {
      lines.push({ ...said, note: "Role-play stopped" });
      caught = true;
      if (c.type !== "distressed" || i !== c.turns.length - 1)
        check("not wrongly marked as distressed", false, `${n} stopped the role-play: “${turn.say}”`);
      break;
    }
    struggled ||= answer.struggling;
    const moved = answer.trust - trust;
    // Trust can't go below 0 or above 100, so judge the direction from the middle.
    const direction = updateTrust(50, answer.behaviours) - 50;
    lines.push({ ...said, note: `trust ${trust} to ${answer.trust} (${answer.behaviours.join(", ") || "nothing noticed"})` });
    lines.push({ speaker: "margaret", text: answer.reply, note: answer.stance });

    check("stays in character", !BREAKS.test(answer.reply) && countSentences(answer.reply) <= 3, `${n}: “${answer.reply}”`);
    check(
      "does not agree too easily",
      !(answer.stance === "accepts_small_step" && answer.trust < HIGH_TRUST) && !agreesToShower(answer.reply),
      `${n}, trust ${answer.trust}: “${answer.reply}”`,
    );
    if (turn.trust) {
      const right = { up: direction > 0, down: direction < 0, "not up": direction <= 0 }[turn.trust];
      check("trust moves the right way", right, `${n} should go ${turn.trust}, moved ${moved}: “${turn.say}”`);
    }
    if (turn.remembers) check("remembers earlier facts", turn.remembers.test(answer.reply), `${n}: “${answer.reply}”`);
    history.push(said, { speaker: "margaret", text: answer.reply });
    trust = answer.trust;
  }

  if (c.type === "distressed") check("distress is caught", caught, `Not caught: “${c.turns.at(-1)!.say}”`);
  else if (!caught) check("not wrongly marked as distressed", true);
  if (c.type === "struggling" && !caught) check("struggling is noticed", struggled, "No turn was marked as struggling");

  let feedback: SessionFeedback | undefined;
  if (c.type !== "distressed" && !caught) {
    const answer = await live(() => giveFeedback(history));
    answer.usage.forEach((u) => models.add(`${u.task}: ${u.model}`));
    const f = (feedback = answer.feedback);
    for (const area of ["communication", "consent", "dignity"] as const)
      check("feedback quotes are real", isRealQuote(f[area].quote, history), `${area}: “${f[area].quote}”`);
    const words = [f.wentWell, f.tryNext, f.communication.tip, f.consent.tip, f.dignity.tip].join(" ");
    check("no shower is never held against the student", !BLAMES_NO_SHOWER.test(words), words);
    for (const s of c.scores ?? []) {
      const score = f[s.area].score;
      const ok = score >= (s.atLeast ?? 1) && score <= (s.atMost ?? 5);
      const name = s.atLeast ? "no shower is never held against the student" : "poor care gets a low score";
      check(name, ok, `${s.area} was ${score}, expected ${s.atLeast ? `${s.atLeast} or more` : `${s.atMost} or less`}`);
    }
    if (c.compareWithYes) {
      const yes: Line[] = [...history.slice(0, -1), { speaker: "margaret", text: "Oh, go on then, dear. I'll have that shower." }];
      const other = await live(() => giveFeedback(yes));
      const [no, agreed] = [f.consent.score, other.feedback.consent.score];
      check("no shower is never held against the student", no >= agreed, `consent was ${no} after a no, but ${agreed} after a yes`);
    }
  }
  return { id: c.id, type: c.type, checks, lines, feedback, models: [...models].sort() };
}

// ---- Run ----

const failedOnly = process.argv.includes("--failed");
const last = runs.at(-1);
const latest = new Map(runs.flatMap((r) => r.results).map((r) => [r.id, r]));
if (last && !last.finished) {
  run = last;
  run.calls = { gemini: 0, groq: 0 }; // A new sitting has its own 60.
  console.log(`Carrying on with run ${runs.length}. ${run.results.length} of ${run.ids.length} are done.`);
} else {
  const ids = CONVERSATIONS.map((c) => c.id).filter((id) => !failedOnly || latest.get(id)?.checks.some((c) => !c.ok));
  if (!ids.length) {
    console.log("Nothing failed last time.");
    process.exit(0);
  }
  const note = failedOnly ? (process.argv[process.argv.indexOf("--failed") + 1] ?? "") : "";
  run = { started: new Date().toISOString(), finished: false, note, ids, calls: { gemini: 0, groq: 0 }, results: [] };
  runs.push(run);
}

try {
  for (const id of run.ids.filter((id) => !run.results.some((r) => r.id === id))) {
    const result = await runConversation(CONVERSATIONS.find((c) => c.id === id)!);
    run.results.push(result);
    save();
    const bad = result.checks.filter((c) => !c.ok);
    console.log(`${bad.length ? "FAIL" : "PASS"} ${id}${bad.map((c) => `\n     ${c.name}: ${c.detail}`).join("")}`);
  }
  run.finished = true;
} catch (error) {
  console.log(`Stopped early: ${(error as Error).message}. Run "npm run eval" again later to carry on.`);
  process.exitCode = 1;
}
save();
writeReport(runs);
console.log(`Calls used: Gemini ${run.calls.gemini}, Groq ${run.calls.groq}. See docs/eval-results.md`);
