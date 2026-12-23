"use client";

/*
  Aura: the screen lights up around its edge, the way a voice assistant shows it's listening. Soft colour
  pools along the edges and drifts slowly around them, brightest at the very edge and fading inward, with
  rounded corners on the inside. Turning it on sweeps it in with a flare and a short chime; turning it off
  fades it out with a softer one. Self-contained: React only (the chime is made with Web Audio, no file).

  Aura from Aceternal Components (https://components.aceternal.in/r/aura.json), MIT.
  Our changes: the chime code is removed, because the microphone could record it. `sound` can only be
  false. Changes are instant with reduced motion, it fades
  faster, and the colours are not boosted.
*/

import { useEffect, useRef, type CSSProperties } from "react";

export type AuraProps = {
  /** On or off. It sweeps in and fades out either way. */
  active: boolean;
  colors?: string[];
  /** How far the glow reaches in from the edge, px. */
  spread?: number;
  /** Turns of the colour around the screen per second. */
  speed?: number;
  /** Always silent here, so the microphone never records it. */
  sound: false;
  /** Stacking order of the overlay. */
  zIndex?: number;
  style?: CSSProperties;
};

const DEFAULT = ["#3b6cff", "#7b4dff", "#c13dff", "#ff3d6e", "#ff7a2f", "#ffb340", "#ff3d6e", "#7b4dff"];

export function Aura({ active, colors = DEFAULT, spread = 60, speed = 0.14, zIndex = 50, style }: AuraProps) {
  const root = useRef<HTMLDivElement>(null);
  const was = useRef(active);

  // Turn the colour slowly around the edge, only while it's on.
  useEffect(() => {
    const el = root.current;
    if (!el || !active || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let last = performance.now();
    let a = parseFloat(el.style.getPropertyValue("--aura-a")) || 0;
    const tick = (now: number) => {
      a = (a + ((now - last) / 1000) * speed * 360) % 360;
      last = now;
      el.style.setProperty("--aura-a", `${a.toFixed(2)}deg`);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, speed]);

  // Waking up: the glow sweeps in from past the edge and flares once before it settles.
  useEffect(() => {
    const el = root.current;
    if (!el || active === was.current) return;
    was.current = active;
    if (!active || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const flare = el.animate(
      [
        { transform: "scale(1.06)", filter: "brightness(1.8)" },
        { transform: "scale(0.995)", filter: "brightness(1.4)", offset: 0.55 },
        { transform: "none", filter: "brightness(1)" },
      ],
      { duration: 900, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
    return () => flare.cancel();
  }, [active]);

  const w = spread;
  const paint = `conic-gradient(from var(--aura-a, 0deg), ${[...colors, colors[0]].join(", ")})`;
  // Each layer is a band of colour that starts past the screen edge, so after blurring it's brightest at
  // the edge and fades inward. The blur sits on a wrapper: blurring the masked band itself would be cut
  // off by the mask, leaving a hard line.
  const layer = (blur: number, opacity: number, inset: number, band: number, corner: number) => (
    <div style={{ position: "absolute", inset: 0, filter: `blur(${blur}px)`, opacity }}>
      <div
        style={{
          position: "absolute",
          inset: -inset,
          borderRadius: corner,
          padding: band,
          background: paint,
          WebkitMask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
          mask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
        }}
      />
    </div>
  );

  return (
    <div
      ref={root}
      aria-hidden
      data-testid="aura"
      data-active={active}
      className="motion-reduce:transition-none!"
      style={{
        position: "fixed",
        inset: 0,
        zIndex,
        pointerEvents: "none",
        overflow: "hidden",
        opacity: active ? 1 : 0,
        transition: "opacity .35s ease",
        ...style,
      }}
    >
      {layer(w * 0.5, 0.9, w, w * 1.3, w * 2.3 + 44)}
      {layer(w * 0.14, 0.75, w * 0.25, w * 0.38, w * 0.63 + 44)}
    </div>
  );
}
