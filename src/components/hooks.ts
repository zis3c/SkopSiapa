"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Reveals target text smoothly frame-by-frame so chunked SSE/NDJSON tokens feel like live typing.
 */
export function useTypewriter(target: string, active: boolean) {
  const [count, setCount] = useState(active ? 0 : target.length);
  const lengthRef = useRef(target.length);
  lengthRef.current = target.length;

  useEffect(() => {
    if (!active) {
      setCount(target.length);
      return;
    }
    if (count >= target.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setCount(target.length);
      return;
    }
    const id = requestAnimationFrame(() => {
      setCount((prev) => {
        const remaining = lengthRef.current - prev;
        if (remaining <= 0) return prev;
        return prev + Math.min(remaining, Math.max(2, Math.ceil(remaining / 12)));
      });
    });
    return () => cancelAnimationFrame(id);
  }, [count, target.length, active]);

  return { text: target.slice(0, count), finished: count >= target.length };
}

/** Ticks every 100ms while active for the live thinking duration counter. */
export function useElapsedTimer(active: boolean, startedAt: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(id);
  }, [active]);
  return Math.max(0, now - startedAt);
}
