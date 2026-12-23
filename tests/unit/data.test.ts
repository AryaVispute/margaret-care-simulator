import assert from "node:assert/strict";
import { test } from "node:test";
import { clean } from "../../src/lib/data/clean.ts";
import { sessionRecord, toRows, usedMock, whereToSave } from "../../src/lib/data/record.ts";

const gone = (text: string, ...secrets: string[]) => {
  const result = clean(text);
  assert.match(result, /\[removed\]/, result);
  for (const s of secrets) assert.ok(!result.toLowerCase().includes(s.toLowerCase()), `"${s}" was left in: ${result}`);
};

test("names are removed", () => {
  gone("Hello Margaret, my name is Priya Sharma.", "Priya", "Sharma");
  gone("my name is jaswinder and I'm a student", "jaswinder");
  gone("hi margaret, im tom", "tom");
  gone("I'm Oluwaseun, your carer.", "Oluwaseun");
  gone("Priya Sharma is coming at two.", "Priya", "Sharma");
  gone("Mrs. Nguyen next door said so.", "Nguyen");
  gone("mrs papadopoulos said so", "papadopoulos");
  gone("Is that O'Brien's towel?", "O'Brien");
  gone("Susan's coming on Sunday.", "Susan");
  gone("I spoke to Siân and José yesterday.", "Siân", "José");
  assert.equal(clean("Hello Margaret, my name is Priya."), "Hello Margaret, my name is [removed].");
});

test("only the private part goes, not the rest of the sentence", () => {
  assert.equal(clean("my name is jaswinder and I'm a student"), "my name is [removed] and I'm a student");
  assert.equal(clean("I live at 12 Smith Street, Footscray 3011, near the park."), "I live at [removed], near the park.");
  assert.equal(clean("i saw mrs papadopoulos in the hall today"), "i saw mrs [removed] in the hall today");
  assert.equal(clean("at 12 smith street there is a garden"), "at [removed] there is a garden");
  assert.equal(clean("Thanks Priya, that's kind. Ring 0412 345 678 later."), "Thanks [removed], that's kind. Ring [removed] later.");
});

test("contact details are removed", () => {
  gone("Email me at sam.lee+care@example.com.au please.", "sam.lee", "example");
  gone("it's sam dot lee at gmail dot com", "gmail", "lee");
  gone("Call 0412 345 678.", "0412", "678");
  gone("Call (03) 9123-4567 or +61 412 345 678", "9123", "412");
  gone("my number is oh four one two three four five six seven eight", "four", "eight");
  gone("I live at 12 Smith Street, Footscray 3011.", "Smith", "Footscray", "3011");
  gone("she is at unit 4 27 wattle road", "wattle", "27");
  gone("It's 5/18 Banksia Ct.", "Banksia");
  gone("I grew up on wattle street", "wattle");
  gone("See www.example.com or @samlee", "example", "samlee");
});

test("ordinary care talk is left alone", () => {
  for (const line of [
    "Hello Margaret. How are you this morning?",
    "I'm sorry, I didn't mean to rush you. Would you like tea or a chat first?",
    "That's okay, it's up to you. We don't have to do it today.",
    "Will you let me warm the towel? It's Sunday, isn't it?",
    "Margaret's roses look lovely. May I sit down?",
    "I can come back in 20 minutes, or at 3 o'clock.",
    "Is there a street outside? The road is busy.",
  ]) assert.equal(clean(line), line);
});

const id = "3f2b8c1e-5d4a-4c6b-9e8f-1a2b3c4d5e6f";
const code = "ab".repeat(32);
const numbers = {
  id, code, seconds: 90, turns: 1, input: "voice", trust: 52,
  calls: [
    { step: "speech_to_text", audioSeconds: 60, ms: 1500 },
    { step: "margaret_reply", model: "gemini-3.1-flash-lite", inputTokens: 1e6, outputTokens: 0, ms: 2000 },
    { step: "text_to_speech", characters: 500, ms: 3000 },
  ],
};
const area = { communication: "Hello Priya", consent: "Up to you", dignity: "Take your time" };
const transcript = {
  lines: [{ speaker: "student", text: "Hello, I'm Priya.", before: 40, after: 52 }],
  notes: { wentWell: "You waited.", quotes: area, tips: area },
};
const scores = { communication: 4, consent: 5, dignity: 3 };
const completed = { ended: "completed", ...numbers, scores, transcript: null };

test("without the box, only numbers are saved", () => {
  const rows = toRows(sessionRecord.parse(completed), "f".repeat(64));
  assert.deepEqual(rows.turns, []);
  assert.deepEqual(rows.feedback, { communication_score: 4, consent_score: 5, dignity_score: 3 });
  assert.deepEqual(rows.usage.map((u) => [u.provider, Number(u.cost_usd.toFixed(4))]), [["deepgram", 0.0043], ["google", 0.25], ["deepgram", 0.015]]);
  assert.ok(!JSON.stringify(rows).includes(code), "The delete code itself must never be saved");
});

test("with the box, words are saved but cleaned", () => {
  const rows = toRows(sessionRecord.parse({ ...completed, transcript }), "f".repeat(64));
  assert.equal(rows.turns[0].cleaned_text, "Hello, I'm [removed].");
  assert.ok(!JSON.stringify(rows).includes("Priya"));
});

test("distress saves only that the session ended early", () => {
  const nothing = { session: { ended_how: "distress" }, turns: [], feedback: null, usage: [] };
  assert.deepEqual(toRows(sessionRecord.parse({ ended: "distress" }), ""), nothing);
  assert.ok(!sessionRecord.safeParse({ ended: "distress", transcript }).success, "Extra details must be refused");
  const missed = { ...transcript, lines: [{ ...transcript.lines[0], text: "I can't cope with this." }] };
  assert.deepEqual(toRows(sessionRecord.parse({ ...completed, transcript: missed }), "f".repeat(64)), nothing);
});

test("bad records are refused", () => {
  for (const change of [
    { scores: { ...scores, consent: 6 } }, { trust: 101 }, { id: "1" }, { code: "short" }, { name: "Priya" }, { turns: -1 },
    { calls: [{ step: "speech_to_text", audioSeconds: 1, ms: 1, email: "a@b.c" }] },
  ]) assert.ok(!sessionRecord.safeParse({ ...completed, ...change }).success, JSON.stringify(change));
  assert.ok(!sessionRecord.safeParse({ ended: "stopped", ...numbers, transcript }).success);
});

test("mock mode never reaches the real database", () => {
  const real = { SUPABASE_URL: "https://abc.supabase.co", SUPABASE_SECRET_KEY: "x" };
  assert.equal(whereToSave({ ...real, MOCK_AI: "true" }), "memory");
  assert.equal(whereToSave({ ...real, MOCK_AI: "false" }), "database");
  assert.equal(whereToSave({ MOCK_AI: "false" }), "nowhere");
  assert.equal(whereToSave({ MOCK_AI: "false", SUPABASE_URL: real.SUPABASE_URL }), "nowhere");
  const mock = { ...completed, calls: [{ step: "feedback", model: "mock", inputTokens: 1, outputTokens: 1, ms: 1 }] };
  assert.equal(usedMock(sessionRecord.parse(mock)), true);
  assert.equal(usedMock(sessionRecord.parse(completed)), false);
});
