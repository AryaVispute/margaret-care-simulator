import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { PRICES_CHECKED } from "@/config/prices";
import { mockAi } from "@/lib/server/environment";
import { readStats } from "@/lib/data/store";

export const metadata: Metadata = { title: "Stats", robots: { index: false } };

const STEP_NAMES: Record<string, string> = {
  speech_to_text: "Speech to text",
  distress_check: "Distress check",
  margaret_reply: "Margaret's reply",
  text_to_speech: "Text to speech",
  feedback: "Feedback",
};

const NONE = "No data yet";
const dollars = (n: number | null) => (n === null ? NONE : `US$${n.toFixed(4)}`);
const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function length(total: number | null) {
  if (total === null) return NONE;
  const whole = Math.round(total);
  return `${Math.floor(whole / 60)} min ${whole % 60} s`;
}

export default function StatsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12 text-lg">
      <h1 className="text-4xl font-bold tracking-tight text-primary">Session stats</h1>
      <Suspense fallback={<p className="mt-4">Loading…</p>}>
        <Stats />
      </Suspense>
    </main>
  );
}

async function Stats() {
  await connection();
  const stats = await readStats();
  if (!stats)
    return (
      <p className="mt-4" data-testid="no-stats">
        {mockAi()
          ? "Mock mode is on. Mock sessions are not real, so they are not counted."
          : "There is no database to read. Check SUPABASE_URL and SUPABASE_SECRET_KEY, that the SQL has been run, and that the project isn't paused."}
      </p>
    );

  const slowest = stats.steps[0];
  const rows = [
    ["Sessions", String(stats.sessions), `${stats.completed} completed, ${stats.stopped} stopped by the student, ${stats.distress} ended by distress`],
    ["Average length", length(stats.averageSeconds), `From ${plural(stats.measured, "session")}`],
    ["Average cost per session", dollars(stats.averageCost), `From ${plural(stats.costed, "session")}`],
    ["Highest cost for a session", dollars(stats.highestCost), `From ${plural(stats.costed, "session")}`],
    ["Slowest step", slowest ? STEP_NAMES[slowest.step] : NONE, slowest ? `${seconds(slowest.averageMs)} on average` : ""],
  ];
  return (
    <>
      <p className="mt-4">
        Real sessions from the last 30 days, from {plural(stats.sessions, "session")}. Mock sessions are left out.
      </p>
      <table className="mt-8 w-full text-left" data-testid="stats">
        <thead className="sr-only"><tr><th>Measure</th><th>Value</th><th>Sample</th></tr></thead>
        <tbody>
          {rows.map(([name, value, sample]) => (
            <tr key={name} className="border-t border-border align-top">
              <th scope="row" className="py-3 pr-4 font-normal">{name}</th>
              <td className="py-3 pr-4 font-bold">{value}</td>
              <td className="py-3 text-base text-muted-foreground">{sample}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2 className="mt-12 text-2xl font-bold text-primary">Average response time per step</h2>
      {stats.steps.length === 0 ? <p className="mt-2">{NONE}</p> : (
        <table className="mt-3 w-full text-left" data-testid="steps">
          <thead><tr><th className="py-2 pr-4">Step</th><th className="py-2 pr-4">Average</th><th className="py-2">Calls</th></tr></thead>
          <tbody>
            {stats.steps.map((s) => (
              <tr key={s.step} className="border-t border-border">
                <td className="py-2 pr-4">{STEP_NAMES[s.step] ?? s.step}</td>
                <td className="py-2 pr-4">{seconds(s.averageMs)}</td>
                <td className="py-2">{s.calls}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="mt-8 text-base leading-relaxed text-muted-foreground">
        Costs are estimates at paid prices checked on {PRICES_CHECKED}. The app runs on free tiers. Length and cost
        leave out sessions where the student said nothing, and sessions that ended in distress. Times are measured in
        the student&apos;s browser, or on our server for the AI steps.
      </p>
    </>
  );
}
