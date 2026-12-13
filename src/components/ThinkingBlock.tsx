"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronRight } from "lucide-react";
import { formatDuration } from "@/lib/chat";
import { useElapsedTimer } from "@/hooks/useChatTimers";
import { t, type Lang } from "@/lib/lang";

type Props = {
  lang?: Lang;
  thinkingText: string;
  active: boolean;
  startedAt: number;
  thinkingMs?: number;
  fromCache?: boolean;
};

export default function ThinkingBlock({
  thinkingText,
  active,
  startedAt,
  thinkingMs,
  fromCache,
  lang = "en",
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const liveMs = useElapsedTimer(active, startedAt);
  const contentRef = useRef<HTMLDivElement>(null);
  const hasThinking = thinkingText.trim().length > 0;

  useEffect(() => {
    if (expanded && active && contentRef.current) {
      contentRef.current.scrollTop = contentRef.current.scrollHeight;
    }
  }, [thinkingText, expanded, active]);

  if (fromCache) {
    return <p className="text-[13px] text-muted">{t(lang, "Answered from cache, instant", "Dijawab dari cache, segera")}</p>;
  }

  const durationMs = active ? liveMs : (thinkingMs ?? 0);
  const label = active ? t(lang, "Thinking", "Sedang berfikir") : t(lang, "Thought for", "Berfikir selama");
  const lastLine = thinkingText.trim().split("\n").filter(Boolean).pop() ?? "";

  return (
    <div className="text-[13px]">
      <button
        type="button"
        onClick={() => hasThinking && setExpanded((prev) => !prev)}
        aria-expanded={hasThinking ? expanded : undefined}
        disabled={!hasThinking}
        className="group -ml-1.5 inline-flex min-h-7 items-center gap-1.5 rounded-lg px-1.5 text-muted transition-colors duration-200 enabled:hover:text-ink disabled:cursor-default"
      >
        <span className={active ? "shimmer font-medium" : "font-medium"}>{label}</span>
        <span className="tabular-nums">{formatDuration(durationMs)}</span>
        {hasThinking && (
          <ChevronRight
            size={14}
            aria-hidden
            className={`transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              expanded ? "rotate-90" : ""
            }`}
          />
        )}
      </button>

      {active && !expanded && lastLine && (
        <p className="mt-0.5 truncate text-muted/80" aria-hidden>
          {lastLine}
        </p>
      )}

      {hasThinking && (
        <div className="collapsible" data-open={expanded}>
          <div>
            <div
              ref={contentRef}
              className="mt-1.5 max-h-64 overflow-y-auto border-l-2 border-line py-0.5 pl-3.5 leading-relaxed whitespace-pre-wrap text-muted"
            >
              {thinkingText.trim()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
