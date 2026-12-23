import { Button } from "@/components/ui/button";

/** Buttons here change colour and nothing else. */
const STILL =
  "shadow-none transition-none hover:shadow-none focus-visible:ring-support focus-visible:ring-offset-support-pale active:not-aria-[haspopup]:scale-100";

/** Plain on purpose: no Margaret, no score and nothing that moves. */
export function Trainer({ message, onFinish, onAgain }: { message: string; onFinish: () => void; onAgain: () => void }) {
  const mentionsDanger = message.includes("emergency");
  return (
    <main className="flex min-h-dvh flex-1 flex-col justify-center bg-support-pale px-6 py-12 text-support">
      <div className="mx-auto w-full max-w-2xl">
        <h1 tabIndex={-1} className="text-4xl font-bold tracking-tight outline-none sm:text-5xl">It&apos;s okay to stop</h1>
        <p role="alert" data-testid="trainer-message" className="mt-6 text-xl leading-relaxed sm:text-2xl sm:leading-relaxed">
          {message}
        </p>
        {!mentionsDanger && (
          <p className="mt-5 text-lg leading-relaxed">
            If you or someone else is in danger, contact your local emergency services now.
          </p>
        )}
        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
          <Button className={`h-14 bg-support px-7 text-lg text-support-foreground hover:bg-support/85 ${STILL}`} onClick={onFinish}>
            Finish here
          </Button>
          <Button
            variant="outline"
            className={`h-14 border-support bg-transparent px-7 text-lg text-support hover:border-support hover:bg-background hover:text-support ${STILL}`}
            onClick={onAgain}
          >
            Start again when ready
          </Button>
        </div>
      </div>
    </main>
  );
}
