"use client";

import Script from "next/script";
import { ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

type TurnstileWidgetId = string;
type TurnstileApi = {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      action: string;
      appearance?: "always" | "execute" | "interaction-only";
      theme?: "light" | "dark" | "auto";
      callback: (token: string) => void;
      "expired-callback"?: () => void;
      "error-callback"?: () => void;
      "before-interactive-callback"?: () => void;
      "after-interactive-callback"?: () => void;
    },
  ) => TurnstileWidgetId;
  reset: (widgetId: TurnstileWidgetId) => void;
  remove: (widgetId: TurnstileWidgetId) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SITEKEY = process.env.NEXT_PUBLIC_TURNSTILE_SITEKEY || "";

export function TurnstileWidget({
  onTokenChange,
  resetRef,
  theme = "auto",
}: {
  onTokenChange: (token: string) => void;
  resetRef: React.MutableRefObject<(() => void) | null>;
  theme?: "light" | "dark" | "auto";
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<TurnstileWidgetId | null>(null);
  const [showModal, setShowModal] = useState(false);

  const renderWidget = useCallback(() => {
    if (!SITEKEY || !containerRef.current || !window.turnstile || widgetIdRef.current !== null) return;
    widgetIdRef.current = window.turnstile.render(containerRef.current, {
      sitekey: SITEKEY,
      action: "ask",
      appearance: "interaction-only",
      theme,
      callback: (token) => {
        onTokenChange(token);
        setShowModal(false);
      },
      "expired-callback": () => onTokenChange(""),
      "error-callback": () => {
        onTokenChange("");
        setShowModal(false);
      },
      "before-interactive-callback": () => setShowModal(true),
      "after-interactive-callback": () => setShowModal(false),
    });
  }, [onTokenChange, theme]);

  useEffect(() => {
    renderWidget();
    resetRef.current = () => {
      onTokenChange("");
      setShowModal(false);
      if (widgetIdRef.current !== null && window.turnstile) {
        window.turnstile.reset(widgetIdRef.current);
      }
    };
    return () => {
      resetRef.current = null;
      if (widgetIdRef.current !== null && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, [renderWidget, onTokenChange, resetRef]);

  if (!SITEKEY) return null;

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onReady={renderWidget}
      />
      <div
        role={showModal ? "dialog" : undefined}
        aria-modal={showModal ? true : undefined}
        aria-label={showModal ? "Security check" : undefined}
        className={
          showModal
            ? "fixed inset-0 z-50 flex items-center justify-center bg-bg/65 p-4 backdrop-blur-md transition-opacity duration-200"
            : "pointer-events-none fixed -left-[9999px] top-0 opacity-0"
        }
      >
        <div
          className={
            showModal
              ? "w-full max-w-sm rounded-3xl border border-line bg-surface p-6 text-center shadow-2xl"
              : undefined
          }
        >
          {showModal && (
            <div className="mb-4 flex flex-col items-center">
              <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-2xl border border-line bg-subtle text-accent">
                <ShieldCheck size={18} aria-hidden />
              </div>
              <h2 className="text-base font-semibold text-ink">Quick security check</h2>
              <p className="mt-1 text-xs text-muted">
                Verify you are human to continue chatting with SkopSiapa.
              </p>
            </div>
          )}
          <div ref={containerRef} className="flex justify-center" />
        </div>
      </div>
    </>
  );
}
