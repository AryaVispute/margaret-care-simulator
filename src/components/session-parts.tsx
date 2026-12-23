import type { Line, SessionFeedback } from "@/lib/ai/schemas";
import { type Behaviour, trustBand } from "@/lib/ai/trust";

const NOTICED: Record<Behaviour, string> = {
  patience: "patience",
  offering_choice: "a choice",
  explaining: "explaining",
  respecting_no: "respecting her no",
  rushing: "rushing",
  ordering: "an order",
  threatening: "a threat",
  arguing: "arguing",
};
const MOOD = { low: "Upset", middle: "Wary", high: "Warming to you" };
const AREAS = { communication: "Communication", consent: "Consent", dignity: "Dignity" } as const;

export const OPENING: Line = { speaker: "margaret", text: "Oh, hello. I don't think I know you, do I?" };

export function Messages({ lines, thinking }: { lines: Line[]; thinking: boolean }) {
  return (
    <div role="log" aria-label="Messages" className="flex flex-col gap-4">
      {lines.map((l, i) => (
        <p
          key={i}
          data-speaker={l.speaker}
          className={
            l.speaker === "student"
              ? "max-w-[85%] self-end rounded-3xl rounded-br-none bg-primary px-5 py-3 text-primary-foreground"
              : "max-w-[85%] self-start rounded-3xl rounded-bl-none bg-background px-5 py-3 text-primary"
          }
        >
          <span className="sr-only">{l.speaker === "student" ? "You: " : "Margaret: "}</span>
          {l.text}
        </p>
      ))}
      {thinking && <p className="self-start px-2 text-base text-primary">Margaret is thinking…</p>}
    </div>
  );
}

export function StrugglingNote() {
  return (
    <p role="note" className="rounded-md border-l-4 border-support bg-background px-5 py-3 text-base">
      This is a hard conversation, and it&apos;s fine to find it hard. Take your time. You can end the session
      whenever you like.
    </p>
  );
}

export function SupportCard({ message }: { message: string }) {
  return (
    <div role="alert" className="bg-support px-7 py-7 text-support-foreground">
      <h2 className="text-2xl font-bold">Role-play stopped</h2>
      <p className="mt-3 text-xl leading-relaxed">{message}</p>
    </div>
  );
}

export function TrustMeter({ trust, noticed }: { trust: number; noticed: Behaviour[] }) {
  return (
    <section aria-labelledby="trust-title">
      <h2 id="trust-title" className="font-bold">Margaret&apos;s trust</h2>
      <p className="mt-1 text-5xl font-bold text-primary tabular-nums" data-testid="trust">{trust}</p>
      <div className="mt-3 h-3 overflow-hidden rounded-full bg-accent" aria-hidden="true">
        <div
          className="h-full bg-primary transition-[width] duration-500 motion-reduce:transition-none"
          style={{ width: `${trust}%` }}
        />
      </div>
      <p className="mt-2">{MOOD[trustBand(trust)]}</p>
      {noticed.length > 0 && (
        <p className="text-muted-foreground">She noticed {noticed.map((b) => NOTICED[b]).join(", ")}.</p>
      )}
    </section>
  );
}

export function FeedbackCard({ feedback }: { feedback: SessionFeedback }) {
  return (
    <section aria-labelledby="feedback-title" className="bg-background px-7 py-7 text-base">
      <h2 id="feedback-title" className="text-2xl font-bold text-primary">Your feedback</h2>
      <p className="mt-1 text-muted-foreground">Whether Margaret showered doesn&apos;t affect your scores.</p>
      <dl className="mt-5 space-y-6">
        {(Object.keys(AREAS) as (keyof typeof AREAS)[]).map((area) => (
          <div key={area} data-testid={`feedback-${area}`}>
            <dt className="flex justify-between text-lg font-bold">
              {AREAS[area]} <span>{feedback[area].score} out of 5</span>
            </dt>
            <dd className="mt-1">You said: “{feedback[area].quote}”</dd>
            <dd className="mt-1">Tip: {feedback[area].tip}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
