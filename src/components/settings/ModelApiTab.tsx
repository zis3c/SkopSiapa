"use client";

import { ExternalLink, Trash2 } from "lucide-react";

export type ApiInfo = {
  model: string;
  host: string;
  session: string;
  temperature?: number;
  maxTokens?: number;
  configured?: boolean;
};

export function ModelApiTab({
  apiInfo,
  isOffline,
  threadCount,
  onRequestClear,
}: {
  apiInfo: ApiInfo | null;
  isOffline: boolean;
  threadCount: number;
  onRequestClear: () => void;
}) {
  const statusLabel = isOffline
    ? "Offline"
    : apiInfo?.configured === false
      ? "Missing API Key"
      : apiInfo
        ? "Active"
        : "Connecting";
  const statusOk = !isOffline && apiInfo?.configured !== false && !!apiInfo;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-line bg-bg/60 p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-muted">Active AI Configuration</p>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-0.5 text-[11px] font-medium text-ink-2">
            <span
              className={`h-1.5 w-1.5 rounded-full ${statusOk ? "bg-emerald-500" : "bg-danger"}`}
            />
            {statusLabel}
          </span>
        </div>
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
            <dt className="text-muted">Temperature</dt>
            <dd className="font-mono text-xs text-ink-2">{apiInfo?.temperature ?? 0.2}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted">Max Tokens</dt>
            <dd className="font-mono text-xs text-ink-2">{apiInfo?.maxTokens ?? 8000}</dd>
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
          <button
            type="button"
            onClick={onRequestClear}
            disabled={threadCount === 0}
            aria-label="Clear all chat history"
            title="Clear all chat history"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line text-danger transition-all duration-200 hover:bg-danger-soft active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trash2 size={15} aria-hidden />
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-bg/40 px-4 py-3 text-xs text-muted">
        <span>
          Built by <strong className="font-semibold text-ink">zis3c</strong>
        </span>
        <a
          href="https://github.com/zis3c/SkopSiapa"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-medium text-ink-2 transition-colors hover:text-ink"
        >
          <span>GitHub</span>
          <ExternalLink size={12} aria-hidden />
        </a>
      </div>
    </div>
  );
}

export function ClearHistoryView({
  threadCount,
  onCancel,
  onConfirm,
}: {
  threadCount: number;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-danger/25 bg-danger-soft p-4">
        <p className="text-sm font-medium text-danger">Delete all saved conversations?</p>
        <p className="mt-1 text-xs leading-relaxed text-ink-2">
          This will permanently remove {threadCount}{" "}
          {threadCount === 1 ? "conversation" : "conversations"} and the local answer cache from this browser.
        </p>
      </div>
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-line px-3.5 py-2 text-xs font-medium text-ink-2 transition-colors hover:bg-hover"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="inline-flex items-center gap-1.5 rounded-xl border border-danger/30 bg-danger-soft px-3.5 py-2 text-xs font-medium text-danger transition-colors hover:bg-danger/10"
        >
          <Trash2 size={13} aria-hidden />
          Confirm delete
        </button>
      </div>
    </div>
  );
}
