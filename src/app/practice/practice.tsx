"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Line } from "@/lib/ai/schemas";
import { type TalkControls, useVoiceSession } from "@/lib/client/use-voice-session";
import { Briefing } from "./briefing";
import { Conversation } from "./conversation";
import { Feedback } from "./feedback";
import { Trainer } from "./trainer";

export type Session = ReturnType<typeof useVoiceSession>;

const TITLES = {
  briefing: "Before you start",
  conversation: "Talking with Margaret",
  trainer: "Role-play stopped",
  feedback: "Your feedback",
};

/** Fewer turns or words than this would not be fair to score. */
const MIN_TURNS = 2;
const MIN_WORDS = 15;

function tooShort(history: Line[]) {
  const said = history.filter((l) => l.speaker === "student");
  return said.length < MIN_TURNS || said.flatMap((l) => l.text.split(/\s+/)).length < MIN_WORDS;
}

/** Everything stays in this page's memory. Nothing is saved. */
export function Practice() {
  const talk = useRef<TalkControls | null>(null);
  const session = useVoiceSession(talk);
  const [started, setStarted] = useState(false);
  const router = useRouter();

  // Next.js keeps this page alive after the student leaves, so make sure it opens at the briefing.
  useEffect(() => () => setStarted(false), []);

  const stage = session.support
    ? "trainer"
    : started
      ? session.phase === "stopped"
        ? "feedback"
        : "conversation"
      : "briefing";
  const live = stage === "conversation";

  // Each screen gets its own title, and keyboard focus starts at its heading.
  const lastStage = useRef(stage);
  useEffect(() => {
    document.title = `${TITLES[stage]} | Margaret Care Simulator`;
    if (lastStage.current === stage) return;
    lastStage.current = stage;
    window.scrollTo(0, 0);
    document.querySelector<HTMLElement>("h1[tabindex]")?.focus();
  }, [stage]);

  // Warn before a reload, a closed tab or the Back button ends a session.
  const leave = useEffectEvent(() => router.push("/"));
  useEffect(() => {
    if (!live) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    const back = () => {
      if (window.confirm("Leave this practice? Your conversation will be lost.")) leave();
      else window.history.pushState(null, "");
    };
    window.history.pushState(null, "");
    window.addEventListener("beforeunload", warn);
    window.addEventListener("popstate", back);
    return () => {
      window.removeEventListener("beforeunload", warn);
      window.removeEventListener("popstate", back);
    };
  }, [live]);

  function begin() {
    setStarted(true);
    void session.begin();
  }

  function again() {
    session.restart();
    setStarted(false);
  }

  if (stage === "trainer") {
    return (
      <Trainer
        message={session.support!}
        onFinish={() => router.push("/")}
        onAgain={again}
      />
    );
  }
  if (stage === "briefing") return <Briefing session={session} onReady={begin} />;
  if (stage === "feedback") {
    return <Feedback feedback={session.feedback} steps={session.trustSteps} onAgain={again} />;
  }
  return (
    <Conversation
      session={session}
      talk={talk}
      onEnd={() => (tooShort(session.history) ? session.finish() : void session.endSession())}
    />
  );
}
