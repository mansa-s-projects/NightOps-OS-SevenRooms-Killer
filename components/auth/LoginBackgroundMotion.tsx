"use client";

import { useEffect, useRef } from "react";

export function LoginBackgroundMotion() {
  const backgroundRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const background = backgroundRef.current;
    if (!background) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reduceMotion) return;

    // Second parallax plane — the brand imagery layer drifts further than
    // the marble base (and trails it via its CSS transition) for depth.
    const visual =
      background.parentElement?.querySelector<HTMLElement>(
        ".auth-luxe-visual"
      ) ?? null;

    let frame = 0;

    const handlePointerMove = (event: PointerEvent) => {
      cancelAnimationFrame(frame);

      frame = requestAnimationFrame(() => {
        const x = event.clientX / window.innerWidth - 0.5;
        const y = event.clientY / window.innerHeight - 0.5;

        background.style.transform = `
          translate3d(${x * -10}px, ${y * -8}px, 0)
          scale(1.04)
        `;

        if (visual) {
          visual.style.transform = `
            translate3d(${x * -22}px, ${y * -15}px, 0)
            scale(1.06)
          `;
        }
      });
    };

    const reset = () => {
      background.style.transform = "translate3d(0, 0, 0) scale(1.04)";
      if (visual) {
        visual.style.transform = "translate3d(0, 0, 0) scale(1.06)";
      }
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerleave", reset);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", reset);
    };
  }, []);

  return (
    <div ref={backgroundRef} className="login-background" aria-hidden="true" />
  );
}
