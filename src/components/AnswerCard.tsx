"use client";

import { Info } from "lucide-react";
import { getScope, type Scope } from "@/lib/scopes";
import type { PartialAnswer } from "@/lib/answer";

type Props = {
  answer: PartialAnswer;
  isTyping: boolean;
  isComplete: boolean;
  isMalay?: boolean;
  onSelectScope: (scope: Scope) => void;
};

export default function AnswerCard({
  answer,
  isTyping,
  isComplete,
  isMalay = false,
  onSelectScope,
}: Props) {
  const cards = answer.recommendations
    .map((rec) => ({ ...rec, info: getScope(rec.scope) }))
    .filter((rec): rec is typeof rec & { info: Scope } => !!rec.info);
  const primaryId = answer.primary ?? cards[0]?.scope;
  const primary = cards.find((c) => c.scope === primaryId);
  const secondary = cards.filter((c) => c !== primary);

  const cursorTarget = !isTyping
    ? null
    : answer.note
      ? "note"
      : answer.steps.length
        ? `step-${answer.steps.length - 1}`
        : cards.length
          ? `reason-${cards[cards.length - 1].scope}`
          : "start";
  const cursorClass = (id: string) => (cursorTarget === id ? " typing-cursor" : "");

  if (isComplete && cards.length === 0) {
    return (
      <div className="enter rounded-2xl border border-line bg-surface p-4">
        <p className="text-[15px] leading-relaxed text-ink-2">
          {answer.note ||
            (isMalay
              ? "Saya SkopSiapa, pembantu AI untuk rujukan skop kerja MT dan EXCO Persatuan STEM USAS yang disediakan untuk Madam Yan bagi Sem 1 2026/2027."
              : "I am SkopSiapa, the AI assistant for Persatuan STEM USAS task and role routing prepared for Madam Yan for Sem 1 2026/2027.")}
        </p>
      </div>
    );
  }

  const roleName = (s: Scope) => (isMalay ? s.nameMs : s.name);
  const groupLabel = (g: Scope["group"]) =>
    g === "MT" ? (isMalay ? "Majlis Tertinggi (MT)" : "Supreme Council (MT)") : "EXCO";

  return (
    <div className="space-y-5">
      {cursorTarget === "start" && <p className="typing-cursor text-[15px] text-muted" aria-hidden />}

      {primary && (
        <section className="enter">
          <button
            type="button"
            onClick={() => onSelectScope(primary.info)}
            className="group w-full rounded-2xl border border-line bg-surface p-4 text-left transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-line-strong active:scale-[0.995]"
          >
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted">
                  {isMalay ? "Cadangan utama" : "Primary recommendation"} · {groupLabel(primary.info.group)}
                </p>
                <p className="mt-0.5 text-[17px] font-semibold leading-snug">{roleName(primary.info)}</p>
              </div>
              {primary.confidence !== null && (
                <ConfidenceBar value={primary.confidence} isPrimary />
              )}
            </div>
            <p
              className={`mt-2.5 text-[15px] leading-relaxed text-ink-2${cursorClass(
                `reason-${primary.scope}`,
              )}`}
            >
              {primary.reason}
            </p>
            <p className="mt-3 text-xs font-medium text-muted transition-colors group-hover:text-ink">
              {isMalay ? "Lihat skop kerja penuh" : "View full role scope"}
            </p>
          </button>
        </section>
      )}

      {secondary.length > 0 && (
        <section className="enter">
          <h3 className="text-xs font-medium text-muted">
            {isMalay ? "Juga berkaitan" : "Also relevant"}
          </h3>
          <ul className="mt-2 divide-y divide-line rounded-2xl border border-line">
            {secondary.map((item) => (
              <li key={item.scope}>
                <button
                  type="button"
                  onClick={() => onSelectScope(item.info)}
                  className="w-full px-4 py-3 text-left transition-colors duration-200 first:rounded-t-2xl last:rounded-b-2xl hover:bg-subtle"
                >
                  <span className="flex items-center gap-3">
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">
                      {roleName(item.info)}
                    </span>
                    {item.confidence !== null && <ConfidenceBar value={item.confidence} />}
                  </span>
                  <span
                    className={`mt-1 block text-sm leading-relaxed text-muted${cursorClass(
                      `reason-${item.scope}`,
                    )}`}
                  >
                    {item.reason}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {answer.steps.length > 0 && (
        <section className="enter">
          <h3 className="text-xs font-medium text-muted">
            {isMalay ? "Langkah seterusnya" : "Next steps"}
          </h3>
          <ol className="mt-2.5 space-y-2.5">
            {answer.steps.map((step, index) => (
              <li key={index} className="flex gap-3 text-[15px] leading-relaxed">
                <span
                  className="mt-[3px] flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-subtle text-[11px] font-semibold tabular-nums text-ink-2"
                  aria-hidden
                >
                  {index + 1}
                </span>
                <span className={`min-w-0 text-ink-2${cursorClass(`step-${index}`)}`}>{step}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {answer.note && (
        <section className="enter flex gap-2.5 rounded-2xl bg-subtle px-3.5 py-3">
          <Info size={16} className="mt-0.5 shrink-0 text-muted" aria-hidden />
          <p className={`text-sm leading-relaxed text-ink-2${cursorClass("note")}`}>{answer.note}</p>
        </section>
      )}
    </div>
  );
}

function ConfidenceBar({ value, isPrimary }: { value: number; isPrimary?: boolean }) {
  return (
    <span className="flex shrink-0 items-center gap-2" title={`Confidence ${value}%`}>
      <span className="h-1.5 w-12 overflow-hidden rounded-full bg-subtle" aria-hidden>
        <span
          className={`block h-full rounded-full transition-[width] duration-500 ${
            isPrimary ? "bg-accent" : "bg-line-strong"
          }`}
          style={{ width: `${value}%` }}
        />
      </span>
      <span
        className={`text-xs font-medium tabular-nums ${
          isPrimary ? "text-accent-text" : "text-muted"
        }`}
      >
        {value}%
      </span>
      <span className="sr-only">confidence</span>
    </span>
  );
}
