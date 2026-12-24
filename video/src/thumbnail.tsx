import { CanvasImage, staticFile } from "remotion";
import { C, FONT, Panes, SHADOW } from "./look";
import { WarmRoom } from "./room-scenes";

export function Thumbnail() {
  return (
    <div style={{ position: "absolute", inset: 0, background: "#ece8c6", fontFamily: FONT, color: C.green }}>
      <Panes opacity={0.8} />
      <WarmRoom><CanvasImage src={staticFile("clips/warm.png")} width={2560} height={1440} style={{ width: "100%", height: "100%" }} /></WarmRoom>
      <div style={{ position: "absolute", left: 100, top: 110, width: 860, fontWeight: 700 }}>
        <div style={{ fontSize: 42, fontWeight: 500, color: C.ink }}>Margaret is 82.<br />She doesn&apos;t want a shower today.</div>
        <div style={{ fontSize: 128, lineHeight: 1, letterSpacing: "-0.03em", marginTop: 40 }}>What would<br />you say<br />to her?</div>
        <div style={{ display: "flex", alignItems: "center", gap: 30, marginTop: 70 }}>
          <div style={{ width: 124, height: 124, borderRadius: 99, background: C.green, display: "grid", placeItems: "center", boxShadow: SHADOW }}>
            <svg width="54" height="60" viewBox="0 0 54 60"><path d="M8 4v52l44-26z" fill={C.paper} stroke={C.paper} strokeWidth="6" strokeLinejoin="round" /></svg>
          </div>
          <div style={{ fontSize: 44, lineHeight: 1.25 }}>Margaret Care Simulator<br /><span style={{ fontWeight: 500, color: C.ink }}>3-minute demo</span></div>
        </div>
      </div>
    </div>
  );
}
