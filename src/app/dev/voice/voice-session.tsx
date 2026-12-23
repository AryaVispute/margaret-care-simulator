"use client";

import { Mic } from "lucide-react";
import { type FormEvent, useEffect, useEffectEvent, useRef, useState } from "react";
import {
  FeedbackCard, Messages, OPENING, StrugglingNote, SupportCard, TrustMeter,
} from "@/components/session-parts";
import { Button } from "@/components/ui/button";
import { ACCENTS, MIN_RECORDING_MS } from "@/config/voice";
import { supportMessage } from "@/lib/ai/distress";
import type { Line, SessionFeedback } from "@/lib/ai/schemas";
import type { FeedbackResponse } from "@/lib/ai/session";
import { type Behaviour, START_TRUST } from "@/lib/ai/trust";
import type { SttResponse } from "@/app/api/stt/route";
import { json, send, sendTurn } from "@/lib/client/api";
import { Player } from "@/lib/client/player";
import { openMicrophone, record, type Recording } from "@/lib/client/recorder";
import type { TurnRecord } from "@/lib/voice/cost";
import { DevPanel } from "./dev-panel";

type Phase = "start" | "ready" | "listening" | "thinking" | "speaking" | "stopped";

const PHASE_LABEL: Record<Phase, string> = {
  start: "Not started",
  ready: "Ready",
  listening: "Listening",
  thinking: "Thinking",
  speaking: "Margaret is speaking",
  stopped: "Stopped",
};

const MIC_HELP = {
  refused:
    "The microphone is blocked, so you can type instead. To talk, allow the microphone in your browser's settings for this page, then start again.",
  missing: "No microphone was found, so you can type instead. To talk, connect a microphone, then start again.",
};

const NOTHING_HEARD = { audioSeconds: 0, wordsPerMinute: null, stt: 0 };

export function VoiceSession() {
  const [phase, setPhase] = useState<Phase>("start");
  const [history, setHistory] = useState<Line[]>([OPENING]);
  const [trust, setTrust] = useState(START_TRUST);
  const [noticed, setNoticed] = useState<Behaviour[]>([]);
  const [struggling, setStruggling] = useState(false);
  const [support, setSupport] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<SessionFeedback | null>(null);
  const [heard, setHeard] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [typing, setTyping] = useState(false);
  const [micReady, setMicReady] = useState(false);
  const [draft, setDraft] = useState("");
  const [accent, setAccent] = useState<string>("en");
  const [turns, setTurns] = useState<TurnRecord[]>([]);

  // Sound and network work that outlives a render. Audio is never stored.
  const player = useRef<Player | null>(null);
  const mic = useRef<MediaStream | null>(null);
  const recording = useRef<Recording | null>(null);
  const work = useRef<AbortController | null>(null);
  const end = useRef<HTMLDivElement>(null);

  const hasSpoken = history.some((l) => l.speaker === "student");
  const canTalk = micReady && (phase === "ready" || phase === "speaking");

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [history, heard, support, feedback, struggling]);

  function speaker() {
    return (player.current ??= new Player());
  }

  /** Stops every sound, recording and request. */
  function silence() {
    work.current?.abort();
    recording.current?.cancel();
    recording.current = null;
    speaker().stop();
  }

  function closeMic() {
    mic.current?.getTracks().forEach((t) => t.stop());
    mic.current = null;
    setMicReady(false);
  }

  useEffect(
    () => () => {
      work.current?.abort();
      recording.current?.cancel();
      player.current?.stop();
      mic.current?.getTracks().forEach((t) => t.stop());
    },
    [],
  );

  async function start(withMic: boolean) {
    speaker().unlock();
    work.current?.abort(); // "Type instead" also works while the browser is asking.
    const signal = (work.current = new AbortController()).signal;
    setNotice(null);
    if (withMic) {
      setNotice("Your browser is asking to use the microphone. Choose Allow.");
      const result = await openMicrophone();
      if (signal.aborted) {
        // The help button was pressed while the browser was asking.
        if (typeof result !== "string") result.getTracks().forEach((t) => t.stop());
        return;
      }
      if (typeof result === "string") {
        setNotice(MIC_HELP[result]);
        setTyping(true);
      } else {
        setNotice(null);
        mic.current = result;
        setMicReady(true);
        setTyping(false);
      }
    } else {
      setTyping(true);
    }
    await sayAsMargaret(OPENING.text);
  }

  async function sayAsMargaret(text: string) {
    const playback = await speaker().play(text, "margaret");
    if (!playback) return null; // Stopped before it began.
    setPhase("speaking");
    // Only go back to ready if nothing else has happened since.
    void playback.ended.then(() => setPhase((p) => (p === "speaking" ? "ready" : p)));
    return playback;
  }

  /** Used for distress and for the help button. The words appear before the voice loads. */
  function stopRolePlay(message: string) {
    silence();
    closeMic();
    setHeard(null);
    setNotice(null);
    setStruggling(false);
    setFeedback(null);
    setSupport(message);
    setPhase("stopped");
    void speaker().play(message, "trainer");
  }

  function press() {
    if (!canTalk || !mic.current) return;
    speaker().unlock();
    speaker().stop();
    setNotice(null);
    recording.current = record(mic.current, () => {
      setNotice("That's one minute, so I've sent what you said so far.");
      void release();
    });
    if (recording.current) return setPhase("listening");
    closeMic();
    setNotice(MIC_HELP.missing);
    setTyping(true);
    setPhase("ready");
  }

  async function release() {
    const current = recording.current;
    if (!current) return;
    recording.current = null;
    const released = performance.now();
    const signal = (work.current = new AbortController()).signal;
    const { audio, ms } = await current.stop();
    if (signal.aborted) return;
    if (ms < MIN_RECORDING_MS) {
      setNotice("That was too short. Hold the button the whole time you're talking.");
      setPhase("ready");
      return;
    }
    setPhase("thinking");
    try {
      const res = await send(
        `/api/stt?language=${accent}`,
        { headers: { "Content-Type": audio.type || "audio/webm" }, body: audio },
        signal,
      );
      const result: SttResponse = await res.json();
      if (!result.clear) {
        setNotice(
          result.text
            ? `I heard “${result.text}”, but I'm not sure that's right. Please say it again.`
            : "I didn't hear any words. Please say it again.",
        );
        setPhase("ready");
        return;
      }
      await takeTurn(result.text, signal, released, { ...result, stt: performance.now() - released });
    } catch (error) {
      if (signal.aborted) return;
      setNotice(`${(error as Error).message} You can also type what you want to say.`);
      setTyping(true);
      setPhase("ready");
    }
  }

  async function takeTurn(
    message: string,
    signal: AbortSignal,
    started: number,
    voice: { audioSeconds: number; wordsPerMinute: number | null; stt: number },
  ) {
    setHeard(message);
    try {
      const data = await sendTurn({ history, message, trust, wordsPerMinute: voice.wordsPerMinute }, signal);
      if (signal.aborted) return;
      const time = (task: string) => data.usage.find((u) => u.task === task)?.ms ?? 0;
      const said: Line = { speaker: "student", text: message };
      const turn: TurnRecord = {
        audioSeconds: voice.audioSeconds,
        wordsPerMinute: voice.wordsPerMinute,
        ttsCharacters: 0,
        voice: "text only",
        usage: data.usage,
        ms: { stt: voice.stt, distress: time("distress"), margaret: time("margaret"), tts: 0, total: 0 },
      };
      if (data.type === "support") {
        setHistory([...history, said]);
        setTurns((t) => [...t, { ...turn, ms: { ...turn.ms, total: performance.now() - started } }]);
        stopRolePlay(data.message);
        return;
      }
      setHeard(null);
      setHistory([...history, said, { speaker: "margaret", text: data.reply }]);
      setTrust(data.trust);
      setNoticed(data.behaviours);
      setStruggling(data.struggling);
      const asked = performance.now();
      const playback = await sayAsMargaret(data.reply);
      const now = performance.now();
      setTurns((t) => [
        ...t,
        {
          ...turn,
          ttsCharacters: playback?.characters ?? 0,
          voice: playback?.voice ?? "text only",
          ms: { ...turn.ms, tts: now - asked, total: now - started },
        },
      ]);
    } catch (error) {
      if (signal.aborted) return;
      // Keep the student's words so nothing has to be said twice.
      setHeard(null);
      setDraft(message);
      setTyping(true);
      setNotice((error as Error).message);
      setPhase("ready");
    }
  }

  async function sendTyped(event: FormEvent) {
    event.preventDefault();
    const message = draft.trim();
    if (!message || (phase !== "ready" && phase !== "speaking")) return;
    speaker().unlock();
    speaker().stop();
    setNotice(null);
    setDraft("");
    setPhase("thinking");
    work.current = new AbortController();
    await takeTurn(message, work.current.signal, performance.now(), NOTHING_HEARD);
  }

  async function endSession() {
    speaker().stop();
    setNotice(null);
    setPhase("thinking");
    const signal = (work.current = new AbortController()).signal;
    try {
      const data: FeedbackResponse = await (await send("/api/feedback", json({ history }), signal)).json();
      if (signal.aborted) return;
      closeMic();
      setStruggling(false);
      setFeedback(data.feedback);
      setPhase("stopped");
    } catch (error) {
      if (signal.aborted) return;
      setNotice((error as Error).message);
      setPhase("ready");
    }
  }

  function restart() {
    silence();
    closeMic();
    setPhase("start");
    setHistory([OPENING]);
    setTrust(START_TRUST);
    setNoticed([]);
    setStruggling(false);
    setSupport(null);
    setFeedback(null);
    setHeard(null);
    setNotice(null);
    setTyping(false);
    setDraft("");
    setTurns([]);
  }

  // ---- Space bar ----

  const spaceDown = useEffectEvent((e: KeyboardEvent) => {
    if (e.code !== "Space") return;
    const target = e.target as HTMLElement;
    // Leave Space alone in the text box and on the other buttons.
    if (target.closest("input, select, button:not([data-talk])")) return;
    e.preventDefault();
    if (!e.repeat) press();
  });
  const letGo = useEffectEvent((e: Event) => {
    if (e instanceof KeyboardEvent && e.code !== "Space") return;
    if (recording.current) e.preventDefault();
    void release();
  });
  useEffect(() => {
    const down = (e: KeyboardEvent) => spaceDown(e);
    const up = (e: Event) => letGo(e);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", up);
    };
  }, []);

  const showForm = typing && phase !== "start" && phase !== "stopped";

  return (
    <main className="grid flex-1 lg:h-dvh lg:grid-cols-[1fr_22rem]">
      <section aria-label="Conversation" className="tiled-wall flex h-dvh flex-col">
        <div className="flex items-center justify-between gap-3 bg-background px-4 py-3 sm:px-10">
          <p role="status" data-phase={phase} className="text-lg font-bold text-primary">{PHASE_LABEL[phase]}</p>
          <Button
            className="h-11 bg-support px-4 text-base text-support-foreground hover:bg-support/85"
            onClick={() => stopRolePlay(supportMessage(true))}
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
                        maxLength={2000}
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
                      <Button variant="link" className="h-11 px-1 text-base" onClick={() => setTyping(true)}>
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
