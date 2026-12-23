"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import {
  FeedbackCard, Messages, OPENING, StrugglingNote, SupportCard, TrustMeter,
} from "@/components/session-parts";
import { Button } from "@/components/ui/button";
import type { Usage } from "@/lib/ai/generate";
import type { Line, SessionFeedback } from "@/lib/ai/schemas";
import type { FeedbackResponse } from "@/lib/ai/session";
import { type Behaviour, START_TRUST } from "@/lib/ai/trust";
import { json, send as post, sendTurn } from "@/lib/client/api";

export function Chat() {
  // The conversation lives only in this page. Closing or restarting clears it.
  const [history, setHistory] = useState<Line[]>([OPENING]);
  const [trust, setTrust] = useState(START_TRUST);
  const [noticed, setNoticed] = useState<Behaviour[]>([]);
  const [turns, setTurns] = useState<Usage[][]>([]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [busy, setBusy] = useState<"reply" | "feedback" | null>(null);
  const [struggling, setStruggling] = useState(false);
  const [support, setSupport] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<SessionFeedback | null>(null);
  const [error, setError] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [history, pending, support, feedback, struggling]);

  const finished = support !== null || feedback !== null;
  const hasSpoken = history.some((l) => l.speaker === "student");

  async function send(event: FormEvent) {
    event.preventDefault();
    const message = draft.trim();
    if (!message || busy || finished) return;
    setBusy("reply");
    setPending(message);
    setDraft("");
    setError(null);
    try {
      const data = await sendTurn({ history, message, trust });
      setTurns((t) => [...t, data.usage]);
      const said: Line = { speaker: "student", text: message };
      if (data.type === "support") {
        setHistory([...history, said]);
        setStruggling(false);
        setSupport(data.message);
      } else {
        setHistory([...history, said, { speaker: "margaret", text: data.reply }]);
        setTrust(data.trust);
        setNoticed(data.behaviours);
        setStruggling(data.struggling);
      }
    } catch (e) {
      setDraft(message);
      setError((e as Error).message);
    } finally {
      setPending(null);
      setBusy(null);
    }
  }

  async function endSession() {
    setBusy("feedback");
    setError(null);
    try {
      const data: FeedbackResponse = await (await post("/api/feedback", json({ history }))).json();
      setTurns((t) => [...t, data.usage]);
      setStruggling(false);
      setFeedback(data.feedback);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  function restart() {
    setHistory([OPENING]);
    setTrust(START_TRUST);
    setNoticed([]);
    setTurns([]);
    setDraft("");
    setStruggling(false);
    setSupport(null);
    setFeedback(null);
    setError(null);
  }

  return (
    <main className="grid flex-1 lg:h-dvh lg:grid-cols-[1fr_22rem]">
      <section aria-label="Conversation" className="tiled-wall flex min-h-[75dvh] flex-col lg:min-h-0">
        <div className="flex-1 overflow-y-auto px-4 py-8 sm:px-10">
          <div className="mx-auto flex max-w-2xl flex-col gap-4 text-lg leading-snug">
            <Messages
              lines={pending ? [...history, { speaker: "student", text: pending }] : history}
              thinking={busy === "reply"}
            />
            {struggling && <StrugglingNote />}
            {support && <SupportCard message={support} />}
            {feedback && <FeedbackCard feedback={feedback} />}
            <div ref={end} />
          </div>
        </div>

        <div className="bg-background px-4 py-4 sm:px-10">
          <div className="mx-auto max-w-2xl">
            {error && <p role="alert" className="mb-3 text-destructive">{error}</p>}
            {finished ? (
              <Button className="h-11 px-5 text-base" onClick={restart}>Start a new session</Button>
            ) : (
              <form onSubmit={send} className="flex flex-wrap gap-3">
                <input
                  aria-label="What you say to Margaret"
                  placeholder="Say something to Margaret"
                  className="h-11 min-w-0 flex-[1_1_16rem] rounded-lg border border-primary/50 px-4 text-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  maxLength={2000}
                  autoComplete="off"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                />
                <Button type="submit" className="h-11 px-5 text-base" disabled={busy !== null || !draft.trim()}>
                  Send
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 px-5 text-base"
                  disabled={busy !== null || !hasSpoken}
                  onClick={endSession}
                >
                  {busy === "feedback" ? "Writing feedback…" : "End session"}
                </Button>
              </form>
            )}
          </div>
        </div>
      </section>

      <aside className="flex flex-col gap-8 px-6 py-8 lg:overflow-y-auto">
        <div>
          <h1 className="text-2xl font-bold text-primary">Talk with Margaret</h1>
          <p className="mt-2 text-muted-foreground">
            Test page. Margaret is fictional. Don&apos;t type real names or details, because messages go to
            outside AI services.
          </p>
        </div>

        <TrustMeter trust={trust} noticed={noticed} />

        <section aria-labelledby="usage-title">
          <h2 id="usage-title" className="font-bold">Tokens and time</h2>
          {turns.length === 0 ? (
            <p className="mt-1 text-muted-foreground">Shown here after each turn.</p>
          ) : (
            <ol className="mt-2 space-y-3 text-sm" data-testid="usage">
              {turns.map((turn, i) => (
                <li key={i}>
                  <p className="font-medium">
                    Turn {i + 1}: {turn.reduce((s, u) => s + u.inputTokens + u.outputTokens, 0)} tokens,{" "}
                    {(Math.max(0, ...turn.map((u) => u.ms)) / 1000).toFixed(1)} s
                  </p>
                  {turn.map((u) => (
                    <p key={u.task} className="text-muted-foreground">
                      {u.task}: {u.model}, {u.attempts} {u.attempts === 1 ? "try" : "tries"}
                    </p>
                  ))}
                </li>
              ))}
            </ol>
          )}
        </section>
      </aside>
    </main>
  );
}
