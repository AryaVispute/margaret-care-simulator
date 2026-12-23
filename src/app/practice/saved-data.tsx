"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { deleteSaved, type SavedKey } from "@/lib/client/saved-session";

/** Only shown when something was saved. */
export function SavedData({ saved, scored, withTranscript }: { saved: SavedKey; scored: boolean; withTranscript: boolean }) {
  const [state, setState] = useState<"idle" | "asking" | "deleting" | "deleted" | "failed">("idle");
  const message = useRef<HTMLParagraphElement>(null);

  // The button that was pressed disappears, so move keyboard focus to the new words.
  useEffect(() => {
    if (state !== "idle") message.current?.focus();
  }, [state]);

  async function remove() {
    setState("deleting");
    setState((await deleteSaved(saved)) ? "deleted" : "failed");
  }

  const words = {
    idle: `We saved ${withTranscript ? "an anonymous transcript, " : ""}${scored ? "your scores and " : ""}session numbers${withTranscript ? "" : ", but not your words"}. They are deleted after 30 days. You can delete them now, until you leave this page.`,
    asking: "Delete your saved data for good? This can't be undone.",
    deleting: "Deleting your saved data…",
    deleted: "Your saved data has been deleted.",
    failed: "That didn't work. Please try again. If it still doesn't work, your data is deleted after 30 days.",
  };

  return (
    <section aria-labelledby="saved" className="no-print w-full border-t border-primary/25 pt-6" data-testid="saved-data">
      <h2 id="saved" className="text-2xl font-bold text-primary">Your saved data</h2>
      <p ref={message} tabIndex={-1} role="status" className="mt-2 max-w-[60ch] text-lg leading-relaxed outline-none">
        {words[state]}
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        {(state === "idle" || state === "failed") && (
          <Button variant="outline" className="h-12 px-5 text-lg" onClick={() => setState("asking")}>
            Delete my saved data
          </Button>
        )}
        {state === "asking" && (
          <>
            <Button className="h-12 px-5 text-lg" onClick={remove}>Yes, delete it</Button>
            <Button variant="outline" className="h-12 px-5 text-lg" onClick={() => setState("idle")}>Keep it</Button>
          </>
        )}
      </div>
    </section>
  );
}
