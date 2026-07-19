"use client";

import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";

interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Optional stagger delay in milliseconds. */
  delay?: number;
}

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * Subtle scroll reveal. The hidden pre-reveal state (.nl-reveal-armed) is
 * applied from a layout effect — server-rendered markup stays fully visible
 * before hydration and when JS is unavailable. The IntersectionObserver then
 * adds .is-visible once; the transition itself (transform/opacity, ~780ms
 * eased) lives in landing.css. Content is never armed when reduced motion
 * is preferred or IntersectionObserver is missing.
 */
export function Reveal({ children, className = "", delay = 0 }: RevealProps) {
  const nodeRef = useRef<HTMLDivElement>(null);

  useIsomorphicLayoutEffect(() => {
    const node = nodeRef.current;
    if (!node) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reduceMotion || !("IntersectionObserver" in window)) {
      return;
    }

    node.classList.add("nl-reveal-armed");

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -6% 0px" }
    );

    observer.observe(node);

    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={nodeRef}
      className={`nl-reveal${className ? ` ${className}` : ""}`}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}
