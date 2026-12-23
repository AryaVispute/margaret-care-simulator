"use client";

import { useEffect, useRef } from "react";

/** How long each part of the thread lasts, and how wide it starts. */
const LIFE_MS = 380;
const WIDTH = 6;
const COLOUR = "217 128 143"; // shawl rose

/**
 * A soft rose thread behind the normal cursor. Mouse and trackpad only.
 * It can't be clicked, and it draws nothing while the mouse is still.
 */
export function CursorTrail() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const pen = canvas?.getContext("2d");
    if (!canvas || !pen) return;
    const allowed = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    let points: { x: number; y: number; at: number }[] = [];
    let frame = 0;

    const fit = () => {
      const scale = Math.min(devicePixelRatio, 2);
      canvas.width = innerWidth * scale;
      canvas.height = innerHeight * scale;
      pen.setTransform(scale, 0, 0, scale, 0, 0);
    };
    const draw = (now: number) => {
      points = points.filter((p) => now - p.at < LIFE_MS);
      pen.clearRect(0, 0, innerWidth, innerHeight);
      for (let i = 1; i < points.length - 1; i++) {
        const [a, b, c] = [points[i - 1], points[i], points[i + 1]];
        const left = 1 - (now - b.at) / LIFE_MS;
        pen.strokeStyle = `rgb(${COLOUR} / ${0.32 * left})`;
        pen.lineWidth = 1 + WIDTH * left;
        pen.beginPath();
        pen.moveTo((a.x + b.x) / 2, (a.y + b.y) / 2);
        pen.quadraticCurveTo(b.x, b.y, (b.x + c.x) / 2, (b.y + c.y) / 2);
        pen.stroke();
      }
      frame = points.length ? requestAnimationFrame(draw) : 0;
      canvas.dataset.drawing = String(frame !== 0);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !allowed.matches) return;
      points.push({ x: e.clientX, y: e.clientY, at: performance.now() });
      if (!frame) frame = requestAnimationFrame(draw);
    };

    fit();
    addEventListener("resize", fit);
    addEventListener("pointermove", move, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("resize", fit);
      removeEventListener("pointermove", move);
      pen.clearRect(0, 0, innerWidth, innerHeight);
    };
  }, []);

  return (
    <canvas ref={ref} aria-hidden="true" data-testid="cursor-trail" className="pointer-events-none fixed inset-0 z-40 size-full" />
  );
}
