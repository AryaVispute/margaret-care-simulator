import { Video } from "@remotion/media";
import { interpolate, Sequence, staticFile } from "remotion";
import { C, clamp, during, ease, Paper, useNow } from "./look";
import { disclosure, type Scene } from "./plan";

/** Margaret's room on the live home page, before its words appear. */
export function Opening({ scene }: { scene: Scene }) {
  const now = useNow();
  const title = (delay: number) => {
    const k = ease(now, scene.title! + delay, 1);
    return { opacity: k, transform: `translateY(${(1 - k) * 18}px)` };
  };
  const grow = interpolate(now, [0, scene.end], [1.06, 1], clamp);
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: "#d9e6d3" }}>
      <div style={{ position: "absolute", inset: 0, transform: `scale(${grow})`, transformOrigin: "68% 60%" }}>
        <Video muted src={staticFile("clips/room-1.mp4")} style={{ width: "100%", height: "100%" }} />
      </div>
      <div style={{ position: "absolute", left: 110, top: 250, color: C.green, fontWeight: 700 }}>
        <div style={{ fontSize: 178, lineHeight: 0.95, letterSpacing: "-0.03em", ...title(0) }}>Margaret</div>
        <div style={{ fontSize: 82, lineHeight: 1.2, letterSpacing: "-0.02em", ...title(0.2) }}>Care Simulator</div>
        <div style={{ fontSize: 40, fontWeight: 500, lineHeight: 1.35, marginTop: 24, color: C.ink, width: 760, ...title(0.5) }}>Voice practice for aged-care students</div>
      </div>
      <Paper style={{ position: "absolute", left: 110, top: 72, padding: "16px 26px", fontSize: 30, lineHeight: 1.4, borderLeft: `6px solid ${C.butter}`, opacity: during(now, disclosure.start, disclosure.end, 0.5) }}>
        <strong>Student and narrator voices are computer-generated.</strong><br />
        Margaret&apos;s replies and voice come from the live app.
      </Paper>
    </div>
  );
}

/** The room as it was at the end of the patient conversation, in full morning sun. */
export function WarmRoom({ children }: { children: React.ReactNode }) {
  const height = 950 / (472 / 720); // Shows only the room, without the app's bars above and below.
  const width = (height * 16) / 9;
  const mask = "linear-gradient(90deg, transparent, #000 9%), linear-gradient(transparent, #000 14%)";
  return (
    <div style={{ position: "absolute", right: 0, top: 130, width: 1228, height: 950, overflow: "hidden", maskImage: mask, maskComposite: "intersect" }}>
      <div style={{ position: "absolute", left: (-400 / 1280) * width, top: (-64 / 720) * height, width, height }}>{children}</div>
    </div>
  );
}

export function End({ scene }: { scene: Scene }) {
  const now = useNow();
  const show = (at: number) => {
    const k = ease(now, scene.start + at, 0.9);
    return { opacity: k, transform: `translateY(${(1 - k) * 16}px)` };
  };
  return (
    <>
      <WarmRoom>
        <Sequence from={Math.round(scene.start * 30)} layout="none">
          <Video muted src={staticFile(`clips/${scene.clip!.clip}.mp4`)} trimBefore={Math.round(scene.clip!.from * 30)} style={{ width: "100%", height: "100%" }} />
        </Sequence>
      </WarmRoom>
      <div style={{ position: "absolute", left: 100, top: 210, width: 780, color: C.ink }}>
        <div style={{ fontSize: 76, fontWeight: 700, letterSpacing: "-0.02em", color: C.green, whiteSpace: "nowrap", ...show(0.5) }}>margaret.aryaaa.in</div>
        <div style={{ fontSize: 34, fontWeight: 500, lineHeight: 1.45, marginTop: 26, ...show(1) }}>github.com/AryaVispute/<br />margaret-care-simulator</div>
        <div style={{ fontSize: 34, lineHeight: 1.45, marginTop: 48, ...show(1.5) }}>Built by <strong>Arya Vispute</strong><br />with Claude Code</div>
        <div style={{ fontSize: 22, lineHeight: 1.45, marginTop: 60, color: C.soft, ...show(1.8) }}>Music: “Meditation Impromptu 02” by Kevin MacLeod<br />(incompetech.com), CC BY 4.0</div>
      </div>
    </>
  );
}
