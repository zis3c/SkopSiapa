"use client";

import { useCallback, useRef, useState } from "react";

const BOTTOM_THRESHOLD_PX = 4;

/**
 * True while the scroller has content below the fold, for the bottom fade.
 * Call `check` on scroll and after content swaps; the box may not resize.
 */
export function useScrollFade<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [canScrollDown, setCanScrollDown] = useState(false);

  const check = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setCanScrollDown(el.scrollHeight - el.scrollTop - el.clientHeight > BOTTOM_THRESHOLD_PX);
  }, []);

  return { ref, canScrollDown, check };
}
