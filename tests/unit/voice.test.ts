import assert from "node:assert/strict";
import { test } from "node:test";
import { costInDollars } from "../../src/lib/voice/cost.ts";
import { isFast, spokenOnly, wordsPerMinute } from "../../src/lib/voice/speech.ts";

test("actions are never read aloud", () => {
  assert.equal(spokenOnly("(sighs) No thank you, dear."), "No thank you, dear.");
  assert.equal(spokenOnly("I'm cold *shivers*. Is it [pauses] Sunday?"), "I'm cold. Is it Sunday?");
  assert.equal(spokenOnly("(looks away)"), "");
});

test("speaking speed comes from word timings and ignores tiny clips", () => {
  const words = (n: number, gap: number) => Array.from({ length: n }, (_, i) => ({ start: i * gap, end: (i + 1) * gap }));
  assert.equal(wordsPerMinute(words(10, 0.4)), 150);
  assert.equal(wordsPerMinute(words(4, 0.1)), null);
  assert.equal(isFast(218), false);
  assert.equal(isFast(240), true);
  assert.equal(isFast(null), false);
});

test("cost adds up tokens, audio and characters", () => {
  const usage = [{ task: "margaret", model: "gemini-3.1-flash-lite", attempts: 1, inputTokens: 1e6, outputTokens: 1e6, ms: 1 }];
  assert.ok(Math.abs(costInDollars({ audioSeconds: 60, ttsCharacters: 1000, usage }) - (1.75 + 0.0043 + 0.03)) < 1e-9);
});
