"use client";

import { useEffect, useState } from "react";

/**
 * Keeps a modal mounted during its exit transition so both open and close animate smoothly.
 * The open state waits one short tick so the closed layout is painted before the
 * visible classes are applied; two requestAnimationFrame calls can race with React
 * updates and skip the transition entirely.
 */
export function useModalTransition(isOpen: boolean, durationMs = 200) {
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      const timer = window.setTimeout(() => setIsVisible(true), 40);
      return () => window.clearTimeout(timer);
    }

    setIsVisible(false);
    const timer = window.setTimeout(() => setShouldRender(false), durationMs);
    return () => window.clearTimeout(timer);
  }, [isOpen, durationMs]);

  return { shouldRender, isVisible };
}
