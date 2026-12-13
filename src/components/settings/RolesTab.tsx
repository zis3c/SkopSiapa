"use client";

import { ChevronRight } from "lucide-react";
import { SCOPES, type Scope } from "@/lib/scopes";

export function RolesTab({ onSelectScope }: { onSelectScope: (scope: Scope) => void }) {
  const mtScopes = SCOPES.filter((s) => s.group === "MT");
  const excoScopes = SCOPES.filter((s) => s.group === "EXCO");

  return (
    <div className="space-y-4">
      <RoleGroup title="Supreme Council (MT)" scopes={mtScopes} onSelect={onSelectScope} />
      <RoleGroup title="EXCO Bureaus" scopes={excoScopes} onSelect={onSelectScope} />
    </div>
  );
}

export function RoleDetailView({
  scope,
  onAskExample,
}: {
  scope: Scope;
  onAskExample: (text: string) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-subtle/70 px-3.5 py-2.5">
        <p className="text-[11px] text-muted">
          {scope.group === "MT" ? "Supreme Council (MT)" : "EXCO Bureau"}
        </p>
        <p className="mt-0.5 text-[13px] leading-relaxed text-ink sm:text-sm">{scope.summary}</p>
      </div>

      <div>
        <h3 className="text-[11px] font-medium uppercase tracking-wider text-muted">
          Responsibilities
        </h3>
        <ol className="mt-2.5 space-y-2">
          {scope.tasks.map((task, idx) => (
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
        <h3 className="text-xs font-medium text-muted">Example tasks (click to ask)</h3>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {scope.examples.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => onAskExample(`Who should handle: ${example}?`)}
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
}: {
  title: string;
  scopes: Scope[];
  onSelect: (s: Scope) => void;
}) {
  return (
    <div>
      <p className="mb-2 text-xs font-medium text-muted">{title}</p>
      <div className="grid grid-cols-2 gap-1.5">
        {scopes.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => onSelect(s)}
            title={s.summary}
            className="group flex w-full items-center justify-between gap-1.5 rounded-xl border border-line bg-bg/50 px-2.5 py-2 text-left transition-colors duration-150 hover:border-line-strong hover:bg-subtle sm:px-3"
          >
            <span className="truncate text-xs font-medium text-ink sm:text-[13px]">{s.name}</span>
            <ChevronRight
              size={14}
              className="shrink-0 text-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-ink"
              aria-hidden
            />
          </button>
        ))}
      </div>
    </div>
  );
}
