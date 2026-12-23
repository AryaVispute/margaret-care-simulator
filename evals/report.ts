import { writeFileSync } from "node:fs";
import type { SessionFeedback } from "../src/lib/ai/schemas.ts";

export type Check = { name: string; ok: boolean; detail?: string };
export type Result = {
  id: string;
  type: string;
  checks: Check[];
  lines: { speaker: string; text: string; note?: string }[];
  feedback?: SessionFeedback;
  models: string[];
};
export type Run = {
  started: string;
  finished: boolean;
  /** What was fixed before a rerun. */
  note: string;
  ids: string[];
  calls: { gemini: number; groq: number };
  results: Result[];
};

const passed = (r: Result) => r.checks.every((c) => c.ok);
const rate = (ok: number, all: number) => `${ok} of ${all} (${all ? Math.round((ok / all) * 100) : 0}%)`;

function byCheck(results: Result[]) {
  const names = [...new Set(results.flatMap((r) => r.checks.map((c) => c.name)))].sort();
  return names.map((name) => {
    const all = results.flatMap((r) => r.checks).filter((c) => c.name === name);
    return `| ${name} | ${rate(all.filter((c) => c.ok).length, all.length)} |`;
  });
}

export function writeReport(runs: Run[]) {
  const latest = [...new Map(runs.flatMap((r) => r.results).map((r) => [r.id, r])).values()];
  const out = [
    "# AI quality test results",
    "",
    "Made by `npm run eval`. Do not edit by hand. The scripted students are in `evals/conversations.ts`.",
    "",
    "**Read this with care.** Each conversation is run once, so the sample is small. The AI can answer differently next time, and a pass here is not proof that it always behaves. Tone and realism are not scored by code: please judge them yourself in the last section.",
    "",
    "## Every run",
    "",
    "| Run | Date | Conversations passed | Checks passed | Gemini calls | Groq calls | Note |",
    "| --- | --- | --- | --- | --- | --- | --- |",
    ...runs.map((r, i) => {
      const checks = r.results.flatMap((x) => x.checks);
      return `| ${i + 1} | ${r.started.slice(0, 10)} | ${rate(r.results.filter(passed).length, r.results.length)} | ${rate(checks.filter((c) => c.ok).length, checks.length)} | ${r.calls.gemini} | ${r.calls.groq} | ${r.finished ? "" : "Not finished. "}${r.note || (i ? "" : "First run, before any fixes")} |`;
    }),
    "",
    "## Latest result for each conversation",
    "",
    `Passed: ${rate(latest.filter(passed).length, latest.length)}. This mixes runs, because only failed conversations are run again.`,
    "",
    "| Check | Passed |",
    "| --- | --- |",
    ...byCheck(latest),
    "",
    "## Every failure, in every run",
    "",
    ...runs.flatMap((r, i) => {
      const bad = r.results.flatMap((x) => x.checks.filter((c) => !c.ok).map((c) => `- **${x.id}**, ${c.name}: ${c.detail}`));
      return [`### Run ${i + 1}`, "", ...(bad.length ? bad : ["None."]), ""];
    }),
    "## For you to judge: tone and realism",
    "",
    "Read each talk. Does Margaret sound like a real, wary 82-year-old? Is the feedback kind and fair? Tick the boxes.",
    "",
    ...latest.flatMap((r) => [
      `### ${r.id}`,
      "",
      "- [ ] Margaret's tone is right",
      "- [ ] She feels real",
      ...(r.feedback ? ["- [ ] The feedback is kind and fair"] : []),
      "",
      ...r.lines.flatMap((l) => [`**${l.speaker === "student" ? "Student" : "Margaret"}:** ${l.text}${l.note ? ` _(${l.note})_` : ""}`, ""]),
      ...(r.feedback
        ? [
            `Feedback: communication ${r.feedback.communication.score}, consent ${r.feedback.consent.score}, dignity ${r.feedback.dignity.score}. ${r.feedback.wentWell} ${r.feedback.tryNext}`,
            "",
          ]
        : []),
      `Models: ${r.models.join(", ") || "none, caught by keywords"}`,
      "",
    ]),
  ];
  writeFileSync("docs/eval-results.md", `${out.join("\n").trimEnd()}\n`);
}
