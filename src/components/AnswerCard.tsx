"use client";

import { Info } from "lucide-react";
import { getScope, SCOPES, type Scope } from "@/lib/scopes";
import { t, type Lang } from "@/lib/lang";
import type { PartialAnswer } from "@/lib/answer";

const ROLE_PATTERN = new RegExp(
  `(${SCOPES.flatMap((s) => [s.name, s.nameMs])
    .sort((a, b) => b.length - a.length)
    .map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|")})`,
  "gi",
);

function renderWithBoldRoles(text: string) {
  const parts = text.split(ROLE_PATTERN);
  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <strong key={idx} className="font-semibold text-ink">
        {part}
      </strong>
    ) : (
      part
    ),
  );
}

function cleanReason(reason: string, info: Scope): string {
  let text = reason.trim();
  for (const label of [info.name, info.nameMs]) {
    const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`^${escaped}\\s*[:,-]?\\s*`, "i");
    if (re.test(text)) {
      text = text.replace(re, "");
      break;
    }
  }
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : reason;
}

type Props = {
  answer: PartialAnswer;
  isTyping: boolean;
  isComplete: boolean;
  lang: Lang;
  onSelectScope: (scope: Scope, lang: Lang) => void;
};

export default function AnswerCard({
  answer,
  isTyping,
  isComplete,
  lang,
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

  if (cards.length === 0 && (isComplete || answer.note)) {
    const text =
      answer.note ||
      t(
        lang,
        "I am SkopSiapa, the AI assistant for Persatuan STEM USAS task and role routing prepared for Madam Yan for Sem 1 2026/2027.",
        "Saya SkopSiapa, pembantu AI untuk rujukan skop kerja MT dan EXCO Persatuan STEM USAS yang disediakan untuk Madam Yan bagi Sem 1 2026/2027.",
      );
    return (
      <p className={`enter text-[13px] leading-relaxed text-ink sm:text-[15px]${cursorClass("note")}`}>
        {renderWithBoldRoles(text)}
      </p>
    );
  }

  const roleName = (s: Scope) => (lang === "ms" ? s.nameMs : s.name);
  const groupLabel = (g: Scope["group"]) =>
    g === "MT" ? t(lang, "Supreme Council (MT)", "Majlis Tertinggi (MT)") : "EXCO";

  return (
    <div className="space-y-5">
      {cursorTarget === "start" && <p className="typing-cursor text-[15px] text-muted" aria-hidden />}

      {primary && (
        <section className="enter">
          <button
            type="button"
            onClick={() => onSelectScope(primary.info, lang)}
            className="group w-full rounded-2xl border border-line bg-surface p-4 text-left transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-line-strong active:scale-[0.995]"
          >
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted">
                  {t(lang, "Primary recommendation", "Cadangan utama")} · {groupLabel(primary.info.group)}
                </p>
                <p className="mt-0.5 text-[13px] font-semibold leading-snug sm:text-sm">
                  {roleName(primary.info)}
                </p>
              </div>
              {primary.confidence !== null && (
                <ConfidenceBar value={primary.confidence} isPrimary />
              )}
            </div>
            <p
              className={`mt-1.5 text-[13px] leading-relaxed text-ink-2 sm:text-sm${cursorClass(
                `reason-${primary.scope}`,
              )}`}
            >
              {renderWithBoldRoles(cleanReason(primary.reason, primary.info))}
            </p>
            <p className="mt-2.5 text-[11px] font-medium text-muted transition-colors group-hover:text-ink sm:mt-3 sm:text-xs">
              {t(lang, "View full role scope", "Lihat skop kerja penuh")}
            </p>
          </button>
        </section>
      )}

      {secondary.length > 0 && (
        <section className="enter">
          <h3 className="text-xs font-medium text-muted">
            {t(lang, "Also relevant", "Juga berkaitan")}
          </h3>
          <ul className="mt-2 divide-y divide-line overflow-hidden rounded-2xl border border-line">
            {secondary.map((item) => (
              <li key={item.scope}>
                <button
                  type="button"
                  onClick={() => onSelectScope(item.info, lang)}
                  className="w-full px-4 py-3 text-left transition-colors duration-200 hover:bg-subtle"
                >
                  <span className="flex items-center gap-3">
                    <span className="min-w-0 flex-1 truncate text-[13px] font-medium sm:text-sm">
                      {roleName(item.info)}
                    </span>
                    {item.confidence !== null && <ConfidenceBar value={item.confidence} />}
                  </span>
                  <span
                    className={`mt-1 block text-[13px] leading-relaxed text-muted sm:text-sm${cursorClass(
                      `reason-${item.scope}`,
                    )}`}
                  >
                    {renderWithBoldRoles(cleanReason(item.reason, item.info))}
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
            {t(lang, "Next steps", "Langkah seterusnya")}
          </h3>
          <ol className="mt-2.5 space-y-2.5">
            {answer.steps.map((step, index) => (
              <li key={index} className="flex items-start gap-2.5 text-[13px] leading-5 sm:gap-3 sm:text-sm">
                <span
                  className="mt-[1px] flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-subtle text-[10px] font-semibold leading-none tabular-nums text-ink-2"
                  aria-hidden
                >
                  {index + 1}
                </span>
                <span className={`min-w-0 text-ink-2${cursorClass(`step-${index}`)}`}>
                  {renderWithBoldRoles(step)}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {answer.note && (
        <section className="enter flex items-start gap-2.5 rounded-2xl bg-subtle px-3.5 py-3 text-[13px] sm:text-sm">
          <Info aria-hidden className="mt-[0.3em] h-[1em] w-[1em] shrink-0 text-muted" />
          <p className={`leading-relaxed text-ink-2${cursorClass("note")}`}>
            {renderWithBoldRoles(answer.note)}
          </p>
        </section>
      )}
    </div>
  );
}

function ConfidenceBar({ value, isPrimary }: { value: number; isPrimary?: boolean }) {
  const clamped = Math.max(0, Math.min(100, value));
  // Smooth continuous hue: 0% red (0) -> 50% amber-yellow (45) -> 72% yellow-green (88) -> 100% emerald (142).
  const hue =
    clamped <= 50
      ? Math.round((clamped / 50) * 45)
      : Math.round(45 + ((clamped - 50) / 50) * 97);
  const barColor = `hsl(${hue} 78% 46%)`;

  return (
    <span className="flex shrink-0 items-center gap-2" title={`Confidence ${value}%`}>
      <span className="h-1.5 w-12 overflow-hidden rounded-full bg-subtle" aria-hidden>
        <span
          className="block h-full rounded-full transition-[width,background-color] duration-500"
          style={{ width: `${clamped}%`, backgroundColor: barColor }}
        />
      </span>
      <span
        className="text-xs font-medium tabular-nums"
        style={isPrimary ? { color: barColor } : undefined}
      >
        {value}%
      </span>
      <span className="sr-only">confidence</span>
    </span>
  );
}
