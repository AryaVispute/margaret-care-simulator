import assert from "node:assert/strict";
import { test } from "node:test";
import { DAILY_LIMITS } from "../../src/config/limits.ts";
import { siteUrl } from "../../src/config/site.ts";
import { devPages, mockAi } from "../../src/lib/server/environment.ts";
import { fromOurSite, visitorCode } from "../../src/lib/server/visitor.ts";
import { isRecording } from "../../src/lib/voice/speech.ts";

test("mock AI and test pages can't be switched on for the real site", () => {
  const everything = { MOCK_AI: "true", DEV_PAGES: "on", TEST_SERVER: "on" };
  assert.equal(mockAi({ ...everything, NODE_ENV: "production", VERCEL: "1" }), false);
  assert.equal(devPages({ ...everything, NODE_ENV: "production", VERCEL: "1" }), false);
  assert.equal(mockAi({ MOCK_AI: "true", DEV_PAGES: "on", NODE_ENV: "production" }), false);
  assert.equal(devPages({ MOCK_AI: "true", DEV_PAGES: "on", NODE_ENV: "production" }), false);
  assert.equal(mockAi({ MOCK_AI: "true", NODE_ENV: "development" }), true);
  assert.equal(mockAi({ ...everything, NODE_ENV: "production" }), true); // tests/run.py
});

test("a visitor code hides the address and changes daily", () => {
  const code = visitorCode("203.0.113.7", "2026-12-23", "secret");
  assert.match(code, /^[0-9a-f]{32}$/);
  assert.equal(code, visitorCode(" 203.0.113.7", "2026-12-23", "secret"));
  assert.notEqual(code, visitorCode("203.0.113.8", "2026-12-23", "secret"));
  assert.notEqual(code, visitorCode("203.0.113.7", "2026-12-24", "secret"));
  assert.notEqual(code, visitorCode("203.0.113.7", "2026-12-23", "other"));
  // The same home network, written in different ways
  assert.equal(visitorCode("2001:db8:0:1::5", "d", "s"), visitorCode("2001:0DB8:0000:0001:aaaa:bbbb:cccc:dddd", "d", "s"));
  assert.notEqual(visitorCode("2001:db8:0:1::5", "d", "s"), visitorCode("2001:db8:0:2::5", "d", "s"));
});

test("only our own site may call the APIs", () => {
  const from = (h: Record<string, string>) => fromOurSite(new Headers({ host: "margaret.example", ...h }));
  assert.ok(from({ origin: "https://margaret.example", "sec-fetch-site": "same-origin" }));
  assert.ok(from({ origin: "https://margaret.example" }));
  for (const bad of [{}, { origin: "null" }, { origin: "https://evil.example" }, { origin: "https://margaret.example.evil.example" },
    { origin: "https://margaret.example", "sec-fetch-site": "same-site" }] as Record<string, string>[])
    assert.ok(!from(bad), JSON.stringify(bad));
});

test("recordings are recognised by their first bytes", () => {
  const file = (...bytes: number[]) => new Uint8Array([...bytes, 0, 0, 0, 0, 0, 0, 0, 0]).buffer;
  const ftyp = [0, 0, 0, 28, 0x66, 0x74, 0x79, 0x70];
  assert.ok(isRecording("audio/webm;codecs=opus", file(0x1a, 0x45, 0xdf, 0xa3)));
  assert.ok(isRecording("audio/mp4", file(...ftyp)));
  assert.ok(isRecording("audio/ogg", file(0x4f, 0x67, 0x67, 0x53)));
  assert.ok(!isRecording("audio/webm", file(...ftyp)));
  assert.ok(!isRecording("audio/wav", file(0x52, 0x49, 0x46, 0x46)));
  assert.ok(!isRecording("audio/mp4", new ArrayBuffer(2)));
});

test("feedback never runs out before turns do", () => {
  assert.ok(DAILY_LIMITS.feedback.visitor * 2 >= DAILY_LIMITS.chat.visitor);
  assert.ok(DAILY_LIMITS.feedback.total * 2 >= DAILY_LIMITS.chat.total);
  assert.ok(DAILY_LIMITS.chat.total <= 100, "Groq allows 100 distress checks a day");
});

test("share images never point to localhost in production", () => {
  const at = (env: Record<string, string>) => siteUrl({ NODE_ENV: "production", ...env }).origin;
  const vercel = { VERCEL_PROJECT_PRODUCTION_URL: "mine.vercel.app" };
  assert.equal(at({ NEXT_PUBLIC_SITE_URL: "https://margaret.example", ...vercel }), "https://margaret.example");
  assert.equal(at({ NEXT_PUBLIC_SITE_URL: "margaret.example" }), "https://margaret.example");
  for (const missing of [{}, { NEXT_PUBLIC_SITE_URL: " " }, { NEXT_PUBLIC_SITE_URL: "http://localhost:3000" }] as Record<string, string>[]) {
    assert.equal(at({ ...missing, ...vercel }), "https://mine.vercel.app");
    assert.equal(at(missing), "https://margaret-care-simulator.vercel.app");
  }
  assert.equal(siteUrl({ NODE_ENV: "development" }).origin, "http://localhost:3000");
});
