import { cn } from "cn";
import Link from "next/link";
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
  steps: TrustStep[];
  /** Null until something has been saved. */
  saved: (SavedKey & { withTranscript: boolean }) | null;
  onAgain: () => void;
};

export function Feedback({ feedback, steps, saved, onAgain }: Props) {
  const savedData = saved && <SavedData key={saved.id} saved={saved} withTranscript={saved.withTranscript} />;
  if (!feedback) {
    return (
      <main className="flex flex-1 flex-col items-start justify-center gap-6 px-6 py-16 sm:mx-auto sm:max-w-2xl">
        <h1 tabIndex={-1} className="text-4xl font-bold tracking-tight text-primary outline-none sm:text-5xl">
          There isn&apos;t enough to score
        </h1>
        <p className="text-xl leading-relaxed">
          That was a very short talk, so a score wouldn&apos;t be fair. Try saying a few things to Margaret next time.
        </p>
        <Actions onAgain={onAgain} />
        {savedData}
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12 sm:py-16 print:p-0">
      <h1 tabIndex={-1} className="text-4xl font-bold tracking-tight text-primary outline-none sm:text-5xl">Your feedback</h1>
      <p className="mt-3 text-lg text-muted-foreground">
        This is practice feedback made by AI. It can be wrong, and it is not a formal assessment.
      </p>

      <section className="mt-10 bg-accent px-6 py-7 sm:px-8">
        <h2 className="text-2xl font-bold text-primary">What went well</h2>
        <p className="mt-2 text-xl leading-relaxed" data-testid="went-well">{feedback.wentWell}</p>
      </section>
      <section className="mt-8 px-6 sm:px-8 print:px-0">
        <h2 className="text-2xl font-bold text-primary">One thing to try next time</h2>
        <p className="mt-2 text-xl leading-relaxed" data-testid="try-next">{feedback.tryNext}</p>
      </section>

      <section aria-labelledby="areas" className="mt-14">
        <h2 id="areas" className="text-2xl font-bold text-primary">Three areas</h2>
        <p className="mt-1 text-lg">Margaret can always say no. Whether she showered doesn&apos;t change your scores.</p>
        <div className="mt-5 divide-y divide-border border-y border-border">
          {AREAS.map(([key, name]) => (
            <div key={key} data-testid={`feedback-${key}`} className="break-inside-avoid py-6">
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
                <h3 className="text-xl font-bold">{name}</h3>
                <p className="flex items-center gap-3 text-lg">
                  <span aria-hidden="true" className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <span
                        key={n}
                        className={`h-3 w-7 border border-primary ${n <= feedback[key].score ? "bg-primary" : ""}`}
                      />
                    ))}
                  </span>
                  {feedback[key].score} out of 5
                </p>
              </div>
              <p className="mt-3 text-lg leading-relaxed">You said: “{feedback[key].quote}”</p>
              <p className="mt-1 text-lg leading-relaxed"><strong>Tip:</strong> {feedback[key].tip}</p>
            </div>
          ))}
        </div>
      </section>

      {steps.length > 0 && <div className="mt-14"><TrustChart steps={steps} /></div>}

      <div className="mt-12"><Actions onAgain={onAgain} print /></div>
      {savedData && <div className="mt-12">{savedData}</div>}
    </main>
  );
}

function Actions({ onAgain, print = false }: { onAgain: () => void; print?: boolean }) {
  return (
    <div className="no-print flex flex-wrap items-center gap-3">
      <Button className="h-14 px-7 text-lg" onClick={onAgain}>Practise again</Button>
      {print && (
        <Button variant="outline" className="h-14 px-7 text-lg" onClick={() => window.print()}>Print / save as PDF</Button>
      )}
      <Link href="/" className={cn(buttonVariants({ variant: "link" }), "h-14 px-3 text-lg")}>Home</Link>
    </div>
  );
}
