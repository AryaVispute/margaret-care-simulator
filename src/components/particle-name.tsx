"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const ParticleText = dynamic(() => import("@/components/library/particle-text"), { ssr: false });

/** Small phones and reduced motion keep the ordinary text. */
const ALLOWED = "(min-width: 640px) and (prefers-reduced-motion: no-preference)";

/**
 * "Margaret" as drifting particles. The real word is always in the page and keeps its
 * space, so nothing jumps. It only turns invisible once the particles are drawn.
 */
export function ParticleName() {
  const [allowed, setAllowed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const query = matchMedia(ALLOWED);
    const update = () => {
      setAllowed(query.matches);
      if (!query.matches) setReady(false);
    };
    // Wait a moment, so the page itself always comes first.
    const wait = setTimeout(update, 300);
    query.addEventListener("change", update);
    return () => {
      clearTimeout(wait);
      query.removeEventListener("change", update);
      setAllowed(false);
      setReady(false);
    };
  }, []);

  return (
    <span className="relative inline-block tracking-normal" data-particles={ready ? "on" : "off"}>
      <span className={ready ? "opacity-0 transition-opacity duration-500" : ""}>Margaret</span>
      {allowed && (
        <span aria-hidden="true" className="absolute -inset-x-[0.75em] -inset-y-[0.6em]">
          <ParticleText
            text="Margaret"
            color="#17453b"
            highlightColor="#d9808f"
            intro="gather"
            glow={false}
            clickBurst={false}
            gatherDuration={1500}
            stagger={300}
            scatter={70}
            density={3}
            particleSize={2.8}
            idleDrift={0.25}
            pointerRepel={22}
            repelRadius={90}
            fontSize="1em"
            fontWeight={700}
            onReady={() => setReady(true)}
          />
        </span>
      )}
    </span>
  );
}
