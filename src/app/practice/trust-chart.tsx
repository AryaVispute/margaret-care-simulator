import type { TrustStep } from "@/lib/client/use-voice-session";

const change = (s: TrustStep) => s.after - s.before;

function describe(step: TrustStep) {
  const by = change(step);
  if (by === 0) return `Stayed at ${step.after}`;
  return `${by > 0 ? "Went up" : "Went down"} ${Math.abs(by)}, to ${step.after}`;
}

export function TrustChart({ steps }: { steps: TrustStep[] }) {
  const values = [steps[0].before, ...steps.map((s) => s.after)];
  const x = (i: number) => (i / (values.length - 1)) * 100;
  const y = (v: number) => 100 - v;
  const rise = steps.reduce((best, s, i) => (change(s) > Math.max(0, change(steps[best] ?? s) * +(best >= 0)) ? i : best), -1);
  const drop = steps.reduce((best, s, i) => (change(s) < Math.min(0, change(steps[best] ?? s) * +(best >= 0)) ? i : best), -1);
  const marked = [
    { index: rise, sign: "▲", words: "Biggest rise" },
    { index: drop, sign: "▼", words: "Biggest drop" },
  ].filter((m) => m.index >= 0);
  const every = Math.ceil(steps.length / 10); // Long talks number only some points.
  const mark = (i: number) => marked.find((m) => m.index === i);

  return (
    <figure className="break-inside-avoid">
      <figcaption>
        <h2 className="text-2xl font-bold text-primary">How Margaret&apos;s trust changed</h2>
        <p className="mt-1 text-lg">From 0, very upset, to 100, very relaxed. The numbers match what you said, listed below.</p>
      </figcaption>

      <div aria-hidden="true" className="mt-12 grid grid-cols-[2.5rem_1fr] text-base text-muted-foreground" data-testid="trust-chart">
        <div className="relative h-56">
          {[100, 50, 0].map((v) => (
            <span key={v} className="absolute right-3 -translate-y-1/2" style={{ top: `${y(v)}%` }}>{v}</span>
          ))}
        </div>
        <div className="relative mr-4 h-56">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
            {[0, 50, 100].map((v) => (
              <path key={v} d={`M0 ${y(v)}H100`} stroke="var(--border)" vectorEffect="non-scaling-stroke" />
            ))}
            <polyline
              points={values.map((v, i) => `${x(i)},${y(v)}`).join(" ")}
              fill="none"
              stroke="var(--leaf)"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {/* Named above or below the plot, with a line to the point, so the words never cover the data. */}
          {marked.map(({ index, sign, words }) => {
            const at = x(index + 1);
            const up = sign === "▲";
            const height = up ? y(steps[index].after) : 100 - y(steps[index].after);
            const side = at > 60 ? "right-0" : at < 40 ? "left-0" : "left-1/2 -translate-x-1/2";
            return (
              <div
                key={sign}
                className={`absolute w-0 border-l border-muted-foreground ${up ? "-top-2" : "-bottom-2"}`}
                style={{ left: `${at}%`, height: `calc(${height}% + 0.5rem)` }}
              >
                <span className={`absolute w-max font-bold text-foreground ${up ? "bottom-full" : "top-full"} ${side}`}>
                  {sign} {words}
                </span>
              </div>
            );
          })}
          {values.map((v, i) => {
            const m = mark(i - 1);
            const side = x(i) > 75 ? "right-0" : x(i) < 25 ? "left-0" : "left-1/2 -translate-x-1/2";
            return (
              <div key={i} className="group absolute size-0" style={{ left: `${x(i)}%`, top: `${y(v)}%` }}>
                <span
                  className={`absolute -translate-1/2 rounded-full bg-leaf ring-2 ring-background ${m ? "size-4" : "size-2.5"}`}
                />
                <span className="absolute size-8 -translate-1/2" />
                <span
                  className={`absolute z-10 hidden w-max max-w-56 rounded-sm bg-primary px-3 py-2 text-sm text-primary-foreground group-hover:block ${v > 60 ? "top-5" : "bottom-5"} ${side}`}
                >
                  {i === 0 ? `Start: ${v}` : describe(steps[i - 1])}
                </span>
              </div>
            );
          })}
        </div>
        <span />
        <div className={`relative mr-4 h-7 ${drop >= 0 ? "mt-9" : "mt-2"}`}>
          {values.map((_, i) => (
            <span
              key={i}
              className="absolute -translate-x-1/2"
              style={{ left: `${x(i)}%` }}
            >
              {i === 0 ? "Start" : i % every === 0 && i}
            </span>
          ))}
        </div>
      </div>

      <ol className="mt-6 divide-y divide-border border-y border-border text-lg leading-relaxed" data-testid="trust-list">
        {steps.map((s, i) => {
          const m = mark(i);
          return (
            <li key={i} className="grid grid-cols-[2.5rem_1fr] py-3">
              <span className="font-bold text-primary">{i + 1}</span>
              <div>
                <p>“{s.text}”</p>
                <p className="text-muted-foreground">
                  {m && <strong className="text-foreground">{m.sign} {m.words}. </strong>}
                  {describe(s)}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </figure>
  );
}
