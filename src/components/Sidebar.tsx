"use client";

import Image from "next/image";
import { Moon, PanelLeftClose, Settings, SquarePen, Sun, Trash2 } from "lucide-react";
import type { ChatThread } from "@/lib/chat";

type Props = {
  theme: "light" | "dark";
  threads: ChatThread[];
  activeThreadId: string | null;
  onToggleTheme: () => void;
  onClose?: () => void;
  onNewChat: () => void;
  onSelectThread: (id: string) => void;
  onDeleteThread: (id: string) => void;
  onOpenSettings: () => void;
};

export default function Sidebar({
  theme,
  threads,
  activeThreadId,
  onToggleTheme,
  onClose,
  onNewChat,
  onSelectThread,
  onDeleteThread,
  onOpenSettings,
}: Props) {
  return (
    <div className="flex h-full flex-col bg-sidebar">
      <div className="flex h-14 items-center gap-2.5 px-3.5">
        <Image
          src="/stem-logo.jpeg"
          alt="Persatuan STEM USAS"
          width={28}
          height={28}
          className="h-7 w-7 shrink-0 rounded-full object-cover"
        />
        <p className="font-logo flex-1 truncate text-[17px] font-bold leading-none text-ink">
          SkopSiapa
        </p>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-muted transition-all duration-200 hover:bg-hover hover:text-ink active:scale-95"
          >
            <PanelLeftClose size={18} />
          </button>
        )}
      </div>

      <div className="px-2.5 pt-1">
        <button
          type="button"
          onClick={onNewChat}
          className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 text-sm font-medium text-ink transition-all duration-200 hover:bg-hover active:scale-[0.99]"
        >
          <SquarePen size={16} aria-hidden className="text-ink" />
          New chat
        </button>
      </div>

      <div className="mt-4 min-h-0 flex-1 overflow-y-auto px-2.5 pb-3">
        <p className="px-2.5 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-muted">
          Recent
        </p>
        {threads.length === 0 ? (
          <p className="px-2.5 py-2 text-xs leading-relaxed text-muted">
            Your chat history will appear here.
          </p>
        ) : (
          <ul className="space-y-0.5">
            {threads.map((thread) => {
              const isActive = thread.id === activeThreadId;
              return (
                <li key={thread.id} className="group relative flex items-center">
                  <button
                    type="button"
                    onClick={() => onSelectThread(thread.id)}
                    title={thread.title}
                    className={`flex min-h-9 w-full items-center rounded-xl py-1.5 pl-2.5 pr-8 text-left text-[13px] transition-all duration-150 ${
                      isActive
                        ? "bg-hover font-medium text-ink"
                        : "text-ink-2 hover:bg-hover/70 hover:text-ink"
                    }`}
                  >
                    <span className="truncate">{thread.title}</span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteThread(thread.id);
                    }}
                    aria-label={`Delete ${thread.title}`}
                    title="Delete chat"
                    className="absolute right-1.5 flex h-6 w-6 items-center justify-center rounded-lg text-muted opacity-0 transition-all duration-150 hover:bg-surface hover:text-danger group-hover:opacity-100 focus-visible:opacity-100"
                  >
                    <Trash2 size={13} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="flex items-center gap-1 border-t border-line px-2.5 py-2.5">
        <button
          type="button"
          onClick={onOpenSettings}
          className="flex min-h-9 flex-1 items-center gap-2 rounded-xl px-2.5 text-[13px] font-medium text-ink-2 transition-all duration-200 hover:bg-hover hover:text-ink active:scale-[0.99]"
        >
          <Settings size={15} aria-hidden className="text-muted" />
          <span className="truncate">Settings &amp; Roles</span>
        </button>
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          title={theme === "dark" ? "Light mode" : "Dark mode"}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-muted transition-all duration-200 hover:bg-hover hover:text-ink active:scale-95"
        >
          {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>
    </div>
  );
}
