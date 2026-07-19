"use client";

import { useEffect, useRef } from "react";

/**
 * Radial champagne-gold glow that trails the pointer with a slow,
 * physically-eased follow (lerp). Disabled for reduced motion and
 * coarse-pointer (touch) devices.
 */
export function PointerGlow() {
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const glow = glowRef.current;
    if (!glow) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    if (reduceMotion || !finePointer) return;

    let frame = 0;
    let running = false;
    let targetX = window.innerWidth * 0.72;
    let targetY = window.innerHeight * 0.3;
    let currentX = targetX;
    let currentY = targetY;

    const render = () => {
      currentX += (targetX - currentX) * 0.055;
      currentY += (targetY - currentY) * 0.055;
      glow.style.setProperty("--nl-gx", `${currentX.toFixed(1)}px`);
      glow.style.setProperty("--nl-gy", `${currentY.toFixed(1)}px`);

      if (
        Math.abs(targetX - currentX) > 0.1 ||
        Math.abs(targetY - currentY) > 0.1
      ) {
        frame = requestAnimationFrame(render);
      } else {
        running = false;
      }
    };

    const schedule = () => {
      if (!running) {
        running = true;
        frame = requestAnimationFrame(render);
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      targetX = event.clientX;
      targetY = event.clientY;
      schedule();
    };

    window.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });
    schedule();

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", handlePointerMove);
    };
  }, []);

  return <div ref={glowRef} className="nl-glow" aria-hidden="true" />;
}
