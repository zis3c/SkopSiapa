"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { ArrowUp, FileText, Plus, Square, X } from "lucide-react";
import { sanitizeDocument } from "@/lib/answer";

export type AttachedDocument = { name: string; content: string };

type Props = {
  value: string;
  onChange: (value: string) => void;
  document: AttachedDocument | null;
  onChangeDocument: (doc: AttachedDocument | null) => void;
  modelName?: string;
  onSubmit: () => void;
  onStop: () => void;
  isBusy: boolean;
  autoFocus?: boolean;
};

const MAX_CHARS = 500;
const MAX_FILE_BYTES = 32 * 1024;

const Composer = forwardRef<HTMLTextAreaElement | null, Props>(function Composer(
  { value, onChange, document, onChangeDocument, modelName, onSubmit, onStop, isBusy, autoFocus },
  ref,
) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  useImperativeHandle(ref, () => textareaRef.current as HTMLTextAreaElement);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 200) + "px";
  }, [value]);

  const canSubmit = value.trim().length > 0 && !isBusy;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/\.(txt|md|csv|json)$/i.test(file.name)) {
      setFileError("Only .txt, .md, .csv, or .json files are supported.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setFileError("File is too large (max 32 KB).");
      return;
    }
    try {
      const rawText = await file.text();
      const cleaned = sanitizeDocument({ name: file.name, content: rawText });
      if (!cleaned) {
        setFileError("File is empty or unreadable.");
        return;
      }
      onChangeDocument(cleaned);
    } catch {
      setFileError("Could not read the selected file.");
    }
  };

  return (
    <div className="composer-shell">
      <div className="rounded-3xl bg-surface">
        {document && (
          <div className="flex items-center gap-2 px-3.5 pt-3">
            <span className="enter inline-flex max-w-full items-center gap-1.5 rounded-xl border border-line bg-subtle px-2.5 py-1 text-xs text-ink-2">
              <FileText size={13} className="shrink-0 text-accent-text" aria-hidden />
              <span className="truncate">{document.name}</span>
              <button
                type="button"
                onClick={() => onChangeDocument(null)}
                aria-label="Remove attached document"
                className="ml-0.5 rounded-md p-0.5 text-muted transition-colors hover:bg-hover hover:text-ink"
              >
                <X size={12} />
              </button>
            </span>
          </div>
        )}

        {fileError && (
          <p className="px-4 pt-2.5 text-xs text-danger" role="alert">
            {fileError}
          </p>
        )}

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
          placeholder="Ask who should handle a task or situation..."
          aria-label="Ask a question"
          className="block max-h-[200px] min-h-[48px] w-full resize-none bg-transparent px-4 pt-3.5 pb-1 text-[15px] leading-relaxed outline-none placeholder:text-muted"
        />

        <div className="flex items-center gap-2 px-2.5 pb-2.5">
          <input
            ref={fileInputRef}
            id="composer-file-upload"
            type="file"
            accept=".txt,.md,.csv,.json,text/plain,text/markdown,text/csv,application/json"
            onChange={handleFileChange}
            className="sr-only"
          />
          <label
            htmlFor="composer-file-upload"
            title="Attach text file (.txt, .md, .csv, .json)"
            aria-label="Attach document"
            className={`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted transition-all duration-200 hover:bg-hover hover:text-ink active:scale-95 ${
              isBusy ? "pointer-events-none opacity-40" : ""
            }`}
          >
            <Plus size={17} />
          </label>

          <div className="min-w-0 flex-1 text-xs text-muted">
            {value.length > 400 && (
              <span className="tabular-nums">
                {value.length}/{MAX_CHARS}
              </span>
            )}
          </div>

          {modelName && (
            <span className="pointer-events-none inline-flex h-8 select-none items-center gap-1.5 rounded-full border border-line bg-subtle/70 px-3 font-mono text-xs text-ink-2">
              <span className="truncate">{modelName}</span>
              <span className="block-cursor shrink-0" aria-hidden />
            </span>
          )}

          {isBusy ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop generating"
              title="Stop"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink text-bg transition-all duration-200 hover:opacity-85 active:scale-95"
            >
              <Square size={11} fill="currentColor" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSubmit}
              disabled={!canSubmit}
              aria-label="Send question"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-accent-ink transition-all duration-200 hover:opacity-90 active:scale-95 disabled:cursor-not-allowed disabled:bg-subtle disabled:text-muted"
            >
              <ArrowUp size={16} strokeWidth={2.25} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
});

export default Composer;
