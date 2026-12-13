"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { ArrowUp } from "lucide-react";
import { t, type Lang } from "@/lib/lang";
import { MAX_QUESTION_CHARS } from "@/lib/answer";

type Props = {
  lang?: Lang;
  value: string;
  onChange: (value: string) => void;
  modelName?: string;
  isOffline?: boolean;
  isConfigured?: boolean;
  onSubmit: () => void;
  onStop: () => void;
  isBusy: boolean;
  autoFocus?: boolean;
};

const MAX_CHARS = MAX_QUESTION_CHARS;

const Composer = forwardRef<HTMLTextAreaElement | null, Props>(function Composer(
  { value, onChange, modelName, isOffline, isConfigured = true, onSubmit, onStop, isBusy, autoFocus, lang = "en" },
  ref,
) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  useImperativeHandle(ref, () => textareaRef.current as HTMLTextAreaElement);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 200) + "px";
  }, [value]);

  const canSubmit = value.trim().length > 0 && !isBusy;
  const statusOk = !isOffline && isConfigured;
  const statusTitle = isOffline
    ? t(lang, "Offline", "Offline")
    : !isConfigured
      ? t(lang, "API key missing", "Kunci API tiada")
      : t(lang, `Active (${modelName ?? "AI"})`, `Aktif (${modelName ?? "AI"})`);

  return (
    <div className="composer-shell">
      <textarea
        ref={textareaRef}
        rows={1}
        value={value}
        maxLength={MAX_CHARS}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            if (canSubmit) onSubmit();
          }
        }}
        placeholder={t(lang, "Ask who should handle a task or situation...", "Tanya sapa patut uruskan sesuatu tugasan...")}
        aria-label={t(lang, "Ask a question", "Tanya soalan")}
        className="block max-h-[200px] min-h-[46px] w-full resize-none bg-transparent px-4 pt-3.5 pb-1.5 text-[15px] leading-relaxed outline-none placeholder:text-muted sm:min-h-[50px]"
      />

      <div className="flex items-center gap-2 px-3 pb-2.5">
        <div className="min-w-0 flex-1 pl-1 text-xs text-muted">
          {value.length > MAX_CHARS - 100 ? (
            <span className="tabular-nums">
              {value.length}/{MAX_CHARS}
            </span>
          ) : (
            <span className="hidden sm:inline">{t(lang, "Enter to send, Shift + Enter for new line", "Enter untuk hantar, Shift + Enter untuk baris baru")}</span>
          )}
        </div>

        {modelName && (
          <span
            title={statusTitle}
            className="inline-flex h-8 cursor-not-allowed select-none items-center gap-1.5 rounded-full border border-line bg-subtle/70 px-2.5 font-mono text-[10px] text-ink-2 sm:gap-2 sm:px-3 sm:text-xs"
          >
            <span
              className={`h-1 w-1 shrink-0 rounded-full sm:h-1.5 sm:w-1.5 ${
                statusOk ? "bg-emerald-500" : "bg-danger"
              }`}
              aria-hidden
            />
            <span className="truncate">{modelName}</span>
          </span>
        )}

        {isBusy ? (
          <button
            type="button"
            onClick={onStop}
            aria-label={t(lang, "Stop generating", "Hentikan penjanaan")}
            title={t(lang, "Stop", "Hentikan")}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-bg transition-opacity duration-200 hover:opacity-85 active:scale-95 sm:h-8 sm:w-8"
          >
            <span className="h-2.5 w-2.5 rounded-[2px] bg-current" aria-hidden />
          </button>
        ) : (
          <button
            type="button"
            onClick={onSubmit}
            disabled={!canSubmit}
            aria-label={t(lang, "Send question", "Hantar soalan")}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e2a647] text-[#1c1b19] transition-all duration-200 hover:bg-[#ebb763] active:scale-95 disabled:cursor-not-allowed disabled:bg-subtle disabled:text-muted sm:h-8 sm:w-8"
          >
            <ArrowUp size={16} strokeWidth={2.25} />
          </button>
        )}
      </div>
    </div>
  );
});

export default Composer;
