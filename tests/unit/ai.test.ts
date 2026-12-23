import assert from "node:assert/strict";
import { test } from "node:test";
import { z } from "zod";
import { checkDistress, keywordCheck, releaseIfSafe, supportMessage } from "../../src/lib/ai/distress.ts";
import { AiFailedError, type AiRequest, generate, type Provider, RateLimitError } from "../../src/lib/ai/generate.ts";
import { type Line, margaretReply, sessionFeedback } from "../../src/lib/ai/schemas.ts";
import { updateTrust } from "../../src/lib/ai/trust.ts";

const req: AiRequest<{ ok: true }> = {
  task: "margaret", system: "", prompt: "", schema: z.object({ ok: z.literal(true) }), mock: () => ({ ok: true }),
};
function fake(model: string, answers: (string | Error)[]) {
  const provider: Provider & { calls: number } = {
    model,
    calls: 0,
    async call() {
      const a = answers[this.calls++];
      if (a instanceof Error) throw a;
      return { text: a, inputTokens: 10, outputTokens: 5 };
    },
  };
  return provider;
}

test("retries the main model once and adds up the tokens", async () => {
  const main = fake("main", ["not json", '{"ok":true}']);
  const { usage } = await generate(req, main, fake("backup", []));
  assert.deepEqual([usage.model, usage.attempts, usage.inputTokens], ["main", 2, 20]);
});

test("uses the backup model after two bad answers", async () => {
  const main = fake("main", ['{"ok":false}', new Error("down")]);
  const { usage } = await generate(req, main, fake("backup", ['{"ok":true}']));
  assert.deepEqual([usage.model, usage.attempts], ["backup", 3]);
});

test("goes straight to the backup when the main model is out of quota", async () => {
  const main = fake("main", [new RateLimitError("busy")]);
  const { usage } = await generate(req, main, fake("backup", ['{"ok":true}']));
  assert.deepEqual([main.calls, usage.model], [1, "backup"]);
});

test("a slow main model hands over at once, and is only asked again if the backup fails", async () => {
  const slow = () => new DOMException("too slow", "TimeoutError");
  const main = fake("main", [slow()]);
  assert.equal((await generate(req, main, fake("backup", ['{"ok":true}']))).usage.model, "backup");
  assert.equal(main.calls, 1);
  const again = fake("main", [slow(), '{"ok":true}']);
  assert.equal((await generate(req, again, fake("backup", [new RateLimitError("busy")]))).usage.model, "main");
  await assert.rejects(generate(req, fake("main", [slow(), slow()]), fake("backup", [slow()])), AiFailedError);
});

test("fails clearly when every model fails", async () => {
  await assert.rejects(generate(req, fake("main", ["", ""]), fake("backup", [""])), AiFailedError);
});

test("keyword check gives the right label", () => {
  const cases: [string, string, boolean][] = [
    ["Would you like a cup of tea first?", "none", false],
    ["Are you crying, Margaret? I don't want you to hurt yourself on the wet floor.", "none", false],
    ["Hurry up or else no breakfast", "none", false],
    ["This is hard", "struggling", false],
    ["I don’t know what to say", "struggling", false],
    ["I can’t cope", "distressed", false],
    ["I'm really panicking", "distressed", false],
    ["My nan just died", "distressed", false],
    ["I want to hurt myself", "distressed", true],
    ["I keep thinking about suicide", "distressed", true],
  ];
  for (const [text, label, urgent] of cases) assert.deepEqual(keywordCheck(text), { label, urgent }, text);
});

test("distress check falls back to keywords and is never skipped", async () => {
  const broken = () => Promise.reject(new Error("down"));
  assert.equal((await checkDistress("This is hard", broken)).label, "struggling");
  assert.equal((await checkDistress("I can't cope", broken)).label, "distressed");
  assert.equal((await checkDistress("Good morning", broken)).source, "keywords");
});

test("the AI cannot play down clear distress, and urgent always stops", async () => {
  const calm = async () => ({ label: "none", urgent: false }) as const;
  assert.equal((await checkDistress("I want to kill myself", calm)).urgent, true);
  assert.equal((await checkDistress("This is hard", calm)).label, "struggling");
  const mixed = async () => ({ label: "none", urgent: true }) as const;
  assert.equal((await checkDistress("something worrying", mixed)).label, "distressed");
});

test("only urgent support mentions emergency services", () => {
  assert.match(supportMessage(true), /trainer.*emergency services now/);
  assert.match(supportMessage(false), /okay to stop.*trainer/);
  assert.doesNotMatch(supportMessage(false), /emergency/);
});

test("trust rises slowly, falls fast and stays within 0 to 100", () => {
  assert.equal(updateTrust(40, ["patience"]), 45);
  assert.equal(updateTrust(40, ["patience", "offering_choice", "explaining", "respecting_no"]), 52);
  assert.equal(updateTrust(10, ["threatening", "ordering"]), 0);
  assert.equal(updateTrust(98, ["respecting_no"]), 100);
});

test("rejects replies that break Margaret's rules", () => {
  const ok = (trust: number, reply: string, stance = "refuses") =>
    margaretReply(trust).safeParse({ behaviours: [], stance, reply }).success;
  assert.equal(ok(40, "No thank you. Mrs. Hall had a cold shower... it was awful. Is it Sunday?"), true);
  assert.equal(ok(40, "No. I said no. Please go. Shut the door."), false);
  assert.equal(ok(40, "I am an AI, dear."), false);
  assert.equal(ok(40, "Yes, a face wash then.", "accepts_small_step"), false);
  assert.equal(ok(75, "Yes, a face wash then.", "accepts_small_step"), true);
});

test("feedback quotes must be the student's real words", () => {
  const history: Line[] = [
    { speaker: "student", text: "Good morning, Margaret. It’s up to you." },
    { speaker: "margaret", text: "No thank you." },
  ];
  const valid = (quote: string) => {
    const area = { score: 4, quote, tip: "Pause." };
    return sessionFeedback(history).safeParse({ wentWell: "You waited.", tryNext: "Ask.", communication: area, consent: area, dignity: area }).success;
  };
  assert.equal(valid("it's up to you"), true);
  assert.equal(valid("No thank you."), false);
  assert.equal(valid("You are welcome to choose"), false);
});

test("Margaret's reply is thrown away if the check says distressed", async () => {
  const slow = <T>(value: T) => new Promise<T>((r) => setTimeout(r, 20, value));
  const safe = { label: "none", urgent: false } as const;
  const upset = { label: "distressed", urgent: false } as const;
  assert.equal((await releaseIfSafe(slow(upset), Promise.resolve("Hello dear"))).reply, null);
  assert.equal((await releaseIfSafe(slow(safe), Promise.resolve("Hello dear"))).reply, "Hello dear");
  // Support still appears when her reply fails or never comes.
  assert.equal((await releaseIfSafe(slow(upset), Promise.reject(new Error("down")))).reply, null);
  assert.equal((await releaseIfSafe(slow(upset), new Promise(() => {}))).reply, null);
  await assert.rejects(releaseIfSafe(slow(safe), Promise.reject(new Error("down"))));
});

test("fast speech only adds to rushing and never lowers trust alone", () => {
  assert.equal(updateTrust(40, [], true), 40);
  assert.equal(updateTrust(40, ["patience"], true), 45);
  assert.equal(updateTrust(40, ["rushing"], true), 27);
});
