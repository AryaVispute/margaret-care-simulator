"use client";

import { type FormEvent, type RefObject, useEffect, useEffectEvent, useRef, useState } from "react";
import type { SttResponse } from "@/app/api/stt/route";
import { MIN_RECORDING_MS } from "@/config/voice";
import { supportMessage } from "@/lib/ai/distress";
import type { Usage } from "@/lib/ai/generate";
import type { Line, SessionFeedback } from "@/lib/ai/schemas";
import type { FeedbackResponse } from "@/lib/ai/session";
import { type Behaviour, OPENING, START_TRUST } from "@/lib/ai/trust";
import type { Call } from "@/lib/data/record";
import type { TurnRecord } from "@/lib/voice/cost";
import { type ApiError, json, send, sendTurn } from "./api";
import { type Meter, Player } from "./player";
import { openMicrophone, record, type Recording } from "./recorder";
import type { EndedSession } from "./saved-session";

export type Phase = "start" | "ready" | "listening" | "thinking" | "speaking" | "stopped";

const MIC_HELP = {
  refused:
    "The microphone is blocked, so you can type instead. To talk, allow the microphone in your browser's settings for this page, then start again.",
  missing: "No microphone was found, so you can type instead. To talk, connect a microphone, then start again.",
};

const NOTHING_HEARD = { audioSeconds: 0, wordsPerMinute: null, stt: 0 };

/** One thing the student said, and what it did to Margaret's trust. */
export type TrustStep = { text: string; before: number; after: number };

/** Lets a talk button show that Space is being held. */
export type TalkControls = { begin: () => void; end: () => void };

/** What this session has used so far. Holds no words and no audio. */
type Ledger = { startedAt: number | null; ended: boolean; calls: Call[]; voiceTurns: number; textTurns: number };
const newLedger = (): Ledger => ({ startedAt: null, ended: false, calls: [], voiceTurns: 0, textTurns: 0 });

const STEPS: Record<string, "distress_check" | "margaret_reply" | "feedback"> = {
  distress: "distress_check", margaret: "margaret_reply", feedback: "feedback",
};
const aiCall = ({ task, model, inputTokens, outputTokens, ms }: Usage): Call =>
  ({ step: STEPS[task], model, inputTokens, outputTokens, ms });

/**
 * The whole voice session. Used by /practice and by the /dev/voice test page.
 * `onEnd` is told once about each session that ends, however it ends.
 */
export function useVoiceSession(talk?: RefObject<TalkControls | null>, onEnd?: (session: EndedSession) => void) {
  const [phase, setPhase] = useState<Phase>("start");
  const [history, setHistory] = useState<Line[]>([OPENING]);
  const [trust, setTrust] = useState(START_TRUST);
  const [noticed, setNoticed] = useState<Behaviour[]>([]);
  const [struggling, setStruggling] = useState(false);
  const [support, setSupport] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<SessionFeedback | null>(null);
  const [simpleFeedback, setSimpleFeedback] = useState(false);
  const [heard, setHeard] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [typing, setTyping] = useState(false);
  const [micReady, setMicReady] = useState(false);
  const [draft, setDraft] = useState("");
  const [accent, setAccent] = useState<string>("en");
  const [turns, setTurns] = useState<TurnRecord[]>([]);
  const [trustSteps, setTrustSteps] = useState<TrustStep[]>([]);

  // Sound and network work that outlives a render. Audio is never stored.
  const player = useRef<Player | null>(null);
  const mic = useRef<MediaStream | null>(null);
  const micMeter = useRef<Meter | null>(null);
  const recording = useRef<Recording | null>(null);
  const work = useRef<AbortController | null>(null);
  const ledger = useRef<Ledger>(newLedger());
  const feedbackFailed = useRef(false);

  const hasSpoken = history.some((l) => l.speaker === "student");
  const canTalk = micReady && (phase === "ready" || phase === "speaking");

  function speaker() {
    return (player.current ??= new Player((characters, ms) => {
      ledger.current.calls.push({ step: "text_to_speech", characters, ms });
    }));
  }

  function close(ended: EndedSession["ended"], result: SessionFeedback | null = null, used = ledger.current) {
    if (used.startedAt === null || used.ended) return;
    used.ended = true;
    let step = -1; // Margaret speaks first, before anything has changed her trust.
    const lines = history.map((l) => {
      if (l.speaker === "student") step++;
      const { before, after } = trustSteps[step] ?? { before: START_TRUST, after: START_TRUST };
      return { ...l, before: l.speaker === "student" ? before : after, after };
    });
    const { voiceTurns, textTurns } = used;
    onEnd?.({
      ended,
      seconds: (performance.now() - used.startedAt) / 1000,
      turns: trustSteps.length,
      input: voiceTurns && textTurns ? "mixed" : voiceTurns ? "voice" : textTurns ? "text" : null,
      trust,
      calls: [...used.calls],
      lines,
      feedback: result,
    });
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
    micMeter.current = null;
    setMicReady(false);
  }

  // Leaving the page ends the session. Next.js may keep the page for later, so it also starts afresh.
  const leave = useEffectEvent(() => restart());
  useEffect(() => () => leave(), []);

  const closing = useEffectEvent((e: PageTransitionEvent) => {
    if (!e.persisted) close("stopped");
  });
  useEffect(() => {
    const listener = (e: PageTransitionEvent) => closing(e);
    window.addEventListener("pagehide", listener);
    return () => window.removeEventListener("pagehide", listener);
  }, []);

  /**
   * Asks for the microphone once. The same stream is used for the whole session.
   * False means something else was chosen while the browser was asking.
   */
  async function openMic(): Promise<boolean> {
    speaker().unlock();
    if (mic.current) return true;
    work.current?.abort(); // "Type instead" also works while the browser is asking.
    const signal = (work.current = new AbortController()).signal;
    setNotice("Your browser is asking to use the microphone. Choose Allow.");
    const result = await openMicrophone();
    if (signal.aborted) {
      if (typeof result !== "string") result.getTracks().forEach((t) => t.stop());
      return false;
    }
    if (typeof result === "string") {
      setNotice(MIC_HELP[result]);
      setTyping(true);
      return true;
    }
    mic.current = result;
    micMeter.current = speaker().meter(result);
    setNotice(null);
    setMicReady(true);
    setTyping(false);
    return true;
  }

  function typeInstead() {
    if (phase === "start") work.current?.abort();
    setNotice(null);
    setTyping(true);
  }

  /** Margaret says hello. */
  async function begin() {
    speaker().unlock();
    ledger.current.startedAt = performance.now();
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
    return speaker().play(message, "trainer");
  }

  /** Needs no AI. The session is closed once the trainer's voice has loaded, so its cost is counted. */
  function askForHelp() {
    const used = ledger.current;
    void stopRolePlay(supportMessage(true)).then(() => close("stopped", null, used));
  }

  function press() {
    if (!canTalk || !mic.current) return false;
    speaker().unlock();
    speaker().stop();
    setNotice(null);
    recording.current = record(mic.current, () => {
      setNotice("That's one minute, so I've sent what you said so far.");
      void release();
    });
    if (recording.current) {
      setPhase("listening");
      return true;
    }
    closeMic();
    setNotice(MIC_HELP.missing);
    setTyping(true);
    setPhase("ready");
    return false;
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
      const heardIn = Math.round(performance.now() - released);
      ledger.current.calls.push({ step: "speech_to_text", audioSeconds: result.audioSeconds, ms: heardIn });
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

  /** Throws the recording away. Nothing is sent. */
  function cancelRecording() {
    if (!recording.current) return;
    recording.current.cancel();
    recording.current = null;
    setNotice("Recording thrown away. Nothing was sent.");
    setPhase("ready");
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
      ledger.current.calls.push(...data.usage.map(aiCall));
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
        close("distress");
        void stopRolePlay(data.message);
        return;
      }
      if (voice.audioSeconds) ledger.current.voiceTurns++;
      else ledger.current.textTurns++;
      setHeard(null);
      setHistory([...history, said, { speaker: "margaret", text: data.reply }]);
      setTrustSteps((t) => [...t, { text: message, before: trust, after: data.trust }]);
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
      ledger.current.calls.push(...data.usage.map(aiCall));
      close("completed", data.feedback);
    } catch (error) {
      if (signal.aborted) return;
      // Out of free feedback, or it has failed twice: show a simple summary instead of a dead end.
      if (feedbackFailed.current || (error as ApiError).problem === "limit") {
        setSimpleFeedback(true);
        finish();
        return;
      }
      feedbackFailed.current = true;
      setNotice((error as Error).message);
      setPhase("ready");
    }
  }

  /** Ends the session without asking for feedback. */
  function finish() {
    silence();
    closeMic();
    setHeard(null);
    setNotice(null);
    setPhase("stopped");
    close("completed");
  }

  function restart() {
    close("stopped"); // Does nothing if it has already ended.
    ledger.current = newLedger();
    silence();
    closeMic();
    setPhase("start");
    setHistory([OPENING]);
    setTrust(START_TRUST);
    setNoticed([]);
    setStruggling(false);
    setSupport(null);
    setFeedback(null);
    setSimpleFeedback(false);
    feedbackFailed.current = false;
    setHeard(null);
    setNotice(null);
    setTyping(false);
    setDraft("");
    setTurns([]);
    setTrustSteps([]);
  }

  // ---- Space bar ----

  const spaceDown = useEffectEvent((e: KeyboardEvent) => {
    if (e.code !== "Space") return;
    const target = e.target as HTMLElement;
    // Leave Space alone in the text box and on the other buttons.
    if (target.closest("input, select, button:not([data-talk])")) return;
    e.preventDefault();
    if (e.repeat) return;
    if (talk?.current) talk.current.begin();
    else press();
  });
  const letGo = useEffectEvent((e: Event) => {
    if (e instanceof KeyboardEvent && e.code !== "Space") return;
    if (recording.current) e.preventDefault();
    if (!talk?.current) void release();
    else if (e.type === "keyup") talk.current.end(); // It handles losing focus itself.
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

  return {
    phase, history, trust, noticed, struggling, support, feedback, simpleFeedback, heard, notice, typing, micReady, draft, accent,
    turns, trustSteps, hasSpoken, canTalk,
    setDraft, setAccent, openMic, typeInstead, begin, press, release, cancelRecording, sendTyped, endSession, finish,
    restart, stopRolePlay,
    askForHelp,
    playChime: () => speaker().chime(),
    /** How loud the student is, 0 to 1. */
    micLevel: () => micMeter.current?.() ?? 0,
    /** How loud Margaret is, 0 to 1. Null when the browser's own voice is speaking. */
    voiceLevel: () => player.current?.level() ?? null,
  };
}
