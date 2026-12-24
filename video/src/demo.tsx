import { Audio } from "@remotion/media";
import { AbsoluteFill, interpolate, Sequence, staticFile } from "remotion";
import { AppScene } from "./app-scene";
import { Diagram, Results } from "./facts";
import { C, clamp, during, FONT, Panes, Paper, useNow, Wall } from "./look";
import { audio, captions, music, notes, type Scene, scenes } from "./plan";
import { End, Opening } from "./room-scenes";

const KINDS = { opening: Opening, app: AppScene, diagram: Diagram, results: Results, end: End };

export function Demo() {
  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: C.ink }}>
      <Wall />
      {scenes.map((s, i) => <Shown key={i} scene={s} last={i === scenes.length - 1} />)}
      {scenes.slice(1).map((s, i) => <WindowLight key={i} at={s.start} still={Boolean(s.still || scenes[i].still)} />)}
      <Captions />
      {audio.map((a) => (
        <Sequence key={a.file} from={Math.round(a.start * 30)} layout="none"><Audio src={staticFile(a.file)} /></Sequence>
      ))}
      <Audio src={staticFile("music/m.mp3")} volume={(f) => {
        const i = f / 3, low = Math.floor(i);
        return interpolate(i, [low, low + 1], [music[low] ?? 0, music[low + 1] ?? 0], clamp);
      }} />
    </AbsoluteFill>
  );
}

/** Old scene out, then new scene in, while the window light is at its brightest. */
function Shown({ scene, last }: { scene: Scene; last: boolean }) {
  const now = useNow();
  if (now < scene.start - 0.01 || now > scene.end + 0.01) return null;
  const Kind = KINDS[scene.kind as keyof typeof KINDS];
  const shown = scene.start === 0 ? 1 : interpolate(now, [scene.start, scene.start + 0.35], [0, 1], clamp);
  const leaving = last ? 1 : interpolate(now, [scene.end - 0.25, scene.end], [1, 0], clamp);
  return <AbsoluteFill style={{ opacity: Math.min(shown, leaving) }}><Kind scene={scene} /></AbsoluteFill>;
}

/** The link between scenes: daylight crosses the wall. Left out around the trainer's screen, where nothing moves. */
function WindowLight({ at, still }: { at: number; still: boolean }) {
  const now = useNow();
  if (still || Math.abs(now - at) > 0.7) return null;
  const k = interpolate(now, [at - 0.7, at + 0.7], [-1, 1]);
  return <Panes opacity={(1 - Math.abs(k)) * 0.9} style={{ transform: `translateX(${k * 260}px) scale(1.4)` }} />;
}

const COLOURS: Record<string, string> = { Margaret: C.roseDeep, "Priya, student": C.leaf, Narrator: C.soft, "Trainer's voice": C.dusk };

function Captions() {
  const now = useNow();
  const c = captions.find((x) => now >= x.start && now < x.end);
  const n = !c && notes.find((x) => now >= x.start && now < x.end);
  if (!c && !n) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 900, height: 172, display: "grid", placeItems: "center" }}>
      {c ? (
        <Paper style={{ maxWidth: c.text.length > 80 ? 1180 : 1560, padding: "10px 34px 13px", textAlign: "center", textWrap: "balance" }}>
          <div style={{ fontSize: 26, fontWeight: 700, color: COLOURS[c.who] }}>{c.who}</div>
          <div style={{ fontSize: 40, lineHeight: 1.18, fontWeight: 500 }}>{c.text}</div>
        </Paper>
      ) : n && (
        <Paper style={{ padding: "14px 30px", fontSize: 34, fontWeight: 600, color: C.green, borderLeft: `6px solid ${C.butter}`, opacity: during(now, n.start, n.end, 0.15) }}>{n.text}</Paper>
      )}
    </div>
  );
}
