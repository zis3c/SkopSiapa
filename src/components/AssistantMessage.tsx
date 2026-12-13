"use client";

import { memo, useMemo, useState } from "react";
import Image from "next/image";
import { Check, Clock, Copy, RotateCcw, ServerCrash, ShieldAlert, WifiOff } from "lucide-react";
import { parsePartialAnswer, type PartialAnswer } from "@/lib/answer";
import type { Scope } from "@/lib/scopes";
import {
  answerToPlainText,
  formatDuration,
  formatTokens,
  type AssistantMessage as AssistantMessageType,
} from "@/lib/chat";
import ThinkingBlock from "./ThinkingBlock";
import AnswerCard from "./AnswerCard";
import { useTypewriter } from "@/hooks/useChatTimers";
import { t, type Lang } from "@/lib/lang";

type Props = {
  lang: Lang;
  message: AssistantMessageType;
  isNew: boolean;
  isLast: boolean;
  isBusy: boolean;
  onSelectScope: (scope: Scope, lang: Lang) => void;
  onRegenerate: () => void;
};

function AssistantMessage({
  lang,
  message,
  isNew,
  isLast,
  isBusy,
  onSelectScope,
  onRegenerate,
}: Props) {
  const isStreaming =
    message.status === "connecting" ||
    message.status === "thinking" ||
    message.status === "writing";
  const source = message.rawText || (message.answer ? JSON.stringify(message.answer) : "");
  const { text, finished } = useTypewriter(source, isNew);

  const displayAnswer: PartialAnswer | null = useMemo(() => {
    if (finished && message.answer) return message.answer;
    return parsePartialAnswer(text);
  }, [text, finished, message.answer]);

  const isTyping = isStreaming || !finished;
  const isThinkingActive = message.status === "connecting" || message.status === "thinking";
  const isComplete = !isTyping && message.status === "done";
  const msgLang = message.lang ?? lang;

  return (
    <article
      className="grid grid-cols-[22px_minmax(0,1fr)] items-start gap-x-1.5 gap-y-2 sm:gap-x-2"
      aria-busy={isTyping}
    >
      <Image
        src="/stem-logo.png"
        alt=""
        width={22}
        height={22}
        className="mt-[3px] h-5.5 w-5.5 shrink-0 object-contain"
      />
      <div className="min-w-0">
        {message.status !== "error" ? (
          <ThinkingBlock
            thinkingText={message.thinkingText}
            active={isThinkingActive}
            startedAt={message.startedAt}
            thinkingMs={message.thinkingMs ?? message.meta?.thinkingMs}
            fromCache={message.fromCache}
            lang={msgLang}
          />
        ) : (
          <span className="inline-block text-[13px] font-medium text-muted">SkopSiapa</span>
        )}
      </div>
      <div className="col-span-2 min-w-0 space-y-2 sm:col-span-1 sm:col-start-2">
        {displayAnswer && (message.status !== "error" || message.rawText) && (
          <AnswerCard
            answer={displayAnswer}
            isTyping={isTyping && !isThinkingActive}
            isComplete={isComplete}
            lang={msgLang}
            onSelectScope={onSelectScope}
          />
        )}

        {message.status === "writing" && !displayAnswer && (
          <p className="typing-cursor text-[15px]" aria-hidden />
        )}

        {message.status === "error" && (
          <ErrorCard
            code={message.errorCode}
            message={message.errorMessage}
            isBusy={isBusy}
            lang={lang}
            onRetry={onRegenerate}
          />
        )}

        {message.status === "stopped" && !isTyping && (
          <p className="text-[13px] text-muted">{t(lang, "Stopped before completion.", "Dihentikan sebelum selesai.")}</p>
        )}

        {!isTyping && (message.status === "done" || message.status === "stopped") && (
          <MetaBar
            message={message}
            isLast={isLast}
            isBusy={isBusy}
            lang={msgLang}
            onRegenerate={onRegenerate}
          />
        )}
      </div>
    </article>
  );
}

function ErrorCard({
  code,
  message,
  isBusy,
  lang,
  onRetry,
}: {
  code?: AssistantMessageType["errorCode"];
  message?: string;
  isBusy: boolean;
  lang: Lang;
  onRetry: () => void;
}) {
  const title =
    code === "offline"
      ? t(lang, "No internet connection", "Tiada sambungan internet")
      : code === "guardrail"
        ? t(lang, "Blocked by safety guardrails", "Disekat oleh guardrail keselamatan")
        : code === "ratelimit"
          ? t(lang, "Too many requests", "Terlalu banyak permintaan")
          : code === "llm"
            ? t(lang, "AI service unavailable", "Perkhidmatan AI tidak tersedia")
            : t(lang, "Could not get a response", "Tidak dapat jawapan");
  const Icon =
    code === "offline"
      ? WifiOff
      : code === "guardrail"
        ? ShieldAlert
        : code === "ratelimit"
          ? Clock
          : ServerCrash;

  return (
    <div className="enter rounded-2xl border border-danger/25 bg-danger-soft px-4 py-3.5">
      <div className="flex items-center gap-2 text-danger">
        <Icon size={15} aria-hidden />
        <p className="text-sm font-medium">{title}</p>
      </div>
      <p className="mt-1 text-sm leading-relaxed text-ink-2">
        {message || t(lang, "An unexpected error occurred. Please try again.", "Ralat tidak dijangka berlaku. Cuba lagi.")}
      </p>
      <button
        type="button"
        onClick={onRetry}
        disabled={isBusy}
        className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3 text-sm font-medium transition-all duration-200 hover:bg-hover active:scale-95 disabled:opacity-50"
      >
        <RotateCcw size={14} aria-hidden />
        {t(lang, "Try again", "Cuba lagi")}
      </button>
    </div>
  );
}

function MetaBar({
  message,
  isLast,
  isBusy,
  lang,
  onRegenerate,
}: {
  message: AssistantMessageType;
  isLast: boolean;
  isBusy: boolean;
  lang: Lang;
  onRegenerate: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const meta = message.meta;

  const handleCopy = async () => {
    if (!message.answer) return;
    try {
      await navigator.clipboard.writeText(answerToPlainText(message.answer));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard blocked
    }
  };

  const buttonClass =
    "flex h-7 w-7 items-center justify-center rounded-lg text-muted transition-all duration-200 hover:bg-hover hover:text-ink active:scale-95 disabled:opacity-40";

  return (
    <div className="-mt-0.5 flex flex-wrap items-center gap-x-0.5 gap-y-1">
      {message.answer && (
        <button
          type="button"
          onClick={handleCopy}
          className={buttonClass}
          aria-label="Copy answer"
          title="Copy"
        >
          {copied ? <Check size={15} /> : <Copy size={15} />}
        </button>
      )}
      {isLast && (
        <button
          type="button"
          onClick={onRegenerate}
          disabled={isBusy}
          className={buttonClass}
          aria-label="Regenerate answer"
          title="Regenerate"
        >
          <RotateCcw size={15} />
        </button>
      )}

      {meta && (
        <dl className="ml-1.5 hidden flex-wrap items-center gap-x-2.5 gap-y-1 text-xs tabular-nums text-muted sm:flex">
          {message.fromCache ? (
            <div className="flex gap-1">
              <dt>{t(lang, "Cached", "Cache")}</dt>
              <dd className="sr-only">yes</dd>
            </div>
          ) : (
            <>
              <div className="flex gap-1" title="Time from submit until answer started streaming">
                <dt>{t(lang, "Thought", "Fikir")}</dt>
                <dd className="text-ink-2">{formatDuration(meta.thinkingMs)}</dd>
              </div>
              <div className="flex gap-1" title="Total response time">
                <dt>{t(lang, "Total", "Jumlah")}</dt>
                <dd className="text-ink-2">{formatDuration(meta.totalMs)}</dd>
              </div>
              <div
                className="flex gap-1"
                title={
                  meta.estimated
                    ? "Estimated, model did not return token usage"
                    : `Input ${meta.inputTokens} · Thinking ${meta.thinkingTokens} · Output ${
                        meta.outputTokens - meta.thinkingTokens
                      }`
                }
              >
                <dd className="text-ink-2">
                  {meta.estimated ? "~" : ""}
                  {formatTokens(meta.outputTokens)}
                </dd>
                <dt>tok</dt>
              </div>
              {meta.tokensPerSec > 0 && (
                <div className="flex gap-1" title="Output throughput">
                  <dd className="text-ink-2">{Math.round(meta.tokensPerSec)}</dd>
                  <dt>tok/s</dt>
                </div>
              )}
            </>
          )}
        </dl>
      )}
    </div>
  );
}

export default memo(AssistantMessage);
