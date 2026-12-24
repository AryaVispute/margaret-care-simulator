// Colours and shapes from docs/design.md.
import "@fontsource-variable/atkinson-hyperlegible-next";
import type { CSSProperties, ReactNode } from "react";
import { continueRender, delayRender, Easing, interpolate, interpolateColors, useCurrentFrame } from "remotion";
import { type Mood, moods } from "./plan";

const fonts = delayRender("Loading the font");
export const FONT = '"Atkinson Hyperlegible Next Variable", sans-serif';
void Promise.all(["400", "500", "700"].map((w) => document.fonts.load(`${w} 40px ${FONT}`))).then(() => continueRender(fonts));

export const C = {
  paper: "#fafcfb", ink: "#1d2f2a", green: "#17453b", soft: "#4d625b", rose: "#f3bfc6", roseDeep: "#a8505f",
  dusk: "#2b3a67", duskPale: "#e9edf3", butter: "#f2dc9a", sage: "#a9c79d", leaf: "#1f8364", line: "#c3d6ce",
};
export const SHADOW = "0 1px 1px rgb(29 47 42 / 0.05), 0 18px 40px -22px rgb(29 47 42 / 0.45)";

const WALL: Record<Mood, string> = { upset: "#cdd6d8", unsure: "#d3dfd6", calm: "#d9e6d3", warm: "#ece8c6", trainer: "#e9edf3" };
const LIGHT: Record<Mood, number> = { upset: 0.1, unsure: 0.4, calm: 0.7, warm: 1, trainer: 0 };

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const useNow = () => useCurrentFrame() / 30;
export const ease = (now: number, from: number, seconds = 0.6) =>
  interpolate(now, [from, from + seconds], [0, 1], { ...clamp, easing: Easing.bezier(0.3, 0.7, 0.2, 1) });
/** 0 to 1 and back, for something that comes and goes. */
export const during = (now: number, start: number, end: number, fade = 0.3) =>
  end - start < fade * 2 ? (now >= start && now < end ? 1 : 0) : interpolate(now, [start, start + fade, end - fade, end], [0, 1, 1, 0], clamp);

/** The wall behind everything. Its colour and window light follow Margaret's mood. */
export function Wall() {
  const now = useNow();
  const i = Math.max(0, moods.findLastIndex((m) => m.t <= now));
  const to = moods[i], from = moods[Math.max(0, i - 1)];
  const k = interpolate(now, [to.t, to.t + (to.mood === "trainer" || from.mood === "trainer" ? 0.4 : 1.5)], [0, 1], clamp);
  const light = LIGHT[from.mood] + (LIGHT[to.mood] - LIGHT[from.mood]) * k;
  return (
    <div style={{ position: "absolute", inset: 0, background: interpolateColors(k, [0, 1], [WALL[from.mood], WALL[to.mood]]) }}>
      <Panes opacity={light} />
    </div>
  );
}

export function Panes({ opacity, style }: { opacity: number; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 1000 700" preserveAspectRatio="xMidYMid slice" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity, ...style }}>
      <g fill="#fff3c4" transform="translate(215 40) skewX(-12)">
        <path d="M-80 -60h170v290H-80zM110 -60h170v290H110zM300 -60h170v290H300zM490 -60h170v290H490zM680 -60h170v290H680z" />
        <path d="M-80 250h170v250H-80zM110 250h170v250H110zM300 250h170v250H300zM490 250h170v250H490zM680 250h170v250H680z" opacity="0.75" />
      </g>
    </svg>
  );
}

export function Paper({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <div style={{ background: C.paper, borderRadius: 4, boxShadow: SHADOW, color: C.ink, ...style }}>{children}</div>;
}
