import { Video } from "@remotion/media";
import { Easing, interpolate, Sequence, staticFile } from "remotion";
import { C, during, ease, FONT, Paper, SHADOW, useNow } from "./look";
import { labels, type Ring, rings, type Scene, type Segment } from "./plan";

/** Where the app sits on screen. The space below is kept for captions, so they never cover its text. */
const BOX = { x: 192, y: 24, w: 1536, h: 864 };
const S = BOX.w / 1280;
const f = (seconds: number) => Math.round(seconds * 30);

export function AppScene({ scene }: { scene: Scene }) {
  return (
    <>
      <div style={{ position: "absolute", left: BOX.x, top: BOX.y, width: BOX.w, height: BOX.h, borderRadius: 14, overflow: "hidden", background: C.paper, boxShadow: `0 0 0 1px rgb(23 69 59 / 0.14), ${SHADOW}` }}>
        {scene.segments.map((s, i) => {
          const last = i === scene.segments.length - 1;
          // Each cut is a short fade, with the old picture held underneath.
          const from = f(s.start), length = f(s.end) - from + (last ? 24 : 8);
          return (
            <Sequence key={i} from={from} durationInFrames={length}>
              <Picture segment={s} fade={i > 0} start={from / 30} />
            </Sequence>
          );
        })}
        {labels.map((l) => <Label key={l.start} {...l} />)}
      </div>
      {rings.map((r) => <Callout key={r.start} {...r} />)}
    </>
  );
}

function Picture({ segment, fade, start }: { segment: Segment; fade: boolean; start: number }) {
  const now = useNow();
  const { zoom, end } = segment;
  const at = (i: number) => interpolate(now, [0, end - start], [zoom[0][i], zoom[zoom.length - 1][i]], { extrapolateLeft: "clamp", easing: Easing.inOut(Easing.sin), extrapolateRight: "clamp" });
  const [scale, cx, cy] = [at(0), at(1), at(2)];
  // Keep the edges of the app at the edges of the frame.
  const move = (c: number) => Math.min(0, Math.max(1 - scale, 0.5 - c * scale)) * 100;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: fade ? ease(now, 0, 0.22) : 1 }}>
      <div style={{ position: "absolute", inset: 0, transformOrigin: "0 0", transform: `translate(${move(cx)}%, ${move(cy)}%) scale(${scale})` }}>
        <Video muted src={staticFile(`clips/${segment.clip}.mp4`)} trimBefore={f(segment.from)} playbackRate={segment.rate} style={{ width: "100%", height: "100%" }} />
      </div>
    </div>
  );
}

/** Sits on Margaret's empty wall, away from the app's own words. */
function Label({ text, start, end }: { text: string; start: number; end: number }) {
  const show = during(useNow(), start, end, 0.2);
  if (!show) return null;
  return (
    <Paper style={{ position: "absolute", left: 28, top: 92, padding: "10px 20px", fontSize: 28, fontWeight: 600, color: C.green, opacity: show, borderLeft: `6px solid ${C.butter}` }}>{text}</Paper>
  );
}

function Callout({ text, start, end, box }: Ring) {
  const now = useNow(), show = during(now, start, end);
  if (!show) return null;
  const [x, y, w, h] = box.map((v) => v * S);
  const grow = (1 - ease(now, start, 0.5)) * 14;
  return (
    <div style={{ position: "absolute", left: BOX.x + x - grow, top: BOX.y + y - grow, width: w + grow * 2, height: h + grow * 2, border: `6px solid ${C.butter}`, outline: `2px solid ${C.green}`, borderRadius: 18, opacity: show, fontFamily: FONT }}>
      {text && (
        <Paper style={{ position: "absolute", right: 0, bottom: "calc(100% + 16px)", padding: "10px 20px", fontSize: 30, fontWeight: 700, color: C.green, whiteSpace: "nowrap" }}>{text}</Paper>
      )}
    </div>
  );
}
