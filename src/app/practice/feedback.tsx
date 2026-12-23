import { cn } from "cn";
import Link from "next/link";
import type { ReactNode } from "react";
import { Margaret, Room } from "@/components/margaret";
import { Button, buttonVariants } from "@/components/ui/button";
import type { SessionFeedback } from "@/lib/ai/schemas";
import type { SavedKey } from "@/lib/client/saved-session";
import type { TrustStep } from "@/lib/client/use-voice-session";
import { SavedData } from "./saved-data";
import { TrustChart } from "./trust-chart";

const AREAS = [
  ["communication", "Communication"],
  ["consent", "Consent"],
  ["dignity", "Dignity"],
] as const;

type Props = {
  feedback: SessionFeedback | null;
  /** The AI could not write feedback, so show what the session itself recorded. */
  simple: boolean;
  steps: TrustStep[];
  /** Null until something has been saved. */
  saved: (SavedKey & { withTranscript: boolean }) | null;
  onAgain: () => void;
};

export function Feedback({ feedback, simple, steps, saved, onAgain }: Props) {
  const savedData = saved && <SavedData key={saved.id} saved={saved} scored={feedback !== null} withTranscript={saved.withTranscript} />;
  if (simple && steps.length > 0) {
    return (
      <Letter
        title="Your feedback"
        after={<><Actions onAgain={onAgain} print />{savedData}</>}
        intro={
          <span data-testid="simple-note">
            The AI feedback isn&apos;t available right now, so this is a simple summary without scores. You did the
            practice, and that counts.
          </span>
        }
      >
        <SimpleSummary steps={steps} />
        <div className="mt-14"><TrustChart steps={steps} /></div>
      </Letter>
    );
  }
  if (!feedback) {
    return (
      <Letter
        title="There isn't enough to score"
        after={<><Actions onAgain={onAgain} />{savedData}</>}
        intro="That was a very short talk, so a score wouldn't be fair. Try saying a few things to Margaret next time."
      />
    );
  }

  return (
    <Letter
      title="Your feedback"
      after={<><Actions onAgain={onAgain} print />{savedData}</>}
      intro="This is practice feedback made by AI. It can be wrong, and it is not a formal assessment."
    >
      <Advice wentWell={feedback.wentWell} tryNext={feedback.tryNext} />

      <section aria-labelledby="areas" className="mt-14">
        <h2 id="areas" className="text-2xl font-bold text-primary">Three areas</h2>
        <p className="mt-1 text-lg">Margaret can always say no. Whether she showered doesn&apos;t change your scores.</p>
        <div className="mt-6 divide-y divide-border border-y border-border">
          {AREAS.map(([key, name]) => (
            <div key={key} data-testid={`feedback-${key}`} className="break-inside-avoid py-7">
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
                <h3 className="text-2xl font-bold">{name}</h3>
                <div className="flex items-center gap-4">
                  <SewnButtons score={feedback[key].score} />
                  <p className="text-lg whitespace-nowrap">
                    <span className="text-4xl leading-none font-bold text-primary tabular-nums">{feedback[key].score}</span> out of 5
                  </p>
                </div>
              </div>
              <p className="mt-4 max-w-[60ch] text-lg leading-relaxed">You said: “{feedback[key].quote}”</p>
              <p className="mt-2 max-w-[60ch] text-lg leading-relaxed"><strong>Tip:</strong> {feedback[key].tip}</p>
            </div>
          ))}
        </div>
      </section>

      {steps.length > 0 && <div className="mt-14"><TrustChart steps={steps} /></div>}
    </Letter>
  );
}

/** A sheet of writing paper with Margaret's portrait as the stamp. It prints as a plain page. */
function Letter({ title, intro, after, children }: { title: string; intro: ReactNode; after: ReactNode; children?: ReactNode }) {
  return (
    <main className="flex flex-1 flex-col items-center bg-accent px-3 py-6 sm:px-6 sm:py-14 print:block print:bg-transparent print:p-0">
      <div className="w-full max-w-[52rem] rounded-xs bg-background px-5 py-8 shadow-paper sm:px-14 sm:py-14 print:max-w-none print:p-0 print:shadow-none">
        <div className="grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-4 sm:items-start sm:gap-x-10">
          <h1 tabIndex={-1} className="col-start-1 row-start-1 text-4xl leading-tight font-bold tracking-tight text-balance text-primary outline-none sm:pt-2 sm:text-5xl">{title}</h1>
          <p className="col-span-2 col-start-1 row-start-2 max-w-[48ch] text-lg leading-relaxed text-muted-foreground sm:col-span-1">{intro}</p>
          <div className="col-start-2 row-start-1 h-28 w-24 rotate-2 border border-border bg-background p-1.5 shadow-paper sm:row-span-2 sm:h-36 sm:w-30 print:shadow-none">
            <Room mood="warm" className="size-full">
              <Margaret mood="warm" className="absolute bottom-0 left-1/2 h-[80%] -translate-x-1/2" />
            </Room>
          </div>
        </div>
        {children}
      </div>
      <div className="no-print mt-8 w-full max-w-[52rem] space-y-10 px-2 sm:px-14">{after}</div>
    </main>
  );
}

/** Margaret was a dressmaker, so a score is five buttons and the ones you earned are sewn on. */
function SewnButtons({ score }: { score: number }) {
  return (
    <span aria-hidden="true" className="flex gap-1.5">
      {[1, 2, 3, 4, 5].map((n) =>
        n <= score ? (
          <svg key={n} viewBox="0 0 32 32" className="size-7 sm:size-8">
            <circle cx="16" cy="16" r="15" fill="var(--primary)" />
            <circle cx="16" cy="16" r="11" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="1.200" />
            <path d="M12.500 12.500l7 7M19.500 12.500l-7 7" stroke="var(--towel)" strokeWidth="2.200" strokeLinecap="round" />
          </svg>
        ) : (
          <svg key={n} viewBox="0 0 32 32" className="size-7 sm:size-8">
            <circle cx="16" cy="16" r="14" fill="none" stroke="var(--muted-foreground)" strokeWidth="1.500" strokeDasharray="3.500 3" />
          </svg>
        ),
      )}
    </span>
  );
}

function Advice({ wentWell, tryNext }: { wentWell: ReactNode; tryNext: ReactNode }) {
  return (
    <>
      <section className="mt-10 bg-accent px-6 py-6 sm:px-8 sm:py-7">
        <h2 className="text-2xl font-bold text-primary">What went well</h2>
        <p className="mt-2 max-w-[56ch] text-xl leading-relaxed" data-testid="went-well">{wentWell}</p>
      </section>
      <section className="mt-4 bg-[#fbeef0] px-6 py-6 sm:px-8 sm:py-7">
        <h2 className="text-2xl font-bold text-primary">One thing to try next time</h2>
        <p className="mt-2 max-w-[56ch] text-xl leading-relaxed" data-testid="try-next">{tryNext}</p>
      </section>
    </>
  );
}

/** Worked out from Margaret's trust alone, so it needs no AI. */
function SimpleSummary({ steps }: { steps: TrustStep[] }) {
  const byChange = [...steps].sort((a, b) => b.after - b.before - (a.after - a.before));
  const best = byChange[0];
  const worst = byChange[byChange.length - 1];
  return (
    <Advice
      wentWell={
        best.after > best.before
          ? <>Margaret trusted you more when you said: “{best.text}”</>
          : "You stayed and talked with Margaret, even though it wasn't easy."
      }
      tryNext={
        <>
          {worst.after < worst.before && <>Margaret trusted you less when you said: “{worst.text}” </>}
          Offer her one small choice, give her time to answer, and accept it if she says no.
        </>
      }
    />
  );
}

function Actions({ onAgain, print = false }: { onAgain: () => void; print?: boolean }) {
  return (
    <div className="no-print flex flex-wrap items-center gap-3">
      <Button className="h-14 px-7 text-lg" onClick={onAgain}>Practise again</Button>
      {print && (
        <Button variant="outline" className="h-14 px-7 text-lg" onClick={() => window.print()}>Print / save as PDF</Button>
      )}
      <Link href="/" className={cn(buttonVariants({ variant: "link" }), "h-14 px-4 text-lg")}>Home</Link>
    </div>
  );
}
