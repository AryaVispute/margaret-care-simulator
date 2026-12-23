"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { MARGARET_VOICES, type Speaker, VOICE } from "@/config/voice";
import { supportMessage } from "@/lib/ai/distress";
import { Player } from "@/lib/client/player";

const LINE = "Oh, it's freezing in that bathroom, dear. And I've already had my wash this morning, thank you.";

export function VoiceChooser() {
  const player = useRef<Player | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [problem, setProblem] = useState(false);

  useEffect(() => () => player.current?.stop(), []);

  async function play(id: string, speaker: Speaker, text: string) {
    player.current ??= new Player();
    player.current.unlock();
    setProblem(false);
    setPlaying(id);
    const playback = await player.current.play(text, speaker, id);
    if (!playback) return; // Another voice was chosen first.
    // A stand-in voice would be misleading here.
    if (playback.voice !== "deepgram") {
      player.current.stop();
      setProblem(true);
    }
    await playback.ended;
    setPlaying((p) => (p === id ? null : p));
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <h1 className="text-4xl font-bold text-primary">Choose Margaret&apos;s voice</h1>
      <p className="mt-3 text-lg">Each voice says: “{LINE}”</p>
      <p className="mt-2 text-muted-foreground">
        To change her voice, set <code>margaret</code> in <code>src/config/voice.ts</code>.
      </p>
      {problem && <p role="alert" className="mt-4">Deepgram didn&apos;t answer, so that voice can&apos;t be played. Try again.</p>}
      <ul className="mt-8 divide-y divide-border border-y border-border">
        {MARGARET_VOICES.map((v) => (
          <li key={v.id} className="flex items-center justify-between gap-4 py-4">
            <div>
              <h2 className="text-xl font-bold">
                {v.name}
                {v.id === VOICE.margaret && <span className="ml-3 font-normal text-muted-foreground">In use now</span>}
              </h2>
              <p>{v.accent}. {v.about}.</p>
            </div>
            <Button
              className="h-11 w-28 px-5 text-base"
              aria-label={`Play ${v.name}`}
              onClick={() => play(v.id, "margaret", LINE)}
            >
              {playing === v.id ? "Playing…" : "Play"}
            </Button>
          </li>
        ))}
      </ul>
      <h2 className="mt-10 text-xl font-bold">The trainer&apos;s voice</h2>
      <p className="mt-1">A calm Australian man, used when the role-play stops.</p>
      <Button
        variant="outline"
        className="mt-3 h-11 px-5 text-base"
        onClick={() => play(VOICE.trainer, "trainer", supportMessage(false))}
      >
        {playing === VOICE.trainer ? "Playing…" : "Play the trainer message"}
      </Button>
    </main>
  );
}
