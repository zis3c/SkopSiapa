"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import type { Scope } from "@/lib/scopes";

type Props = {
  scope: Scope;
  onClose: () => void;
  onAsk: (text: string) => void;
};

export default function ScopeModal({ scope, onClose, onAsk }: Props) {
  const [isClosing, setIsClosing] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  const requestClose = () => {
    if (isClosing) return;
    setIsClosing(true);
    window.setTimeout(onClose, 180);
  };

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") requestClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus?.();
    };
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scope-modal-title"
    >
      <button
        type="button"
        aria-label="Close"
        tabIndex={-1}
        onClick={requestClose}
        className={`absolute inset-0 cursor-default bg-black/40 backdrop-blur-[2px] ${
          isClosing ? "backdrop-exit" : "backdrop-enter"
        }`}
      />
      <div
        className={`relative flex max-h-[85dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-line bg-surface shadow-2xl sm:rounded-3xl ${
          isClosing ? "modal-exit" : "modal-enter"
        }`}
      >
        <div className="flex items-start gap-3 px-5 pb-3 pt-5">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted">
              {scope.group === "MT" ? "Supreme Council (MT)" : "EXCO Bureau"}
            </p>
            <h2 id="scope-modal-title" className="mt-0.5 text-lg font-semibold leading-snug">
              {scope.name}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">{scope.summary}</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={requestClose}
            aria-label="Close"
            className="-mr-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-muted transition-all duration-200 hover:bg-hover hover:text-ink active:scale-95"
          >
            <X size={18} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">
          <h3 className="text-xs font-medium text-muted">Responsibilities</h3>
          <ul className="mt-2 space-y-2">
            {scope.tasks.map((task) => (
              <li key={task} className="flex gap-2.5 text-sm leading-relaxed text-ink-2">
                <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-muted" aria-hidden />
                <span>{task}</span>
              </li>
            ))}
          </ul>

          <h3 className="mt-5 text-xs font-medium text-muted">Example tasks (click to ask)</h3>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {scope.examples.map((example) => (
              <li key={example}>
                <button
                  type="button"
                  onClick={() => onAsk(`Who should handle: ${example}?`)}
                  className="rounded-xl border border-line px-2.5 py-1.5 text-left text-xs text-ink-2 transition-all duration-200 hover:border-line-strong hover:bg-subtle active:scale-[0.98]"
                >
                  {example}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
