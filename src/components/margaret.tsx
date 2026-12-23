"use client";

import Avatar from "persona-avatars";
import { type ReactNode, useEffect, useState } from "react";
import type { Mood } from "@/lib/ai/trust";
import type { Phase } from "@/lib/client/use-voice-session";

const STATE = {
  start: "idle",
  ready: "idle",
  listening: "listening",
  thinking: "thinking",
  speaking: "talking",
  stopped: "idle",
} as const;

export const MOOD_WORDS: Record<Mood, string> = {
  upset: "Margaret looks away",
  unsure: "Margaret looks unsure of you",
  calm: "Margaret seems more settled",
  warm: "Margaret smiles at you",
};

type MargaretProps = {
  phase?: Phase;
  mood?: Mood;
  /** How loud her voice is, 0 to 1, or null if it can't be measured. */
  getLevel?: () => number | null;
  /** Her side table. "wide" shows it only when the room has space. */
  table?: "wide" | "always";
  className?: string;
};

/** Margaret in her armchair, from the shoulders up. */
export function Margaret({ phase = "ready", mood = "unsure", getLevel, table, className = "" }: MargaretProps) {
  const talking = phase === "speaking";
  const [level, setLevel] = useState<number | null>(null);

  useEffect(() => {
    if (!talking || !getLevel) return;
    let frame = 0;
    const read = () => {
      const now = getLevel();
      setLevel(now === null ? null : Math.round(now * 20) / 20);
      frame = requestAnimationFrame(read);
    };
    frame = requestAnimationFrame(read);
    return () => cancelAnimationFrame(frame);
  }, [talking, getLevel]);

  const state = STATE[phase] === "idle" && mood === "warm" ? "happy" : STATE[phase];

  return (
    <div className={`margaret-face aspect-square ${className}`} data-testid="margaret">
      <div className="relative size-full">
      <svg viewBox="0 0 160 160" preserveAspectRatio="xMidYMax" aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
        <path d="M14 160V82C14 40 34 20 80 20s66 20 66 62v78z" fill="#5c7c6b" />
        <path d="M26 160V86c0-36 18-54 54-54s54 18 54 54v74z" fill="#6c8d7b" />
      </svg>
      <Avatar
        avatar="executive/ruth"
        shape="square"
        size="100%"
        preserveAspectRatio="xMidYMax"
        state={state}
        // Only while she talks. Otherwise her mouth would stay open.
        amplitude={talking && level !== null ? level : undefined}
        title="Margaret, an older woman with grey hair, glasses and a rose shawl"
        className="absolute inset-0"
      />
      <svg viewBox="0 0 160 160" preserveAspectRatio="xMidYMax" aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
        <path d="M69 104C54 109 38 112 28 120c-11 9-15 24-16 40v3h136v-3c-1-16-5-31-16-40-10-8-24-11-39-16L80 139z" fill="#e2a3ae" />
        <path d="M69 105 80 139l11-34 11 1.500-22 48-22-48z" fill="#cf8794" />
        <g fill="none" stroke="#cf8794" strokeWidth="1.2" strokeLinecap="round">
          <path d="M50 110c-6 14-9 32-10 50M37 115c-6 12-10 28-11 45M62 116c-4 14-6 29-7 44" />
          <path d="M110 110c6 14 9 32 10 50M123 115c6 12 10 28 11 45M98 116c4 14 6 29 7 44" />
        </g>
        <circle cx="80" cy="143" r="3.4" fill="#c9a24b" />
        <circle cx="79" cy="142" r="1.1" fill="#f3e2b0" />
      </svg>
      {table && <SideTable always={table === "always"} className="absolute bottom-0 left-[91%] w-[41%]" />}
      </div>
    </div>
  );
}

/** Strong tea, her roses and the radio, as in her care note. */
export function SideTable({ always = true, className = "" }: { always?: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 140 120"
      aria-hidden="true"
      data-always={always}
      className={`side-table overflow-visible ${className}`}
    >
      <path d="M4 82c-2 14-4 26-3 40h138c1-14-1-26-3-40z" fill="#f4ece0" />
      <path d="M22 84c-1 12-3 24-3 38M48 86l-2 36M94 86l3 36M119 84c1 12 3 24 3 38" fill="none" stroke="#dccfbd" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="70" cy="81" rx="67" ry="7" fill="#fbf6ec" />
      <path d="M3 81c0 4 30 7.500 67 7.500S137 85 137 81" fill="none" stroke="#dccfbd" strokeWidth="1.200" />
      {/* Radio */}
      <ellipse cx="26" cy="80" rx="24" ry="2.600" fill="#17453b" opacity="0.14" />
      <path d="M30 50l15-19" stroke="#8d7a5c" strokeWidth="1.200" strokeLinecap="round" />
      <rect x="5" y="50" width="42" height="29" rx="6" fill="#3f6a5a" />
      <circle cx="18" cy="64.500" r="8.500" fill="#e9dfc9" />
      <path d="M12 61.500h12M11 64.500h14M12 67.500h12" stroke="#a99774" strokeWidth="1.100" />
      <rect x="30" y="56" width="13" height="7" rx="1.500" fill="#f2dc9a" />
      <path d="M37 56v7" stroke="#a8505f" />
      <circle cx="33" cy="71" r="2.500" fill="#c9a24b" /><circle cx="40.500" cy="71" r="2.500" fill="#c9a24b" />
      {/* Tea */}
      <ellipse cx="67" cy="81.500" rx="17" ry="3.200" fill="#fff" /><ellipse cx="67" cy="81.500" rx="17" ry="3.200" fill="none" stroke="#e2a3ae" strokeWidth="0.900" />
      <path d="M78 66c7-1.500 9 8.500-1 9" fill="none" stroke="#fff" strokeWidth="2.600" />
      <path d="M55 62h24c0 11-4 18.500-12 18.500S55 73 55 62z" fill="#fff" />
      <path d="M55.600 67h22.800l-.7 2.600H56.300z" fill="#e2a3ae" />
      <ellipse cx="67" cy="62" rx="12" ry="2.600" fill="#8a5733" stroke="#fff" />
      <path d="M63 56c-3-4 3-6 0-11M70 57c-3-4 3-7 0-12" fill="none" stroke="#fff" strokeWidth="1.600" strokeLinecap="round" opacity="0.7" />
      {/* Roses */}
      <ellipse cx="110" cy="80" rx="17" ry="2.600" fill="#17453b" opacity="0.14" />
      <path d="M109 54C107 40 101 34 97 28M110 54c0-14 3-26 6-34M112 54c3-9 8-14 14-18" fill="none" stroke="#4d7a5d" strokeWidth="2" />
      <path d="M104 44c-8 1-12-2-14-7 7-1 12 1 14 7zM116 40c7 0 11-3 12-8-6 0-11 2-12 8zM108 51c-6 3-11 2-14-1 5-3 10-3 14 1z" fill="#5f9070" />
      <Rose x={96} y={24} /><Rose x={117} y={16} size={1.12} /><Rose x={128} y={35} size={0.9} />
      <path d="M99 52h22c-2 5-1 7 1 12 2 7-1 16-5 16h-14c-4 0-7-9-5-16 2-5 3-7 1-12z" fill="#cfe0dc" />
      <path d="M103 56c-3 7-4 12-2 19" fill="none" stroke="#fff" strokeWidth="1.800" strokeLinecap="round" opacity="0.8" />
    </svg>
  );
}

function Rose({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path d="M-10 1C-12-7-5-12 1-11c8-1 12 5 10 11 1 7-5 11-11 10-6 1-11-3-10-9z" fill="#dd8f9c" />
      <path d="M-7-1c0-6 5-8 9-7 5 0 7 5 5 9-1 5-5 7-8 6-4 0-7-4-6-8z" fill="#c96f80" />
      <path d="M-3 1c-1-4 3-6 5-4s1 6-2 6M-8 3c2 5 8 6 12 4" fill="none" stroke="#a8505f" strokeWidth="1.300" strokeLinecap="round" />
    </g>
  );
}

type RoomProps = {
  mood?: Mood;
  /** Draws the curtain back and lets the light in, once. */
  opening?: boolean;
  className?: string;
  children?: ReactNode;
};

/** Her room. The window light on the wall follows her mood. */
export function Room({ mood = "unsure", opening = false, className = "", children }: RoomProps) {
  return (
    <div className={`room relative overflow-hidden ${opening ? "room-opening" : ""} ${className}`} data-mood={mood}>
      <WindowLight />
      <div aria-hidden="true" className="room-shade absolute inset-0" />
      <svg viewBox="0 0 100 400" preserveAspectRatio="none" aria-hidden="true" className="room-curtain absolute top-0 right-0 h-full">
        <path d="M0 0h100v400H34c6-40 14-70 28-112C44 214 10 130 0 0z" fill="#efd5d1" />
        <path d="M22 0c8 122 34 208 47 284M46 0c4 120 22 210 30 282M72 0c0 120 8 206 13 280" fill="none" stroke="#dcb3b1" strokeWidth="5" />
        <path d="M52 400c4-42 12-74 20-108M74 400c1-40 5-74 9-106" fill="none" stroke="#dcb3b1" strokeWidth="5" />
        <path d="M59 280c14-6 28-8 41-7v17c-14-1-26 1-38 6z" fill="#c98a90" />
      </svg>
      <div className="absolute inset-0">{children}</div>
    </div>
  );
}

/** Daylight through a window that is out of sight. */
export function WindowLight() {
  return (
    <svg
      viewBox="0 0 1000 700"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="room-light absolute inset-0 size-full"
    >
      <g fill="#fff3c4" transform="translate(215 40) skewX(-12)">
        <path d="M110 0h170v230H110zM300 0h170v230H300zM490 0h170v230H490z" />
        <path d="M110 250h170v250H110zM300 250h170v250H300zM490 250h170v250H490z" />
      </g>
    </svg>
  );
}
