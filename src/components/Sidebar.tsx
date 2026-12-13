"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Moon, PanelLeftClose, Search, Settings, SquarePen, Sun, Trash2, X } from "lucide-react";
import { t, type Lang } from "@/lib/lang";
import type { ChatThread } from "@/lib/chat";

type Props = {
  lang: Lang;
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

type HoverPreview = {
  thread: ChatThread;
  top: number;
};

function formatThreadDate(ts: number, lang: Lang): string {
  try {
    return new Intl.DateTimeFormat(lang === "ms" ? "ms-MY" : "en-MY", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(ts));
  } catch {
    return "";
  }
}

export default function Sidebar({
  lang,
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
  const [hoverPreview, setHoverPreview] = useState<HoverPreview | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const hoverTimerRef = useRef<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isSearchOpen) {
      window.requestAnimationFrame(() => searchInputRef.current?.focus());
    } else {
      setSearchQuery("");
    }
  }, [isSearchOpen]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleThreads = normalizedQuery
    ? threads.filter(
        (t) =>
          t.title.toLowerCase().includes(normalizedQuery) ||
          t.messages.some(
            (m) =>
              (m.sender === "user" && m.text.toLowerCase().includes(normalizedQuery)) ||
              (m.sender === "ai" && m.question.toLowerCase().includes(normalizedQuery)),
          ),
      )
    : threads;

  const handleMouseEnter = (thread: ChatThread, el: HTMLElement) => {
    if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
    const rect = el.getBoundingClientRect();
    hoverTimerRef.current = window.setTimeout(() => {
      const clampedTop = Math.min(rect.top, window.innerHeight - 100);
      setHoverPreview({ thread, top: Math.max(16, clampedTop) });
    }, 420);
  };

  const handleMouseLeave = () => {
    if (hoverTimerRef.current) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    setHoverPreview(null);
  };

  return (
    <div className="flex h-full flex-col bg-sidebar">
      <div className="flex h-[calc(3.5rem_+_env(safe-area-inset-top))] items-center gap-1.5 px-3.5 pt-[env(safe-area-inset-top)]">
        <Image
          src="/stem-logo.png"
          alt="Persatuan STEM USAS"
          width={24}
          height={24}
          className="h-6 w-6 shrink-0 object-contain"
        />
        <p className="font-logo flex-1 truncate text-[17px] font-bold leading-none text-ink">
          SkopSiapa
        </p>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => setIsSearchOpen((prev) => !prev)}
            aria-label={isSearchOpen ? t(lang, "Close search", "Tutup carian") : t(lang, "Search chats", "Cari sembang")}
            title={t(lang, "Search chats", "Cari sembang")}
            className={`flex h-8 w-8 items-center justify-center rounded-xl transition-all duration-200 hover:bg-hover hover:text-ink active:scale-95 ${
              isSearchOpen ? "bg-hover text-ink" : "text-muted"
            }`}
          >
            <Search size={17} />
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={t(lang, "Collapse sidebar", "Tutup bar sisi")}
              title={t(lang, "Collapse sidebar", "Tutup bar sisi")}
              className="flex h-8 w-8 items-center justify-center rounded-xl text-muted transition-all duration-200 hover:bg-hover hover:text-ink active:scale-95"
            >
              <PanelLeftClose size={18} />
            </button>
          )}
        </div>
      </div>

      <div className="collapsible px-2.5" data-open={isSearchOpen}>
        <div
          className={`min-h-0 transition-opacity duration-200 ${
            isSearchOpen ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        >
          <div className="pb-2">
            <div className="flex h-9 items-center gap-2 rounded-xl border border-line bg-surface px-2.5 transition-colors focus-within:border-line-strong">
              <Search size={14} className="shrink-0 text-muted" aria-hidden />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    e.stopPropagation();
                    setIsSearchOpen(false);
                  }
                }}
                placeholder={t(lang, "Search chats...", "Cari sembang...")}
                aria-label={t(lang, "Search chats", "Cari sembang")}
                tabIndex={isSearchOpen ? 0 : -1}
                className="min-w-0 flex-1 bg-transparent pl-0.5 text-xs text-ink outline-none placeholder:text-muted"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    searchInputRef.current?.focus();
                  }}
                  aria-label={t(lang, "Clear search", "Kosongkan carian")}
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-muted hover:bg-hover hover:text-ink"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>
        </div>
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
        {visibleThreads.length === 0 ? (
          <p className="px-2.5 py-2 text-xs leading-relaxed text-muted">
            {normalizedQuery ? t(lang, "No matching chats.", "Tiada sembang sepadan.") : t(lang, "Your chat history will appear here.", "Sejarah sembang akan muncul di sini.")}
          </p>
        ) : (
          <ul className="space-y-0">
            {visibleThreads.map((thread) => {
              const isActive = thread.id === activeThreadId;
              return (
                <li
                  key={thread.id}
                  className="group relative flex items-center"
                  onMouseEnter={(e) => handleMouseEnter(thread, e.currentTarget)}
                  onMouseLeave={handleMouseLeave}
                >
                  <button
                    type="button"
                    onClick={() => onSelectThread(thread.id)}
                    className={`flex min-h-8 w-full items-center rounded-lg py-1 pl-2.5 pr-8 text-left text-[13px] transition-all duration-150 ${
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
                      handleMouseLeave();
                      onDeleteThread(thread.id);
                    }}
                    aria-label={`${t(lang, "Delete", "Padam")} ${thread.title}`}
                    title={t(lang, "Delete chat", "Padam sembang")}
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

      {hoverPreview && (
        <div
          role="tooltip"
          style={{ top: hoverPreview.top }}
          className="enter pointer-events-none fixed left-[264px] z-40 hidden w-60 rounded-2xl border border-line bg-surface p-3 shadow-xl md:block"
        >
          <p className="line-clamp-3 text-xs font-medium leading-snug text-ink">
            {hoverPreview.thread.title}
          </p>
          <p className="mt-1.5 text-[11px] text-muted">
            {formatThreadDate(hoverPreview.thread.updatedAt, lang)} · {hoverPreview.thread.messages.length}{" "}
            {t(lang, hoverPreview.thread.messages.length === 1 ? "message" : "messages", "mesej")}
          </p>
        </div>
      )}

      <div className="flex items-center gap-1 border-t border-line px-2.5 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={onOpenSettings}
          className="flex min-h-9 flex-1 items-center gap-2 rounded-xl px-2.5 text-[13px] font-medium text-ink-2 transition-all duration-200 hover:bg-hover hover:text-ink active:scale-[0.99]"
        >
          <Settings size={15} aria-hidden className="text-muted" />
          <span className="truncate">{t(lang, "Settings & Roles", "Tetapan & Peranan")}</span>
        </button>
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === "dark" ? t(lang, "Switch to light mode", "Tukar ke tema cerah") : t(lang, "Switch to dark mode", "Tukar ke tema gelap")}
          title={theme === "dark" ? t(lang, "Light mode", "Tema cerah") : t(lang, "Dark mode", "Tema gelap")}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-muted transition-all duration-200 hover:bg-hover hover:text-ink active:scale-95"
        >
          {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>
    </div>
  );
}
