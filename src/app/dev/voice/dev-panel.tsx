import { PRICES_CHECKED } from "@/config/prices";
import { costInDollars, type TurnRecord } from "@/lib/voice/cost";

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

export function DevPanel({ turns }: { turns: TurnRecord[] }) {
  const cost = turns.reduce((sum, t) => sum + costInDollars(t), 0);
  return (
    <section aria-labelledby="dev-title" data-testid="dev-panel" className="text-sm">
      <h2 id="dev-title" className="text-base font-bold">Developer panel</h2>
      <p className="mt-1">
        Session at paid prices: <strong data-testid="cost">US${cost.toFixed(4)}</strong>
      </p>
      <p className="text-muted-foreground">Prices checked {PRICES_CHECKED}. You are using free tiers.</p>
      <ol className="mt-4 space-y-4">
        {turns.map((t, i) => (
          <li key={i} data-testid="turn">
            <p className="font-medium">Turn {i + 1}: {seconds(t.ms.total)} to reply</p>
            <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-4 text-muted-foreground tabular-nums">
              <dt>Speech to text</dt><dd>{seconds(t.ms.stt)}</dd>
              <dt>Distress check</dt><dd>{seconds(t.ms.distress)}</dd>
              <dt>Margaret&apos;s reply</dt><dd>{seconds(t.ms.margaret)}</dd>
              <dt>Text to speech</dt><dd>{seconds(t.ms.tts)}</dd>
              <dt>Audio heard</dt>
              <dd>{t.audioSeconds.toFixed(1)} s{t.wordsPerMinute ? `, ${t.wordsPerMinute} words a minute` : ""}</dd>
              <dt>Characters spoken</dt><dd>{t.ttsCharacters}</dd>
              <dt>Tokens</dt><dd>{t.usage.reduce((s, u) => s + u.inputTokens + u.outputTokens, 0)}</dd>
              <dt>Voice</dt><dd>{t.voice}</dd>
            </dl>
          </li>
        ))}
      </ol>
    </section>
  );
}
