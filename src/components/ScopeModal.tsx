"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { t, type Lang } from "@/lib/lang";
import { SCOPE_MS } from "@/lib/scopeMs";
import type { Scope } from "@/lib/scopes";
import { useModalTransition } from "@/hooks/useModalTransition";
import { useScrollFade } from "@/hooks/useScrollFade";

type Props = {
  scope: Scope | null;
  onClose: () => void;
  lang: Lang;
};

export default function ScopeModal({ scope, onClose, lang }: Props) {
  const { shouldRender, isVisible } = useModalTransition(!!scope, 320);
  const { ref: scrollRef, canScrollDown, check: checkScrollFade } = useScrollFade<HTMLDivElement>();
  const [dragY, setDragY] = useState(0);
  const [closingDrag, setClosingDrag] = useState(false);
  const dragStartYRef = useRef<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastScopeRef = useRef<Scope | null>(scope);
  if (scope) lastScopeRef.current = scope;
  const lastLangRef = useRef<Lang>(lang);
  if (scope) lastLangRef.current = lang;
  const activeScope = scope ?? lastScopeRef.current;
  const activeLang = scope ? lang : lastLangRef.current;
  const dragProgress = Math.min(1, dragY / 320);

  useEffect(() => {
    if (!scope) return;
    setClosingDrag(false);
    setDragY(0);
    const previousFocus = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus?.();
    };
  }, [scope, onClose]);

  useEffect(() => {
    if (scope) checkScrollFade();
  }, [scope, checkScrollFade]);

  if (!shouldRender || !activeScope) return null;

  const ms = SCOPE_MS[activeScope.id];
  const content =
    activeLang === "ms" && ms
      ? ms
      : { summary: activeScope.summary, tasks: activeScope.tasks };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scope-modal-title"
    >
      <button
        type="button"
            aria-label={t(activeLang, "Close", "Tutup")}
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-black/45"
        style={{
          transition:
            dragY > 0
              ? "none"
              : "opacity 300ms ease-out, backdrop-filter 300ms ease-out, -webkit-backdrop-filter 300ms ease-out",
          opacity: isVisible ? 1 - dragProgress * 0.85 : 0,
          backdropFilter: `blur(${isVisible ? 6 * (1 - dragProgress) : 0}px)`,
          WebkitBackdropFilter: `blur(${isVisible ? 6 * (1 - dragProgress) : 0}px)`,
        }}
      />
      <div
        style={
          closingDrag
            ? {
                transform: "translateY(100%)",
                opacity: 0,
                transition:
                  "transform 300ms cubic-bezier(0.22,1,0.36,1), opacity 260ms ease-out",
              }
            : dragY > 0
              ? { transform: `translateY(${dragY}px)`, transition: "none" }
              : undefined
        }
        className={`relative flex max-h-[85dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-line bg-surface shadow-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform sm:rounded-3xl ${
          isVisible
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-full scale-100 opacity-0 sm:translate-y-3 sm:scale-[0.97]"
        }`}
      >
        <div
          onTouchStart={(e) => {
            dragStartYRef.current = e.touches[0]?.clientY ?? null;
          }}
          onTouchMove={(e) => {
            if (dragStartYRef.current === null) return;
            const delta = (e.touches[0]?.clientY ?? 0) - dragStartYRef.current;
            if (delta > 0) setDragY(delta);
          }}
          onTouchEnd={() => {
            if (dragY > 85) {
              setClosingDrag(true);
              onClose();
            } else {
              setDragY(0);
            }
            dragStartYRef.current = null;
          }}
          className="flex touch-none justify-center pt-2.5 pb-1 sm:hidden"
        >
          <span className="h-1 w-10 rounded-full bg-line-strong" aria-hidden />
        </div>

        <div className="flex items-start gap-3 border-b border-line px-6 pb-4 pt-3.5 sm:px-7 sm:pt-5">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted">
              {activeScope.group === "MT"
                ? t(activeLang, "Supreme Council (MT)", "Majlis Tertinggi (MT)")
                : t(activeLang, "EXCO Bureau", "Biro EXCO")}
            </p>
            <h2 id="scope-modal-title" className="mt-0.5 text-base font-semibold leading-snug sm:text-lg">
              {activeLang === "ms" ? activeScope.nameMs : activeScope.name}
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
        aria-label={t(activeLang, "Close", "Tutup")}
            className="-mr-1.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-muted transition-all duration-200 hover:bg-hover hover:text-ink active:scale-95"
          >
            <X size={18} />
          </button>
        </div>

        <div
          ref={scrollRef}
          onScroll={checkScrollFade}
          className="min-h-0 flex-1 overflow-y-auto px-6 pt-5 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-7 sm:py-6"
        >
          <div className="rounded-2xl bg-subtle/70 px-3.5 py-2.5">
            <p className="text-[13px] leading-relaxed text-ink sm:text-sm">{content.summary}</p>
          </div>

          <h3 className="mt-4 text-[11px] font-medium uppercase tracking-wider text-muted">
            {t(activeLang, "Responsibilities", "Tanggungjawab")}
          </h3>
          <ol className="mt-2.5 space-y-2">
            {content.tasks.map((task, idx) => (
              <li key={task} className="flex gap-2.5 text-[13px] leading-relaxed text-ink-2 sm:text-sm">
                <span className="mt-[2px] font-mono text-[11px] font-semibold text-muted tabular-nums">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span>{task}</span>
              </li>
            ))}
          </ol>
        </div>

        <div
          aria-hidden
          className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 h-10 bg-gradient-to-t from-surface to-transparent transition-opacity duration-200 ${
            canScrollDown ? "opacity-100" : "opacity-0"
          }`}
        />
      </div>
    </div>
  );
}
