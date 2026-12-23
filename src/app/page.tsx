import { cn } from "cn";
import Link from "next/link";
import { CursorTrail } from "@/components/cursor-trail";
import { PinnedSteps } from "@/components/library/pinned-steps";
import { Margaret, Room, SideTable } from "@/components/margaret";
import { ParticleName } from "@/components/particle-name";
import { buttonVariants } from "@/components/ui/button";

export default function Home() {
  return (
    <main>
      <CursorTrail />
      {/* Her room is the whole first screen, and the words sit on her wall. */}
      <section className="relative isolate flex min-h-dvh flex-col overflow-hidden lg:justify-center">
        <Room mood="calm" opening className="absolute! inset-0 -z-10" />
        <div className="flex flex-col gap-5 pr-14 pl-6 pt-10 sm:px-12 sm:pt-16 lg:w-[56%] lg:gap-7 lg:px-20 lg:py-16">
          <h1 className="font-bold text-primary">
            <span className="block text-[clamp(4rem,17vw,9rem)] lg:text-[clamp(4rem,9.4vw,9.5rem)] leading-[0.95]"><ParticleName /></span>{" "}
            <span className="mt-1 block text-[clamp(2rem,6vw,3.75rem)] lg:text-[clamp(2rem,3.9vw,3.75rem)] leading-tight tracking-tight">Care Simulator</span>
          </h1>
          <p className="max-w-[34ch] text-xl leading-relaxed lg:text-2xl lg:leading-relaxed">
            Practise a real conversation with an 82-year-old woman who doesn&apos;t want a shower today.
          </p>
          <Link href="/practice" className={cn(buttonVariants(), "h-14 self-start px-8 text-xl")}>
            Start practice
          </Link>
          <p className="max-w-[46ch] leading-relaxed">
            Margaret is fictional and this is a practice tool. Please don&apos;t share real resident or personal
            details.
          </p>
        </div>
        <div className="relative min-h-[17rem] flex-1 lg:absolute lg:inset-y-0 lg:right-0 lg:-z-10 lg:w-1/2">
          <Margaret
            mood="calm"
            table="always"
            className="absolute bottom-0 left-[41%] h-[min(94%,70vw)] -translate-x-1/2 lg:left-[33%] lg:h-[min(78dvh,37vw)]"
          />
        </div>
      </section>

      <section aria-labelledby="how" className="mx-auto max-w-6xl px-6 py-20 sm:px-12 lg:py-28">
        <h2 id="how" className="mb-12 text-4xl font-bold tracking-tight text-primary lg:mb-4">How it works</h2>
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

      <section aria-labelledby="ready" className="mx-auto max-w-6xl px-4 pb-16 sm:px-12 lg:pb-28">
        <div className="sunlight relative isolate overflow-hidden rounded-sm px-7 pt-12 shadow-paper sm:px-14 md:flex md:items-end md:justify-between">
          <div aria-hidden="true" className="absolute inset-0 -z-10">
            <div className="sunlight-warmth" />
            <div className="sunlight-panes" data-testid="sunlight" />
          </div>
          <div className="md:pt-10 md:pb-20">
            <h2 id="ready" className="text-4xl leading-tight font-bold tracking-tight text-balance text-primary sm:text-5xl">
              Ready to meet Margaret?
            </h2>
            <p className="mt-3 text-xl leading-relaxed">Her tea is poured. Take your time.</p>
            <Link href="/practice" className={cn(buttonVariants(), "mt-7 h-14 px-8 text-xl")}>
              Start practice
            </Link>
          </div>
          <SideTable className="mx-auto mt-8 w-56 md:mx-0 md:mt-0 md:w-60 lg:w-80" />
        </div>
      </section>
    </main>
  );
}

function NotePicture() {
  return (
    <Room mood="calm" className="size-full">
      <div className="grid size-full place-items-center p-6">
      <div className="w-full max-w-xs bg-background px-7 py-8 shadow-paper">
        <p className="text-2xl font-bold text-primary">Margaret, 82</p>
        <p className="mt-3 text-lg leading-relaxed">Retired dressmaker. Loves strong tea, roses and the radio.</p>
      </div>
      </div>
    </Room>
  );
}

function TalkPicture() {
  return (
    <Room mood="calm" className="size-full">
      <Margaret phase="listening" mood="calm" table="wide" className="absolute bottom-0 left-[44%] h-[84%] -translate-x-1/2" />
    </Room>
  );
}

function FeedbackPicture() {
  return (
    <Room mood="calm" className="size-full">
      <div className="grid size-full place-items-center p-6">
      <div className="w-full max-w-xs bg-background px-7 py-8 shadow-paper">
        <p className="text-xl font-bold text-primary">What went well</p>
        <p className="mt-2 text-lg leading-relaxed">You asked first, and you waited for her answer.</p>
      </div>
      </div>
    </Room>
  );
}
