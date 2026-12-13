"use client";

import { ChevronRight } from "lucide-react";
import { t, type Lang } from "@/lib/lang";
import { SCOPE_MS } from "@/lib/scopeMs";
import { SCOPES, type Scope } from "@/lib/scopes";

export function RolesTab({
  onSelectScope,
  lang,
}: {
  onSelectScope: (scope: Scope) => void;
  lang: Lang;
}) {
  const mtScopes = SCOPES.filter((s) => s.group === "MT");
  const excoScopes = SCOPES.filter((s) => s.group === "EXCO");

  return (
    <div className="space-y-4">
      <RoleGroup
        title={t(lang, "Supreme Council (MT)", "Majlis Tertinggi (MT)")}
        scopes={mtScopes}
        onSelect={onSelectScope}
        lang={lang}
      />
      <RoleGroup
        title={t(lang, "EXCO Bureaus", "Biro EXCO")}
        scopes={excoScopes}
        onSelect={onSelectScope}
        lang={lang}
      />
    </div>
  );
}

export function RoleDetailView({
  scope,
  onAskExample,
  lang,
}: {
  scope: Scope;
  onAskExample: (text: string) => void;
  lang: Lang;
}) {
  const ms = SCOPE_MS[scope.id];
  const content =
    lang === "ms" && ms
      ? ms
      : { summary: scope.summary, tasks: scope.tasks, examples: scope.examples };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-subtle/70 px-3.5 py-2.5">
        <p className="text-[11px] text-muted">
          {scope.group === "MT"
            ? t(lang, "Supreme Council (MT)", "Majlis Tertinggi (MT)")
            : t(lang, "EXCO Bureau", "Biro EXCO")}
        </p>
        <p className="mt-0.5 text-[13px] leading-relaxed text-ink sm:text-sm">{content.summary}</p>
      </div>

      <div>
        <h3 className="text-[11px] font-medium uppercase tracking-wider text-muted">
          {t(lang, "Responsibilities", "Tanggungjawab")}
        </h3>
        <ol className="mt-2.5 space-y-2">
          {content.tasks.map((task, idx) => (
            <li key={task} className="flex gap-2.5 text-[13px] leading-relaxed text-ink-2 sm:text-sm">
              <span className="mt-[2px] font-mono text-[11px] font-semibold text-muted tabular-nums">
                {String(idx + 1).padStart(2, "0")}
              </span>
              <span>{task}</span>
            </li>
          ))}
        </ol>
      </div>

      <div>
        <h3 className="text-xs font-medium text-muted">
          {t(lang, "Example tasks (click to ask)", "Contoh tugasan (klik untuk tanya)")}
        </h3>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {content.examples.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() =>
                onAskExample(
                  t(lang, `Who should handle: ${example}?`, `Siapa patut urus: ${example}?`),
                )
              }
              className="rounded-xl border border-line px-2.5 py-1.5 text-left text-xs text-ink-2 transition-all duration-200 hover:border-line-strong hover:bg-subtle active:scale-[0.98]"
            >
              {example}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function RoleGroup({
  title,
  scopes,
  onSelect,
  lang,
}: {
  title: string;
  scopes: Scope[];
  onSelect: (s: Scope) => void;
  lang: Lang;
}) {
  return (
    <div>
      <p className="mb-2 text-xs font-medium text-muted">{title}</p>
      <div className="grid grid-cols-2 gap-1.5">
        {scopes.map((s) => {
          const ms = SCOPE_MS[s.id];
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelect(s)}
              title={lang === "ms" && ms ? ms.summary : s.summary}
              className="group flex w-full items-center justify-between gap-1.5 rounded-xl border border-line bg-bg/50 px-2.5 py-2 text-left transition-colors duration-150 hover:border-line-strong hover:bg-subtle sm:px-3"
            >
              <span className="truncate text-xs font-medium text-ink sm:text-[13px]">
                {lang === "ms" ? s.nameMs : s.name}
              </span>
              <ChevronRight
                size={14}
                className="shrink-0 text-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-ink"
                aria-hidden
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
