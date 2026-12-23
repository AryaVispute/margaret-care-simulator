"use client";

import { Mic } from "lucide-react";
import { useEffect, useRef } from "react";
import {
  FeedbackCard, Messages, StrugglingNote, SupportCard, TrustMeter,
} from "@/components/session-parts";
import { Button } from "@/components/ui/button";
import { ACCENTS } from "@/config/voice";
import { type Phase, useVoiceSession } from "@/lib/client/use-voice-session";
import { DevPanel } from "./dev-panel";

const PHASE_LABEL: Record<Phase, string> = {
  start: "Not started",
  ready: "Ready",
  listening: "Listening",
  thinking: "Thinking",
  speaking: "Margaret is speaking",
  stopped: "Stopped",
};

export function VoiceSession() {
  const session = useVoiceSession();
  const {
    phase, history, trust, noticed, struggling, support, feedback, heard, notice, typing, micReady, draft, accent,
    turns, hasSpoken, canTalk, setDraft, setAccent, press, release, sendTyped, endSession, restart,
  } = session;
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [history, heard, support, feedback, struggling]);

  async function start(withMic: boolean) {
    if (!withMic) session.typeInstead();
    else if (!(await session.openMic())) return;
    await session.begin();
  }

  const showForm = typing && phase !== "start" && phase !== "stopped";

  return (
    <main className="grid flex-1 lg:h-dvh lg:grid-cols-[1fr_22rem]">
      <section aria-label="Conversation" className="tiled-wall flex h-dvh flex-col">
        <div className="flex items-center justify-between gap-3 bg-background px-4 py-3 sm:px-10">
          <p role="status" data-phase={phase} className="text-lg font-bold text-primary">{PHASE_LABEL[phase]}</p>
          <Button
            className="h-11 bg-support px-4 text-base text-support-foreground hover:bg-support/85"
            onClick={() => session.askForHelp()}
          >
            Pause / I need help
          </Button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-10">
          <div className="mx-auto flex max-w-2xl flex-col gap-4 text-lg leading-snug">
            {phase === "start" ? (
              <div className="bg-background px-7 py-7 text-base leading-relaxed">
                <h1 className="text-3xl font-bold text-primary">Talk with Margaret</h1>
                <p className="mt-3">
                  Margaret needs to hear you, so your browser will ask to use the microphone. Your voice is turned
                  into text and is never saved.
                </p>
                <p className="mt-3">
                  Margaret is fictional. Please don&apos;t say real names or details, because your words go to
                  outside AI services.
                </p>
                <label className="mt-5 flex flex-wrap items-center gap-3">
                  Your accent
                  <select
                    className="h-11 rounded-lg border border-primary/50 bg-background px-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                    value={accent}
                    onChange={(e) => setAccent(e.target.value)}
                  >
                    {ACCENTS.map((a) => <option key={a.code} value={a.code}>{a.label}</option>)}
                  </select>
                </label>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Button className="h-11 px-5 text-base" onClick={() => start(true)}>Use my microphone</Button>
                  <Button variant="outline" className="h-11 px-5 text-base" onClick={() => start(false)}>
                    Type instead
                  </Button>
                </div>
                {notice && <p role="status" data-testid="notice" className="mt-5 font-bold">{notice}</p>}
              </div>
            ) : (
              <Messages
                lines={heard ? [...history, { speaker: "student", text: heard }] : history}
                thinking={phase === "thinking" && heard !== null}
              />
            )}
            {struggling && <StrugglingNote />}
            {support && <SupportCard message={support} />}
            {feedback && <FeedbackCard feedback={feedback} />}
            <div ref={end} />
          </div>
        </div>

        {phase !== "start" && (
          <div className="bg-background px-4 py-4 sm:px-10">
            <div className="mx-auto flex max-w-2xl flex-col items-center gap-3">
              {notice && <p role="alert" data-testid="notice" className="w-full text-base">{notice}</p>}
              {phase === "stopped" ? (
                <Button className="h-11 px-5 text-base" onClick={restart}>Start a new session</Button>
              ) : (
                <>
                  {micReady && (
                    <button
                      type="button"
                      data-talk
                      disabled={!canTalk && phase !== "listening"}
                      className={`flex min-h-20 w-full max-w-sm touch-none items-center justify-center gap-3 rounded-full px-8 text-xl font-bold outline-none select-none [-webkit-touch-callout:none] focus-visible:ring-4 focus-visible:ring-ring/50 disabled:opacity-50 ${
                        phase === "listening"
                          ? "bg-towel text-primary ring-8 ring-towel/40"
                          : "bg-primary text-primary-foreground"
                      }`}
                      onPointerDown={(e) => {
                        if (e.button !== 0) return;
                        e.currentTarget.setPointerCapture(e.pointerId);
                        press();
                      }}
                      onPointerUp={() => void release()}
                      onPointerCancel={() => void release()}
                      onContextMenu={(e) => e.preventDefault()}
                    >
                      <Mic aria-hidden="true" className="size-7" />
                      {phase === "listening" ? "Let go to send" : "Hold to talk"}
                    </button>
                  )}
                  {showForm && (
                    <form onSubmit={sendTyped} className="flex w-full gap-3">
                      <input
                        aria-label="What you say to Margaret"
                        placeholder="Say something to Margaret"
                        className="h-11 min-w-0 flex-1 rounded-lg border border-primary/50 px-4 text-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                        maxLength={1500}
                        autoComplete="off"
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                      />
                      <Button
                        type="submit"
                        className="h-11 px-5 text-base"
                        disabled={!draft.trim() || (phase !== "ready" && phase !== "speaking")}
                      >
                        Send
                      </Button>
                    </form>
                  )}
                  <div className="flex w-full flex-wrap items-center justify-center gap-x-5 gap-y-2 text-base">
                    {micReady && <span className="hidden text-muted-foreground sm:inline">You can also hold the Space bar.</span>}
                    {!typing && (
                      <Button variant="link" className="h-11 px-1 text-base" onClick={() => session.typeInstead()}>
                        Type instead
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      className="h-11 px-5 text-base"
                      disabled={!hasSpoken || (phase !== "ready" && phase !== "speaking")}
                      onClick={endSession}
                    >
                      End session
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </section>

      <aside className="flex flex-col gap-8 px-6 py-8 lg:overflow-y-auto">
        <TrustMeter trust={trust} noticed={noticed} />
        <DevPanel turns={turns} />
      </aside>
    </main>
  );
}
