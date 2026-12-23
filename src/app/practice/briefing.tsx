"use client";

import { Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Stepper, { Step } from "@/components/library/stepper";
import { Button } from "@/components/ui/button";
import { ACCENTS } from "@/config/voice";
import type { Session } from "./practice";

type Props = {
  session: Session;
  keepTranscript: boolean;
  onKeepTranscript: (keep: boolean) => void;
  onReady: () => void;
};

export function Briefing({ session, keepTranscript, onKeepTranscript, onReady }: Props) {
  const [step, setStep] = useState(1);
  const canStart = session.micReady || session.typing;

  return (
    <main className="flex flex-1 flex-col items-center bg-accent px-4 py-10 sm:py-16">
      <h1 tabIndex={-1} className="text-center text-4xl font-bold tracking-tight text-primary outline-none sm:text-5xl">
        Before you start
      </h1>
      <p className="mt-3 max-w-[48ch] text-center text-lg">You can stop at any time. You don&apos;t have to give a reason.</p>
      <div className="mt-8 w-full max-w-2xl rounded-xs bg-background p-5 shadow-paper sm:mt-10 sm:p-10">
        <Stepper
          step={step}
          onStepChange={setStep}
          onFinalStepCompleted={onReady}
          linear
          transition="fade"
          width="100%"
          radius={12}
          nextButtonText="Next"
          completeButtonText="Meet Margaret"
          nextButtonProps={{ disabled: step === 3 && !canStart }}
        >
          <Step title="Care note"><CareNote /></Step>
          <Step title="Your goal"><Goal /></Step>
          <Step title="Sound check">
            <SoundCheck session={session} />
            <SaveChoice checked={keepTranscript} onChange={onKeepTranscript} />
          </Step>
        </Stepper>
      </div>
    </main>
  );
}

function CareNote() {
  const facts = [
    ["About her", "Retired dressmaker. Widowed. Her daughter Susan visits on Sundays."],
    ["Health", "Mild memory loss. She can lose track of the day and of recent things."],
    ["She likes", "Strong tea, her roses and the radio."],
    ["Today", "She hasn't had a shower for a few days. You are visiting her room to offer one."],
  ];
  return (
    <>
      <h2 className="text-3xl font-bold text-primary">Margaret, 82</h2>
      <dl className="mt-4 space-y-3 text-lg leading-relaxed">
        {facts.map(([label, text]) => (
          <div key={label} className="sm:grid sm:grid-cols-[7rem_1fr]">
            <dt className="font-bold">{label}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 leading-relaxed text-muted-foreground">
        Margaret is fictional. Please don&apos;t share real names or personal details, because your words go to
        outside AI services.
      </p>
    </>
  );
}

function Goal() {
  return (
    <>
      <h2 className="text-3xl leading-tight font-bold text-balance text-primary">
        Support Margaret with respect. She has the right to say no.
      </h2>
      <p className="mt-5 text-lg leading-relaxed">
        Talk with her as you would in her own room. There is no time limit and no script.
      </p>
      <p className="mt-3 text-lg leading-relaxed">
        If this feels too hard, press <strong>Pause / I need help</strong>. It is always at the top of the screen.
      </p>
    </>
  );
}

function SoundCheck({ session }: { session: Session }) {
  const { micReady, typing, notice, accent } = session;
  return (
    <>
      <h2 className="text-3xl font-bold text-primary">Check your sound</h2>
      <p className="mt-3 text-lg leading-relaxed">Your voice is turned into text. The recording is never saved.</p>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        {micReady ? (
          <p className="flex h-12 items-center gap-2 pr-3 text-lg font-bold text-primary">
            <Check aria-hidden="true" className="size-5" /> Microphone is on
          </p>
        ) : (
          <Button className="h-12 px-5 text-lg" onClick={() => void session.openMic()}>Turn on my microphone</Button>
        )}
        <Button variant="outline" className="h-12 px-5 text-lg" onClick={session.playChime}>Play a test sound</Button>
      </div>

      {micReady && <MicLevel getLevel={session.micLevel} />}
      {notice && <p role="status" data-testid="notice" className="mt-4 text-lg font-bold">{notice}</p>}

      {micReady ? (
        <label className="mt-5 flex flex-wrap items-center gap-3 text-lg">
          Your accent
          <select
            className="h-12 rounded-lg border border-primary/50 bg-background px-3 outline-none hover:border-primary focus-visible:ring-3 focus-visible:ring-ring"
            value={accent}
            onChange={(e) => session.setAccent(e.target.value)}
          >
            {ACCENTS.map((a) => <option key={a.code} value={a.code}>{a.label}</option>)}
          </select>
        </label>
      ) : typing ? (
        <p className="mt-5 text-lg">You&apos;ll type what you want to say. Margaret will still speak.</p>
      ) : (
        <p className="mt-5 text-lg">
          Prefer not to talk?{" "}
          <button
            type="button"
            className="min-h-11 rounded-sm font-bold text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary outline-none focus-visible:ring-3 focus-visible:ring-ring"
            onClick={session.typeInstead}
          >
            Type instead
          </button>
        </p>
      )}
    </>
  );
}

function SaveChoice({ checked, onChange }: { checked: boolean; onChange: (keep: boolean) => void }) {
  return (
    <div className="mt-7 border-t border-border pt-5">
      <label className="flex min-h-11 cursor-pointer items-start gap-3 text-lg leading-snug">
        <input
          type="checkbox"
          aria-describedby="save-note"
          className="mt-0.5 size-6 shrink-0 accent-primary outline-none focus-visible:ring-3 focus-visible:ring-ring"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
        />
        Save an anonymous transcript to help improve this tool
      </label>
      <p id="save-note" className="mt-2 pl-9 leading-relaxed text-muted-foreground">
        This is optional. We remove names and contact details first, but that isn&apos;t perfect. Without it, we save
        only scores and session numbers, such as length. Everything is deleted after 30 days.
      </p>
    </div>
  );
}

function MicLevel({ getLevel }: { getLevel: () => number }) {
  const bar = useRef<HTMLDivElement>(null);
  const [heard, setHeard] = useState(false);
  const read = useRef(getLevel);
  useEffect(() => {
    read.current = getLevel;
  });
  useEffect(() => {
    let frame = 0;
    const draw = () => {
      const level = read.current();
      if (bar.current) bar.current.style.transform = `scaleX(${level})`;
      if (level > 0.12) setHeard(true);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <div className="mt-5">
      <p role="status" className="text-lg">{heard ? "I can hear you." : "Say hello to test it."}</p>
      <div aria-hidden="true" className="mt-2 h-3 overflow-hidden rounded-full bg-accent">
        <div ref={bar} className="h-full origin-left scale-x-0 bg-primary" />
      </div>
    </div>
  );
}
