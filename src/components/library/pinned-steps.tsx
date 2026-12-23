"use client";

/*
  PinnedSteps: a feature section for scrolling through. The visual stays pinned on one side and changes
  with each step as the steps scroll past on the other; a rolling counter and a progress line keep your
  place. Under the breakpoint it becomes a plain list with each visual above its text.
  Self-contained: React only.

  Pinned Steps from Aceternal Components (https://components.aceternal.in/components/pinned-steps/), MIT.
  Our changes: our type and colours, plain step names, readable contrast, no counter and no blur.
*/

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

export type Step = { title: string; body?: ReactNode; visual: ReactNode };

export type PinnedStepsProps = {
  steps: Step[];
  /** Which side the pinned visual sits on. */
  side?: "left" | "right";
  /** px: where the visual pins (clear your header). */
  top?: number;
  /** Visual panel height (any CSS length). */
  height?: string;
  /** Accent for the progress line and counter. */
  accent?: string;
  /** Muted text colour for steps not in focus. */
  muted?: string;
  /** Below this width (px) it stacks. */
  breakpoint?: number;
  onStep?: (index: number) => void;
  className?: string;
  style?: CSSProperties;
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function PinnedSteps({
  steps,
  side = "right",
  top = 96,
  height = "min(72vh, 620px)",
  accent = "currentColor",
  muted = "rgba(127,127,127,.55)",
  breakpoint = 900,
  onStep,
  className,
  style,
}: PinnedStepsProps) {
  const root = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLDivElement | null)[]>([]);
  const line = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(0);
  const [wide, setWide] = useState(true);
  const onStepRef = useRef(onStep);
  useEffect(() => {
    onStepRef.current = onStep;
  });

  useEffect(() => {
    const mq = matchMedia(`(min-width: ${breakpoint}px)`);
    const f = () => setWide(mq.matches);
    f();
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, [breakpoint]);

  useEffect(() => {
    let raf = 0;
    let cur = -1;
    const measure = () => {
      raf = 0;
      const mid = innerHeight * 0.5;
      let idx = 0;
      items.current.forEach((el, i) => {
        if (el && el.getBoundingClientRect().top < mid) idx = i;
      });
      if (idx !== cur) {
        cur = idx;
        setActive(idx);
        onStepRef.current?.(idx);
      }
      const first = items.current[0];
      const last = items.current[items.current.length - 1];
      if (first && last && line.current) {
        const a = first.getBoundingClientRect().top;
        const b = last.getBoundingClientRect().top + last.offsetHeight * 0.5;
        line.current.style.transform = `scaleY(${clamp((mid - a) / Math.max(1, b - a)).toFixed(4)})`;
      }
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    addEventListener("scroll", kick, { passive: true });
    addEventListener("resize", kick);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("scroll", kick);
      removeEventListener("resize", kick);
    };
  }, [steps.length, wide]);

  const n = steps.length;
  const place = (i: number) => `Step ${i + 1} of ${n}`;

  if (!wide) {
    return (
      <div className={className} style={{ display: "grid", gap: 56, ...style }}>
        {steps.map((s, i) => (
          <div key={i} ref={(el) => void (items.current[i] = el)}>
            <div style={{ position: "relative", aspectRatio: "4 / 3", borderRadius: 4, overflow: "hidden" }}>{s.visual}</div>
            <p className="mt-5 text-muted-foreground">{place(i)}</p>
            <h3 className="mt-1 text-2xl font-bold text-primary">{s.title}</h3>
            {s.body ? <div className="mt-2 text-lg leading-relaxed">{s.body}</div> : null}
          </div>
        ))}
      </div>
    );
  }

  const textCol = (
    <div style={{ position: "relative", paddingLeft: 28 }}>
      {/* Progress line. */}
      <span aria-hidden style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 3, background: muted, opacity: 0.4 }} />
      <span
        ref={line}
        aria-hidden
        style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 3, background: accent, transformOrigin: "50% 0", transform: "scaleY(0)" }}
      />
      {steps.map((s, i) => {
        const on = i === active;
        return (
          <div
            key={i}
            ref={(el) => void (items.current[i] = el)}
            aria-current={on ? "step" : undefined}
            style={{ minHeight: "62vh", display: "flex", flexDirection: "column", justifyContent: "center", paddingBlock: 40 }}
          >
            <p className="text-lg text-muted-foreground">{place(i)}</p>
            <h3 className={`mt-2 text-4xl leading-tight font-bold tracking-tight transition-colors duration-500 ${on ? "text-primary" : "text-muted-foreground"}`}>
              {s.title}
            </h3>
            {s.body ? (
              <div className={`mt-4 max-w-[44ch] text-xl leading-relaxed transition-colors duration-500 ${on ? "" : "text-muted-foreground"}`}>{s.body}</div>
            ) : null}
          </div>
        );
      })}
    </div>
  );

  const visualCol = (
    <div style={{ position: "sticky", top, height, alignSelf: "start", marginBlock: `calc((62vh - ${height}) / 2)` }}>
      <div style={{ position: "relative", height: "100%", borderRadius: 4, overflow: "hidden", isolation: "isolate" }}>
        <style>{"@media (prefers-reduced-motion: reduce) { .ps-visual { transform: none !important; transition: opacity .2s !important } }"}</style>
        {steps.map((s, i) => {
          const on = i === active;
          const before = i < active;
          return (
            <div
              key={i}
              className="ps-visual"
              aria-hidden={!on}
              style={{
                position: "absolute",
                inset: 0,
                opacity: on ? 1 : 0,
                transform: on ? "none" : `translateY(${before ? -28 : 28}px)`,
                transition: "opacity .55s cubic-bezier(.32,.72,0,1), transform .7s cubic-bezier(.32,.72,0,1)",
                zIndex: on ? 1 : 0,
              }}
            >
              {s.visual}
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div ref={root} className={className} style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1.15fr)", gap: "clamp(32px, 6vw, 96px)", ...style }}>
      {side === "right" ? (
        <>
          {textCol}
          {visualCol}
        </>
      ) : (
        <>
          {visualCol}
          {textCol}
        </>
      )}
    </div>
  );
}
