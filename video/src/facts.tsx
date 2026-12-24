import type { ReactNode } from "react";
import { interpolate } from "remotion";
import { C, clamp, ease, Paper, useNow } from "./look";
import type { Scene } from "./plan";

const appear = (now: number, at: number) => {
  const k = ease(now, at, 0.7);
  return { opacity: k, transform: `translateY(${(1 - k) * 14}px)` };
};

type StepProps = { x: number; y: number; w: number; h: number; at: number; title: string; backup?: string; backupAt: number; dusk?: boolean; children: ReactNode };

function Step({ x, y, w, h, at, title, backup, backupAt, dusk, children }: StepProps) {
  const now = useNow();
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, ...appear(now, at) }}>
      <Paper style={{ height: h, padding: "22px 26px", boxSizing: "border-box", background: dusk ? C.dusk : C.paper, color: dusk ? "#fff" : C.ink }}>
        <div style={{ fontSize: 38, fontWeight: 700, lineHeight: 1.15, color: dusk ? "#fff" : C.green }}>{title}</div>
        <div style={{ fontSize: 28, lineHeight: 1.35, marginTop: 10 }}>{children}</div>
      </Paper>
      {backup && (
        <div style={{ marginTop: 10, padding: "9px 16px", fontSize: 25, lineHeight: 1.3, fontWeight: 600, background: C.butter, color: C.ink, borderRadius: 4, ...appear(now, backupAt) }}>Backup: {backup}</div>
      )}
    </div>
  );
}

function Line({ d, at, colour = C.green, label, lx = 0, ly = 0 }: { d: string; at: number; colour?: string; label?: string; lx?: number; ly?: number }) {
  const now = useNow();
  const [, start, head] = d.split("M"), line = `M${start}`;
  const k = interpolate(now, [at, at + 0.7], [0, 1], clamp);
  return (
    <g fill="none" stroke={colour} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
      {k > 0 && <path d={line} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - k} />}
      <path d={`M${head}`} opacity={interpolate(k, [0.85, 1], [0, 1], clamp)} />
      {label && <text x={lx} y={ly} fill={colour} stroke="none" fontSize="30" fontWeight="700" opacity={k}>{label}</text>}
    </g>
  );
}

/** The README's flow chart, laid out left to right. */
export function Diagram({ scene }: { scene: Scene }) {
  const now = useNow();
  const { speech, pair, gate, out, backup } = scene.cues!;
  return (
    <>
      <Heading at={scene.start + 0.2}>How it works</Heading>
      <svg width="1920" height="900" style={{ position: "absolute", left: 0, top: 0 }}>
        <Line at={pair - 0.3} d="M450 470H500V300H556M540 286l18 14-18 14" />
        <Line at={pair - 0.3} d="M450 470H500V650H556M540 636l18 14-18 14" />
        <Line at={gate} d="M990 300H1040V420H1084M1068 406l18 14-18 14" />
        <Line at={gate} d="M990 650H1040V530H1084M1068 516l18 14-18 14" />
        <Line at={out} d="M1360 420H1400V330H1446M1430 316l18 14-18 14" colour={C.dusk} label="No" lx={1376} ly={306} />
        <Line at={out} d="M1360 530H1400V650H1446M1430 636l18 14-18 14" label="Yes" lx={1372} ly={694} />
        <Line at={out + 0.5} d="M1650 196V226M1636 212l14 16 14-16" colour={C.dusk} />
      </svg>
      <Step x={80} y={370} w={370} h={200} at={speech} title="Student speaks" backup="type instead" backupAt={backup}>Deepgram turns speech into text</Step>
      <Step x={560} y={200} w={430} h={200} at={pair} title="Safety check" backup="gpt-oss-120b, then keywords" backupAt={backup + 0.15}>Clear distress words first, then Groq gpt-oss-20b</Step>
      <Step x={560} y={560} w={430} h={180} at={pair + 0.2} title="Margaret's reply" backup="Groq gpt-oss-120b" backupAt={backup + 0.3}>Gemini 3.1 Flash-Lite, held until the check is done</Step>
      <div style={{ position: "absolute", left: 1090, top: 375, width: 270, height: 200, display: "grid", placeItems: "center", textAlign: "center", background: C.rose, borderRadius: 100, fontSize: 36, fontWeight: 700, lineHeight: 1.2, color: C.green, ...appear(now, gate + 0.1) }}>Is the<br />student okay?</div>
      <div style={{ position: "absolute", left: 1450, top: 138, width: 400, textAlign: "center", fontSize: 30, fontWeight: 700, color: C.dusk, ...appear(now, out + 0.5) }}>Help button, any time</div>
      <Step x={1450} y={232} w={400} h={200} at={out} title="Role-play stops" dusk backupAt={0}>Support in the trainer&apos;s voice. Her reply is thrown away.</Step>
      <Step x={1450} y={560} w={400} h={180} at={out + 0.15} title="Margaret answers" backup="the browser's voice" backupAt={backup + 0.45}>Trust score updates, then Deepgram speaks</Step>
    </>
  );
}

function Heading({ at, children }: { at: number; children: ReactNode }) {
  return <div style={{ position: "absolute", left: 80, top: 60, fontSize: 72, fontWeight: 700, letterSpacing: "-0.02em", color: C.green, ...appear(useNow(), at) }}>{children}</div>;
}

/** From docs/eval-results.md and docs/performance.md. Each run is shown on its own, never as one score. */
const RUNS = [
  ["Run 1", "All 12, before any fixes", "9 of 12"],
  ["Run 2", "The 3 that failed, after fixes", "2 of 3"],
  ["Run 3", "The last one, after another fix", "1 of 1"],
];

export function Results({ scene }: { scene: Scene }) {
  const now = useNow();
  const { free, cost, wait, tests, next } = scene.cues!;
  return (
    <>
      <Heading at={free}>Honest results</Heading>
      <Paper style={{ position: "absolute", left: 80, top: 185, width: 940, height: 510, boxSizing: "border-box", padding: "36px 44px", ...appear(now, tests) }}>
        <div style={{ fontSize: 42, fontWeight: 700, color: C.green }}>AI quality test</div>
        <div style={{ fontSize: 30, marginTop: 6, color: C.soft }}>12 scripted conversations with the real AI</div>
        {RUNS.map(([run, what, score]) => (
          <div key={run} style={{ display: "grid", gridTemplateColumns: "110px 1fr auto", alignItems: "baseline", borderTop: `2px solid ${C.line}`, marginTop: run === "Run 1" ? 22 : 0, padding: "15px 0", fontSize: 31 }}>
            <strong>{run}</strong><span>{what}</span><strong style={{ fontSize: 44, color: C.green }}>{score}</strong>
          </div>
        ))}
        <div style={{ borderTop: `2px solid ${C.line}`, paddingTop: 16, fontSize: 28, color: C.soft }}>All 12 have not yet passed together in one run.</div>
      </Paper>
      <Number at={cost} y={185} big="US$0.012">for a short session at paid prices. Average of 2 sessions. It runs on free tiers.</Number>
      <Number at={wait} y={450} big="9.0 seconds">from letting go of the button to hearing Margaret. Average of 3 live turns.</Number>
      <div style={{ position: "absolute", left: 80, top: 725, width: 1760, boxSizing: "border-box", padding: "24px 44px", background: C.green, color: C.paper, borderRadius: 4, fontSize: 36, display: "flex", justifyContent: "space-between", ...appear(now, next) }}>
        <span><strong style={{ color: C.butter }}>Next:</strong> faster replies, then testing by real trainers</span>
        <span style={{ fontSize: 27, alignSelf: "center", opacity: 0.85 }}>Measured 23 December 2026</span>
      </div>
    </>
  );
}

function Number({ at, y, big, children }: { at: number; y: number; big: string; children: ReactNode }) {
  return (
    <Paper style={{ position: "absolute", left: 1060, top: y, width: 780, height: 245, boxSizing: "border-box", padding: "32px 44px", ...appear(useNow(), at) }}>
      <div style={{ fontSize: 80, lineHeight: 1, fontWeight: 700, letterSpacing: "-0.02em", color: C.green }}>{big}</div>
      <div style={{ fontSize: 30, lineHeight: 1.35, marginTop: 18 }}>{children}</div>
    </Paper>
  );
}
