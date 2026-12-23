import { cn } from "cn";
import Link from "next/link";
import { PinnedSteps } from "@/components/library/pinned-steps";
import { Margaret, Room } from "@/components/margaret";
import { buttonVariants } from "@/components/ui/button";

export default function Home() {
  return (
    <main>
      <section className="grid min-h-[92dvh] md:grid-cols-2">
        <div className="flex flex-col justify-center gap-7 px-6 py-14 sm:px-12 lg:px-20">
          <h1 className="text-5xl leading-[1.02] font-bold tracking-tight text-balance text-primary lg:text-7xl">
            Margaret Care Simulator
          </h1>
          <p className="max-w-[40ch] text-xl leading-relaxed lg:text-2xl lg:leading-relaxed">
            Practise a real conversation with an 82-year-old woman who doesn&apos;t want a shower today.
          </p>
          <Link href="/practice" className={cn(buttonVariants(), "h-14 self-start px-8 text-xl")}>
            Start practice
          </Link>
          <p className="max-w-[52ch] leading-relaxed text-muted-foreground">
            Margaret is fictional and this is a practice tool. Please don&apos;t share real resident or personal
            details.
          </p>
        </div>
        <Room mood="calm" className="order-first min-h-[46dvh] md:order-none">
          <Margaret mood="calm" className="absolute bottom-0 left-1/2 h-[92%] max-w-full -translate-x-1/2 md:h-auto md:w-[min(92%,38rem)]" />
        </Room>
      </section>

      <section aria-labelledby="how" className="mx-auto max-w-6xl px-6 py-20 sm:px-12 lg:py-28">
        <h2 id="how" className="mb-12 text-4xl font-bold tracking-tight text-primary lg:mb-0">How it works</h2>
        <PinnedSteps
          accent="var(--primary)"
          muted="var(--border)"
          height="min(64vh, 520px)"
          steps={[
            {
              title: "Read her care note",
              body: "Find out a little about Margaret and what you're there to do. Then check your microphone, or choose to type.",
              visual: <NotePicture />,
            },
            {
              title: "Talk with her",
              body: "Hold a button and speak. Margaret listens, answers and remembers what you said. You can stop at any time.",
              visual: <TalkPicture />,
            },
            {
              title: "See your feedback",
              body: "Get a few practical tips on communication, consent and dignity, using your own words.",
              visual: <FeedbackPicture />,
            },
          ]}
        />
      </section>

      <section className="bg-accent px-6 py-20 text-center sm:px-12">
        <h2 className="text-4xl font-bold tracking-tight text-primary">Ready to meet Margaret?</h2>
        <Link href="/practice" className={cn(buttonVariants(), "mt-7 h-14 px-8 text-xl")}>
          Start practice
        </Link>
      </section>
    </main>
  );
}

function NotePicture() {
  return (
    <div className="grid size-full place-items-center bg-accent p-6">
      <div className="w-full max-w-xs bg-background px-7 py-8">
        <p className="text-2xl font-bold text-primary">Margaret, 82</p>
        <p className="mt-3 text-lg leading-relaxed">Retired dressmaker. Loves strong tea, roses and the radio.</p>
      </div>
    </div>
  );
}

function TalkPicture() {
  return (
    <Room mood="calm" className="size-full">
      <Margaret phase="listening" mood="calm" className="absolute bottom-0 left-1/2 h-[88%] -translate-x-1/2" />
    </Room>
  );
}

function FeedbackPicture() {
  return (
    <div className="grid size-full place-items-center bg-accent p-6">
      <div className="w-full max-w-xs bg-background px-7 py-8">
        <p className="text-xl font-bold text-primary">What went well</p>
        <p className="mt-2 text-lg leading-relaxed">You asked first, and you waited for her answer.</p>
      </div>
    </div>
  );
}
