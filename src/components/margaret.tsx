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
  className?: string;
};

/** Margaret in her armchair, from the shoulders up. */
export function Margaret({ phase = "ready", mood = "unsure", getLevel, className = "" }: MargaretProps) {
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
      </div>
    </div>
  );
}

/** Her room. The window light on the wall follows her mood. */
export function Room({ mood = "unsure", className = "", children }: { mood?: Mood; className?: string; children: ReactNode }) {
  return (
    <div className={`room relative overflow-hidden ${className}`} data-mood={mood}>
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
      <div className="absolute inset-0">{children}</div>
    </div>
  );
}
