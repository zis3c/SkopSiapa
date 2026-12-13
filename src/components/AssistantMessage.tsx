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

type Props = {
  message: AssistantMessageType;
  isNew: boolean;
  isLast: boolean;
  isBusy: boolean;
  onSelectScope: (scope: Scope) => void;
  onRegenerate: () => void;
};

function AssistantMessage({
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
  const sampleText = `${displayAnswer?.recommendations[0]?.reason ?? ""} ${displayAnswer?.note ?? ""} ${message.question}`;
  const isMalay = /\b(sapa|siapa|urus|untuk|kerja|program|saya|awak|kau|yg|yang|tak|tanya|persatuan)\b/i.test(
    sampleText,
  );

  return (
    <article
      className="grid grid-cols-[22px_minmax(0,1fr)] items-start gap-x-2.5 gap-y-2.5 sm:gap-x-3.5"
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
            isMalay={isMalay}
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
            onRetry={onRegenerate}
          />
        )}

        {message.status === "stopped" && !isTyping && (
          <p className="text-[13px] text-muted">Stopped before completion.</p>
        )}

        {!isTyping && (message.status === "done" || message.status === "stopped") && (
          <MetaBar
            message={message}
            isLast={isLast}
            isBusy={isBusy}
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
  onRetry,
}: {
  code?: AssistantMessageType["errorCode"];
  message?: string;
  isBusy: boolean;
  onRetry: () => void;
}) {
  const title =
    code === "offline"
      ? "No internet connection"
      : code === "guardrail"
        ? "Blocked by safety guardrails"
        : code === "ratelimit"
          ? "Too many requests"
          : code === "llm"
            ? "AI service unavailable"
            : "Could not get a response";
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
        {message || "An unexpected error occurred. Please try again."}
      </p>
      <button
        type="button"
        onClick={onRetry}
        disabled={isBusy}
        className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3 text-sm font-medium transition-all duration-200 hover:bg-hover active:scale-95 disabled:opacity-50"
      >
        <RotateCcw size={14} aria-hidden />
        Try again
      </button>
    </div>
  );
}

function MetaBar({
  message,
  isLast,
  isBusy,
  onRegenerate,
}: {
  message: AssistantMessageType;
  isLast: boolean;
  isBusy: boolean;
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
              <dt>Cached</dt>
              <dd className="sr-only">yes</dd>
            </div>
          ) : (
            <>
              <div className="flex gap-1" title="Time from submit until answer started streaming">
                <dt>Thought</dt>
                <dd className="text-ink-2">{formatDuration(meta.thinkingMs)}</dd>
              </div>
              <div className="flex gap-1" title="Total response time">
                <dt>Total</dt>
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
