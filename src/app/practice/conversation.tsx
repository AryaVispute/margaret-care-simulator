"use client";

import { Keyboard, MessageSquareText, X } from "lucide-react";
import { type RefObject, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Aura } from "@/components/library/aura";
import VoicePill from "@/components/library/voice-pill";
import { Margaret, MOOD_WORDS, Room } from "@/components/margaret";
import { Messages, StrugglingNote } from "@/components/session-parts";
import { Button } from "@/components/ui/button";
import { MAX_MESSAGE_CHARACTERS } from "@/config/limits";
import { moodFor } from "@/lib/ai/trust";
import type { Phase, TalkControls } from "@/lib/client/use-voice-session";
import type { Session } from "./practice";

const PHASE_WORDS: Record<Phase, string> = {
  start: "Getting ready",
  ready: "Your turn",
  listening: "Listening to you",
  thinking: "Margaret is thinking",
  speaking: "Margaret is speaking",
  stopped: "Stopped",
};

/** Shawl rose, butter and sage, a little deeper so they show on her pale wall. */
const AURA_COLOURS = ["#e88fa0", "#f2cf73", "#f3bfc6", "#8fb983", "#e88fa0", "#f2dc9a"];

const WIDE = "(min-width: 640px)";
function useWide() {
  return useSyncExternalStore(
    (changed) => {
      const query = matchMedia(WIDE);
      query.addEventListener("change", changed);
      return () => query.removeEventListener("change", changed);
    },
    () => matchMedia(WIDE).matches,
    () => true,
  );
}

type Props = { session: Session; talk: RefObject<TalkControls | null>; onEnd: () => void };

export function Conversation({ session, talk, onEnd }: Props) {
  const { phase, history, trust, heard, notice, typing, micReady, struggling, draft } = session;
  const [showTranscript, setShowTranscript] = useState(false);
  const [ending, setEnding] = useState(false);
  const wide = useWide();
  const mood = moodFor(trust);
  const free = phase === "ready" || phase === "speaking";
  const said = history.findLast((l) => l.speaker === "student")?.text;
  const margaretSaid = history.findLast((l) => l.speaker === "margaret")!.text;
  const writing = ending && phase === "thinking";

  // Lit while the student talks, a faint slow glow while waiting, and dark while Margaret speaks.
  const waiting = phase === "thinking" && !writing;

  return (
    <main className="relative flex h-dvh flex-col overflow-hidden">
      <h1 tabIndex={-1} className="sr-only">Talking with Margaret</h1>

      <header className="flex items-center justify-between gap-3 px-4 py-2 sm:px-8">
        <p role="status" data-phase={phase} className="text-lg leading-tight font-bold text-primary">
          {writing ? "Writing your feedback" : PHASE_WORDS[phase]}
        </p>
        <Button
          className="h-12 bg-support px-4 text-base text-support-foreground shadow-none hover:bg-support/85 hover:shadow-none focus-visible:ring-support sm:px-6 sm:text-lg"
          onClick={session.askForHelp}
        >
          Pause / I need help
        </Button>
      </header>

      <div className="relative flex min-h-0 flex-1">
        <section aria-label="Margaret" className="relative min-w-0 flex-1 overflow-hidden">
          <Room mood={mood} className="size-full">
            <div className="flex size-full items-end justify-center">
              <Margaret phase={phase} mood={mood} getLevel={session.voiceLevel} table="wide" className="h-[92%] max-w-full" />
            </div>
          </Room>
          <Aura
            active={phase === "listening" || waiting}
            sound={false}
            colors={AURA_COLOURS}
            spread={wide ? 52 : 30}
            speed={waiting ? 0.03 : 0.1}
            zIndex={1}
            style={{ position: "absolute", ...(waiting && { opacity: 0.4 }) }}
          />
          <p
            data-testid="mood"
            className="absolute bottom-3 left-1/2 z-2 w-max max-w-[92%] -translate-x-1/2 rounded-sm bg-background px-4 py-1.5 text-base shadow-paper sm:left-8 sm:bottom-6 sm:translate-x-0 sm:text-lg"
          >
            {MOOD_WORDS[mood]}
          </p>
        </section>

        {showTranscript && (
          <Transcript
            session={session}
            onClose={() => setShowTranscript(false)}
          />
        )}
      </div>

      {/* One sheet of paper: what was said, then how to answer. */}
      <div className="relative z-2 grid gap-x-10 gap-y-2 border-t border-border bg-background px-4 pt-3 pb-3 sm:px-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:pt-4">
        <div
          tabIndex={0}
          role="region"
          aria-label="Captions"
          className="max-h-[26dvh] overflow-y-auto rounded-sm text-center outline-none focus-visible:ring-3 focus-visible:ring-ring lg:text-left"
        >
          {(heard ?? said) && (
            <p className="mx-auto max-w-[70ch] text-base text-muted-foreground lg:mx-0" data-testid="you-said">
              You said: “{heard ?? said}”
            </p>
          )}
          <p
            aria-live="polite"
            data-testid="caption"
            className="mx-auto mt-1 max-w-[40ch] text-2xl leading-snug font-medium text-balance text-primary lg:mx-0 lg:text-3xl lg:leading-snug"
          >
            {heard ? "…" : margaretSaid}
          </p>
          {struggling && <div className="mx-auto mt-3 max-w-2xl text-left lg:mx-0"><StrugglingNote /></div>}
        </div>

        <div className="flex flex-col items-center gap-2 lg:w-96">
          {notice && <p role="alert" data-testid="notice" className="max-w-[60ch] text-center text-base font-bold">{notice}</p>}

          {micReady && (
            <div className="flex flex-col items-center gap-1.5">
              <VoicePill
                mode="hold"
                size={72}
                controls={talk}
                getLevel={session.micLevel}
                waveform={wide}
                ariaLabel="Hold to talk"
                accentColor="var(--primary)"
                iconColor="var(--primary-foreground)"
                background={phase === "listening" ? "var(--towel)" : "var(--primary)"}
                disabled={!session.canTalk && phase !== "listening"}
                onStart={session.press}
                onStop={({ reason }) => {
                  if (reason === "release" || reason === "key" || reason === "tap") void session.release();
                  else if (reason !== "unmount" && reason !== "disabled") session.cancelRecording();
                }}
              />
              <p className="text-center text-base">
                {phase === "listening" ? (
                  "Let go to send. Slide left to cancel."
                ) : (
                  <>Hold to talk<span className="hidden sm:inline">, or hold the Space bar</span></>
                )}
              </p>
            </div>
          )}

          {typing && (
            <form onSubmit={session.sendTyped} className="flex w-full max-w-2xl gap-3">
              <input
                aria-label="What you say to Margaret"
                placeholder="Say something to Margaret"
                className="h-12 min-w-0 flex-1 rounded-lg border border-primary/60 bg-background px-4 text-lg transition-colors outline-none hover:border-primary focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/60 motion-reduce:transition-none"
                maxLength={MAX_MESSAGE_CHARACTERS}
                autoComplete="off"
                value={draft}
                onChange={(e) => session.setDraft(e.target.value)}
              />
              <Button type="submit" className="h-12 px-5 text-lg" disabled={!draft.trim() || !free}>Send</Button>
            </form>
          )}

          <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-2">
            {!typing && (
              <Button variant="ghost" className="h-11 px-2 text-base sm:px-3" onClick={session.typeInstead}>
                <Keyboard aria-hidden="true" className="size-5" /> Type
              </Button>
            )}
            <Button
              variant="ghost"
              className="h-11 px-2 text-base sm:px-3"
              aria-expanded={showTranscript}
              onClick={() => setShowTranscript((s) => !s)}
            >
              <MessageSquareText aria-hidden="true" className="size-5" /> Transcript
            </Button>
            <Button
              variant="outline"
              className="h-11 px-3 text-base sm:px-4"
              disabled={!free}
              onClick={() => {
                setEnding(true);
                onEnd();
              }}
            >
              End session
            </Button>
          </div>
        </div>
      </div>
    </main>
  );
}

function Transcript({ session, onClose }: { session: Session; onClose: () => void }) {
  const end = useRef<HTMLDivElement>(null);
  const { history, heard } = session;
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [history, heard]);

  return (
    <aside
      aria-label="Transcript"
      className="tiled-wall absolute inset-0 z-10 flex flex-col lg:static lg:w-96 lg:shrink-0"
    >
      <div className="flex items-center justify-between bg-background px-4 py-1">
        <h2 className="text-lg font-bold text-primary">Transcript</h2>
        <Button variant="ghost" className="size-11" aria-label="Close transcript" onClick={onClose}>
          <X aria-hidden="true" className="size-5" />
        </Button>
      </div>
      <div
        tabIndex={0}
        role="region"
        aria-label="Everything said so far"
        className="relative flex-1 overflow-y-auto p-4 text-lg leading-snug outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset"
      >
        <Messages lines={heard ? [...history, { speaker: "student", text: heard }] : history} thinking={false} />
        <div ref={end} />
      </div>
    </aside>
  );
}
