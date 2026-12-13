"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Cpu, Layers, X } from "lucide-react";
import { SCOPES, type Scope } from "@/lib/scopes";
import { t, type Lang } from "@/lib/lang";
import { useModalTransition } from "@/hooks/useModalTransition";
import { useScrollFade } from "@/hooks/useScrollFade";
import { RoleDetailView, RolesTab } from "./settings/RolesTab";
import { ClearHistoryView, ModelApiTab, type ApiInfo } from "./settings/ModelApiTab";


const commit = process.env.NEXT_PUBLIC_COMMIT_SHA || "dev";

export type { ApiInfo };

type Props = {
  isOpen: boolean;
  initialTab?: "roles" | "api";
  apiInfo: ApiInfo | null;
  isOffline: boolean;
  threadCount: number;
  lang: Lang;
  onLanguageChange: (lang: Lang) => void;
  onClose: () => void;
  onAsk: (text: string) => void;
  onClearAll: () => void;
};

export default function SettingsModal({
  isOpen,
  initialTab = "roles",
  apiInfo,
  isOffline,
  threadCount,
  lang,
  onLanguageChange,
  onClose,
  onAsk,
  onClearAll,
}: Props) {
  const [tab, setTab] = useState<"roles" | "api">(initialTab);
  const [activeScope, setActiveScope] = useState<Scope | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const { shouldRender, isVisible } = useModalTransition(isOpen, 340);
  const { ref: contentRef, canScrollDown, check: checkScrollFade } = useScrollFade<HTMLDivElement>();
  const [contentHeight, setContentHeight] = useState<number | undefined>(undefined);
  const [dragY, setDragY] = useState(0);
  const dragProgress = Math.min(1, dragY / 360);
  const dragStartYRef = useRef<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
      setActiveScope(null);
      setConfirmClear(false);
      setDragY(0);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (activeScope) setActiveScope(null);
        else onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus?.();
    };
  }, [isOpen, activeScope, onClose]);

  useEffect(() => {
    if (!shouldRender || !contentRef.current) return;
    const el = contentRef.current;
    const update = () => {
      const next = el.scrollHeight;
      if (next > 0) setContentHeight(next);
    };
    update();
    checkScrollFade();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldRender, tab, activeScope, confirmClear, checkScrollFade, contentRef]);

  if (!shouldRender) return null;

  const isSubView = !!activeScope || confirmClear;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <button
        type="button"
        aria-label="Close settings"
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
          dragY > 0 ? { transform: `translateY(${dragY}px)`, transition: "none" } : undefined
        }
        className={`relative flex max-h-[88dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-line bg-surface shadow-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform sm:rounded-3xl ${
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
            if (dragY > 85) onClose();
            setDragY(0);
            dragStartYRef.current = null;
          }}
          className="flex touch-none justify-center pt-2.5 pb-1 sm:hidden"
        >
          <span className="h-1 w-10 rounded-full bg-line-strong" aria-hidden />
        </div>

        <div className="flex items-center gap-3 border-b border-line px-4 py-3 sm:px-5 sm:py-4">
          {isSubView ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setActiveScope(null);
                  setConfirmClear(false);
                }}
                className="-ml-1.5 inline-flex h-8 items-center gap-1.5 rounded-xl px-2 text-xs font-medium text-ink-2 transition-colors hover:bg-hover hover:text-ink"
              >
                <ArrowLeft size={15} />
                <span>{t(lang, "Back", "Kembali")}</span>
              </button>
              <div className="min-w-0 flex-1 text-right sm:text-left">
                <h2 id="settings-title" className="truncate text-sm font-semibold">
                  {activeScope ? (lang === "ms" ? activeScope.nameMs : activeScope.name) : t(lang, "Clear chat history", "Padam sejarah sembang")}
                </h2>
              </div>
            </>
          ) : (
            <>
              <div className="min-w-0 flex-1">
                <h2 id="settings-title" className="text-sm font-semibold sm:text-base">
                  {t(lang, "Settings", "Tetapan")}
                </h2>
                <p className="text-[11px] text-muted sm:text-xs">
                  Built by zis3c · git:{commit}
                </p>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Close settings"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-muted transition-all duration-200 hover:bg-hover hover:text-ink active:scale-95"
              >
                <X size={18} />
              </button>
            </>
          )}
        </div>

        {!isSubView && (
          <div className="flex items-center gap-2 border-b border-line px-5 py-2 sm:px-6">
            <span className="text-[11px] font-medium text-muted">
              {t(lang, "Language", "Bahasa")}
            </span>
            <div className="ml-auto flex items-center gap-1 rounded-xl border border-line p-0.5">
              {(["en", "ms"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => onLanguageChange(option)}
                  aria-pressed={lang === option}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    lang === option ? "bg-subtle text-ink" : "text-muted hover:text-ink"
                  }`}
                >
                  {option === "en" ? "English" : "Bahasa Melayu"}
                </button>
              ))}
            </div>
          </div>
        )}

        {!isSubView && (
          <div className="flex gap-1.5 border-b border-line px-5 py-2 sm:px-6">
            <button
              type="button"
              onClick={() => setTab("roles")}
              aria-label={`Roles & Scopes (${SCOPES.length})`}
              title={`Roles & Scopes (${SCOPES.length})`}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-all duration-200 sm:py-1.5 sm:text-sm ${
                tab === "roles" ? "bg-subtle text-ink" : "text-muted hover:text-ink"
              }`}
            >
              <Layers size={16} aria-hidden />
              <span className="hidden sm:inline">{t(lang, `Roles & Scopes (${SCOPES.length})`, `Peranan & Skop (${SCOPES.length})`)}</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("api")}
              aria-label="Model & API"
              title="Model & API"
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-all duration-200 sm:py-1.5 sm:text-sm ${
                tab === "api" ? "bg-subtle text-ink" : "text-muted hover:text-ink"
              }`}
            >
              <Cpu size={16} aria-hidden />
              <span className="hidden sm:inline">{t(lang, "Model & API", "Model & API")}</span>
            </button>
          </div>
        )}

        <div
          className="min-h-0 overflow-hidden transition-[height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ height: contentHeight !== undefined ? `${contentHeight}px` : "auto" }}
        >
          <div
            ref={contentRef}
            onScroll={checkScrollFade}
            className="max-h-[68dvh] overflow-y-auto px-5 pt-4 pb-[max(2rem,env(safe-area-inset-bottom))] sm:p-6"
          >
            {confirmClear ? (
              <ClearHistoryView
                threadCount={threadCount}
                onCancel={() => setConfirmClear(false)}
                onConfirm={() => {
                  onClearAll();
                  setConfirmClear(false);
                }}
              />
            ) : activeScope ? (
              <RoleDetailView
                scope={activeScope}
                lang={lang}
                onAskExample={(text) => {
                  onClose();
                  onAsk(text);
                }}
              />
            ) : tab === "roles" ? (
              <RolesTab lang={lang} onSelectScope={setActiveScope} />
            ) : (
              <ModelApiTab
                apiInfo={apiInfo}
                isOffline={isOffline}
                threadCount={threadCount}
                onRequestClear={() => setConfirmClear(true)}
              />
            )}
          </div>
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
