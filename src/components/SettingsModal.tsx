"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronRight, Cpu, Layers, Trash2, X } from "lucide-react";
import { SCOPES, type Scope } from "@/lib/scopes";

export type ApiInfo = {
  model: string;
  host: string;
  session: string;
};

type Props = {
  initialTab?: "roles" | "api";
  apiInfo: ApiInfo | null;
  threadCount: number;
  onClose: () => void;
  onSelectScope: (scope: Scope) => void;
  onClearAll: () => void;
};

export default function SettingsModal({
  initialTab = "roles",
  apiInfo,
  threadCount,
  onClose,
  onSelectScope,
  onClearAll,
}: Props) {
  const [tab, setTab] = useState<"roles" | "api">(initialTab);
  const [confirmClear, setConfirmClear] = useState(false);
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

  const mtScopes = SCOPES.filter((s) => s.group === "MT");
  const excoScopes = SCOPES.filter((s) => s.group === "EXCO");

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <button
        type="button"
        aria-label="Close settings"
        tabIndex={-1}
        onClick={requestClose}
        className={`absolute inset-0 cursor-default bg-black/40 backdrop-blur-[2px] ${
          isClosing ? "backdrop-exit" : "backdrop-enter"
        }`}
      />
      <div
        className={`relative flex max-h-[85dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-line bg-surface shadow-2xl sm:rounded-3xl ${
          isClosing ? "modal-exit" : "modal-enter"
        }`}
      >
        <div className="flex items-center gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0 flex-1">
            <h2 id="settings-title" className="text-base font-semibold">
              Settings
            </h2>
            <p className="text-xs text-muted">Persatuan STEM USAS · Session 2026/2027</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={requestClose}
            aria-label="Close settings"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-muted transition-all duration-200 hover:bg-hover hover:text-ink active:scale-95"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex gap-1 border-b border-line px-5 py-2">
          <button
            type="button"
            onClick={() => setTab("roles")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium transition-all duration-200 ${
              tab === "roles" ? "bg-subtle text-ink" : "text-muted hover:text-ink"
            }`}
          >
            <Layers size={15} aria-hidden />
            Roles &amp; Scopes ({SCOPES.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("api")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium transition-all duration-200 ${
              tab === "api" ? "bg-subtle text-ink" : "text-muted hover:text-ink"
            }`}
          >
            <Cpu size={15} aria-hidden />
            Model &amp; API
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          {tab === "roles" ? (
            <div className="space-y-5">
              <ScopeGroup
                title="Supreme Council (MT)"
                scopes={mtScopes}
                onSelect={(s) => {
                  onClose();
                  onSelectScope(s);
                }}
              />
              <ScopeGroup
                title="EXCO Bureaus"
                scopes={excoScopes}
                onSelect={(s) => {
                  onClose();
                  onSelectScope(s);
                }}
              />
            </div>
          ) : (
            <div className="space-y-5">
              <div className="rounded-2xl border border-line bg-bg/60 p-4">
                <p className="text-xs font-medium text-muted">Active AI Configuration</p>
                <dl className="mt-3 space-y-2.5 text-sm">
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-muted">Model</dt>
                    <dd className="rounded-lg bg-subtle px-2.5 py-0.5 font-mono text-xs font-medium text-ink">
                      {apiInfo?.model ?? "Loading..."}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-muted">API Provider</dt>
                    <dd className="font-mono text-xs text-ink-2">{apiInfo?.host ?? "-"}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-muted">Session ID</dt>
                    <dd className="font-mono text-xs text-ink-2">{apiInfo?.session ?? "-"}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-muted">Temperature / Max Tokens</dt>
                    <dd className="font-mono text-xs text-ink-2">0.2 · 2000</dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-2xl border border-line p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">Local Chat History &amp; Cache</p>
                    <p className="text-xs text-muted">
                      {threadCount} {threadCount === 1 ? "conversation" : "conversations"} stored in this browser.
                    </p>
                  </div>
                  {!confirmClear ? (
                    <button
                      type="button"
                      onClick={() => setConfirmClear(true)}
                      disabled={threadCount === 0}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-line px-3 py-1.5 text-xs font-medium text-danger transition-all duration-200 hover:bg-danger-soft disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Trash2 size={14} aria-hidden />
                      Clear all
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConfirmClear(false)}
                        className="rounded-xl px-2.5 py-1.5 text-xs text-muted hover:bg-hover"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClearAll();
                          setConfirmClear(false);
                        }}
                        className="rounded-xl bg-danger px-3 py-1.5 text-xs font-medium text-white transition-opacity hover:opacity-90"
                      >
                        Confirm
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ScopeGroup({
  title,
  scopes,
  onSelect,
}: {
  title: string;
  scopes: Scope[];
  onSelect: (s: Scope) => void;
}) {
  return (
    <div>
      <p className="mb-2 text-xs font-medium text-muted">{title}</p>
      <ul className="divide-y divide-line rounded-2xl border border-line">
        {scopes.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => onSelect(s)}
              className="group flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors first:rounded-t-2xl last:rounded-b-2xl hover:bg-subtle"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-ink">{s.name}</span>
                <span className="block truncate text-xs text-muted">{s.summary}</span>
              </span>
              <ChevronRight
                size={15}
                className="shrink-0 text-muted transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-ink"
                aria-hidden
              />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
