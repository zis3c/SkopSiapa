"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, Menu, PanelLeft, SquarePen, WifiOff } from "lucide-react";
import Sidebar from "./Sidebar";
import ScopeModal from "./ScopeModal";
import SettingsModal, { type ApiInfo } from "./SettingsModal";
import Composer from "./Composer";
import AssistantMessage from "./AssistantMessage";
import { saveStorage, useChatSession } from "@/hooks/useChatSession";
import { logConsoleBanner } from "@/lib/consoleBanner";
import { loadLang, saveLang, t, type Lang } from "@/lib/lang";
import type { Scope } from "@/lib/scopes";

const THEME_KEY = "skopsiapa_theme";

const SUGGESTIONS: Record<Lang, string[]> = {
  en: [
    "Who handles event posters?",
    "Someone fell sick, who handles?",
    "Who manages sales booths?",
    "Who handles VIP protocol?",
    "Who sets up PA & venue?",
    "Who handles club partnerships?",
    "Sapa jaga pendaftaran acara?",
    "Sapa urus surat jemputan?",
  ],
  ms: [
    "Sapa urus poster program?",
    "Kalau ada yang sakit, sapa urus?",
    "Sapa urus gerai jualan?",
    "Sapa urus protokol VIP?",
    "Sapa setup PA dan venue?",
    "Sapa urus kerjasama kelab?",
    "Sapa jaga pendaftaran acara?",
    "Sapa urus surat jemputan?",
  ],
};

function pickSuggestions(lang: Lang): string[] {
  return [...SUGGESTIONS[lang]].sort(() => Math.random() - 0.5).slice(0, 4);
}

type Theme = "light" | "dark";

export default function SkopSiapaApp() {
  const [input, setInput] = useState("");
  const [isReady, setIsReady] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [selectedScope, setSelectedScope] = useState<{ scope: Scope; lang: Lang } | null>(null);
  const [apiInfo, setApiInfo] = useState<ApiInfo | null>(null);
  const [theme, setTheme] = useState<Theme>("light");
  const [lang, setLang] = useState<Lang>("en");
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [suggestions, setSuggestions] = useState<string[]>(() => SUGGESTIONS.en.slice(0, 4));

  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const messageListRef = useRef<HTMLOListElement>(null);
  const stickToBottomRef = useRef(true);

  const focusInput = useCallback(() => {
    requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

  const {
    threads,
    activeThreadId,
    messages,
    isBusy,
    newMessageIdsRef,
    submitQuestion,
    stopGenerating,
    regenerateLast,
    startNewChat,
    selectThread,
    deleteThread,
    clearAllHistory,
  } = useChatSession(isReady, focusInput);

  useEffect(() => {
    setTheme(window.document.documentElement.dataset.theme === "dark" ? "dark" : "light");
    setIsOffline(!navigator.onLine);
    const initialLang = loadLang(); setLang(initialLang); document.documentElement.lang = initialLang; setSuggestions(pickSuggestions(initialLang));
    setIsReady(true);
    logConsoleBanner();

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // ignore registration failures
      });
    }

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    fetch("/api/ask")
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && d.model) {
          setApiInfo({
            model: d.model,
            host: d.host,
            session: d.session,
            temperature: d.temperature,
            maxTokens: d.maxTokens,
            configured: d.configured,
          });
        }
      })
      .catch(() => {
        // ignore if offline
      });

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Auto-scroll only when a new message is added or streaming while anchored at the bottom.
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (el && stickToBottomRef.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isBusy]);

  // Follow the growing answer while the typewriter/stream adds height.
  useEffect(() => {
    const list = messageListRef.current;
    if (!list) return;
    const observer = new ResizeObserver(() => {
      const el = scrollContainerRef.current;
      if (el && stickToBottomRef.current) el.scrollTop = el.scrollHeight;
    });
    observer.observe(list);
    return () => observer.disconnect();
  }, [messages.length]);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMobileMenuOpen]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceFromBottom <= 20) {
      stickToBottomRef.current = true;
      if (!isAtBottom) setIsAtBottom(true);
    } else {
      stickToBottomRef.current = false;
      if (distanceFromBottom > 90 && isAtBottom) setIsAtBottom(false);
    }
  };

  const scrollToBottom = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    stickToBottomRef.current = true;
    setIsAtBottom(true);
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  };

  const handleSend = useCallback(
    (text: string) => {
      setInput("");
      setSelectedScope(null);
      setIsMobileMenuOpen(false);
      stickToBottomRef.current = true;
      setIsAtBottom(true);
      void submitQuestion(text);
    },
    [submitQuestion],
  );

  const handleNewChat = useCallback(() => {
    startNewChat();
    setIsMobileMenuOpen(false);
    focusInput();
  }, [startNewChat, focusInput]);

  const handleSelectThread = useCallback(
    (id: string) => {
      selectThread(id);
      setIsMobileMenuOpen(false);
    },
    [selectThread],
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: Theme = prev === "dark" ? "light" : "dark";
      const root = window.document.documentElement;
      root.classList.add("theme-switching");
      root.dataset.theme = next;
      saveStorage(THEME_KEY, next);
      window.setTimeout(() => root.classList.remove("theme-switching"), 60);
      return next;
    });
  }, []);

  const isEmpty = messages.length === 0;
  const headerTitle = messages.find((m) => m.sender === "user")?.text;
  const lastMessageId = messages.at(-1)?.id;

  const handleLanguageChange = useCallback((next: Lang) => {
    setLang(next);
    saveLang(next);
    document.documentElement.lang = next === "ms" ? "ms" : "en";
    setSuggestions(pickSuggestions(next));
  }, []);

  const composer = (
    <Composer
      ref={inputRef}
      lang={lang}
      value={input}
      onChange={setInput}
      modelName={apiInfo?.model}
      isOffline={isOffline}
      isConfigured={apiInfo?.configured ?? true}
      onSubmit={() => handleSend(input)}
      onStop={stopGenerating}
      isBusy={isBusy}
      autoFocus
    />
  );

  return (
    <div className={`flex h-dvh w-full overflow-hidden bg-bg ${isReady ? "" : "invisible"}`}>
      <aside
        className={`hidden shrink-0 overflow-hidden border-line transition-[width,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] md:block ${
          isSidebarOpen ? "w-64 border-r" : "w-0 border-r-0"
        }`}
      >
        <div className="h-full w-64">
          <Sidebar lang={lang}
            theme={theme}
            threads={threads}
            activeThreadId={activeThreadId}
            onToggleTheme={toggleTheme}
            onClose={() => setIsSidebarOpen(false)}
            onNewChat={handleNewChat}
            onSelectThread={handleSelectThread}
            onDeleteThread={deleteThread}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[calc(3.5rem_+_env(safe-area-inset-top))] shrink-0 items-center gap-1.5 px-2.5 pt-[env(safe-area-inset-top)] md:px-4">
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(true)}
            aria-label="Open menu"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-muted transition-all duration-200 hover:bg-hover hover:text-ink active:scale-95 md:hidden"
          >
            <Menu size={18} />
          </button>
          <div
            className={`hidden transition-all duration-200 md:flex ${
              isSidebarOpen ? "pointer-events-none w-0 scale-90 opacity-0" : "w-8 scale-100 opacity-100"
            }`}
          >
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              aria-label="Expand sidebar"
              title="Open sidebar"
              tabIndex={isSidebarOpen ? -1 : 0}
              className="flex h-8 w-8 items-center justify-center rounded-xl text-muted transition-all duration-200 hover:bg-hover hover:text-ink active:scale-95"
            >
              <PanelLeft size={18} />
            </button>
          </div>
          <div className="min-w-0 flex-1 px-1">
            {headerTitle ? (
              <p className="truncate text-sm font-medium text-ink-2">{headerTitle}</p>
            ) : (
              <span className="font-logo text-[17px] font-bold text-ink md:hidden">SkopSiapa</span>
            )}
          </div>
          {!isEmpty && (
            <button
              type="button"
              onClick={handleNewChat}
              aria-label={t(lang, "New chat", "Sembang baharu")}
              title={t(lang, "New chat", "Sembang baharu")}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-ink transition-all duration-200 hover:bg-hover active:scale-95 md:hidden"
            >
              <SquarePen size={18} />
            </button>
          )}
        </header>

        {isOffline && (
          <div
            role="status"
            className="enter mx-auto mb-2 flex items-center gap-2 rounded-full border border-danger/30 bg-danger-soft px-3.5 py-1 text-xs font-medium text-danger"
          >
            <WifiOff size={13} aria-hidden />
            {t(lang, "No internet connection", "Tiada sambungan internet")}
          </div>
        )}

        <div className="relative flex min-h-0 flex-1 flex-col">
          {!isEmpty && (
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 z-10 h-6 bg-gradient-to-b from-bg to-transparent"
            />
          )}

          <main
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className={`min-h-0 overflow-y-auto px-4 transition-[flex-grow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isEmpty ? "flex flex-1 flex-col justify-center py-6 md:justify-end md:pb-3 md:pt-0" : "flex-1"
            }`}
          >
            {isEmpty ? (
              <div className="mx-auto w-full max-w-2xl pb-2 md:pb-1">
                <div className="enter flex flex-col items-center text-center">
                  <h1 className="text-[26px] font-semibold leading-tight tracking-tight sm:text-4xl">
                    {t(lang, "Who should handle this?", "Sapa yang patut uruskan ini?")}
                  </h1>
                  <p className="mt-2 text-[13px] leading-relaxed text-muted sm:text-[15px]">
                    {t(lang, "Find out which MT or EXCO handles it.", "Ketahui MT atau EXCO yang uruskan.")}
                  </p>
                </div>
                <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {suggestions.map((suggestion, index) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => handleSend(suggestion)}
                      style={{ animationDelay: `${60 + index * 35}ms` }}
                      className="enter flex min-h-[44px] items-center rounded-2xl border border-line px-4 py-2.5 text-left text-[13px] leading-snug text-ink-2 transition-colors duration-150 hover:border-line-strong hover:bg-subtle hover:text-ink active:scale-[0.99] sm:truncate sm:whitespace-nowrap sm:px-3.5"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <ol
                ref={messageListRef}
                className="mx-auto w-full max-w-2xl space-y-6 pb-10 pt-4 sm:space-y-7 sm:pb-14"
                role="log"
                aria-live="polite"
              >
                {messages.map((msg) => (
                  <li key={msg.id} className="enter">
                    {msg.sender === "user" ? (
                      <div className="flex flex-col items-end gap-1.5">
                        <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl bg-subtle px-3.5 py-2 text-[13px] leading-relaxed sm:px-4 sm:py-2.5 sm:text-[15px]">
                          {msg.text}
                        </p>
                      </div>
                    ) : (
                      <AssistantMessage lang={lang} 
                        message={msg}
                        isNew={newMessageIdsRef.current.has(msg.id)}
                        isLast={msg.id === lastMessageId}
                        isBusy={isBusy}
                        onSelectScope={(scope, scopeLang) => setSelectedScope({ scope, lang: scopeLang })}
                        onRegenerate={regenerateLast}
                      />
                    )}
                  </li>
                ))}
              </ol>
            )}
          </main>

          <footer
            className={`relative shrink-0 px-3 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:px-4 ${
              isEmpty
                ? "pb-[max(0.75rem,env(safe-area-inset-bottom))] md:pb-[max(26vh,env(safe-area-inset-bottom))]"
                : "pb-[max(0.75rem,env(safe-area-inset-bottom))]"
            }`}
          >
            {!isEmpty && (
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 -top-6 z-10 h-6 bg-gradient-to-t from-bg to-transparent"
              />
            )}
            {!isEmpty && !isAtBottom && (
              <button
                type="button"
                onClick={scrollToBottom}
                aria-label="Scroll to bottom"
                className="enter absolute -top-10 left-1/2 z-20 flex h-8 w-8 -translate-x-1/2 items-center justify-center rounded-full border border-line bg-surface/90 text-ink-2 shadow-sm backdrop-blur-sm transition-all duration-200 hover:bg-subtle active:scale-95 sm:-top-12 sm:h-9 sm:w-9"
              >
                <ArrowDown size={15} />
              </button>
            )}
            <div className="mx-auto w-full max-w-2xl">
              {composer}
              <p
                className={`mt-1.5 text-center text-[11px] text-muted transition-opacity duration-300 sm:text-xs ${
                  isEmpty ? "opacity-0" : "opacity-100"
                }`}
              >
                {t(lang, "Guidance only. Final decisions rest with MT.", "Panduan sahaja. Keputusan akhir tetap pada MT.")}
              </p>
            </div>
          </footer>
        </div>
      </div>

      <div
        aria-hidden={!isMobileMenuOpen}
        inert={!isMobileMenuOpen}
        className={`fixed inset-0 z-40 md:hidden ${
          isMobileMenuOpen ? "pointer-events-auto" : "pointer-events-none"
        }`}
      >
        <button
          type="button"
          aria-label="Close menu"
          tabIndex={isMobileMenuOpen ? 0 : -1}
          onClick={() => setIsMobileMenuOpen(false)}
          className={`absolute inset-0 bg-black/40 backdrop-blur-[2px] transition-opacity duration-300 ease-out ${
            isMobileMenuOpen ? "opacity-100" : "opacity-0"
          }`}
        />
        <div
          className={`absolute inset-y-0 left-0 w-[280px] max-w-[85vw] border-r border-line shadow-xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <Sidebar lang={lang}
            theme={theme}
            threads={threads}
            activeThreadId={activeThreadId}
            onToggleTheme={toggleTheme}
            onClose={() => setIsMobileMenuOpen(false)}
            onNewChat={handleNewChat}
            onSelectThread={handleSelectThread}
            onDeleteThread={deleteThread}
            onOpenSettings={() => {
              setIsMobileMenuOpen(false);
              setIsSettingsOpen(true);
            }}
          />
        </div>
      </div>

      <SettingsModal lang={lang} onLanguageChange={handleLanguageChange} 
        isOpen={isSettingsOpen}
        apiInfo={apiInfo}
        isOffline={isOffline}
        threadCount={threads.length}
        onClose={() => setIsSettingsOpen(false)}
        onAsk={handleSend}
        onClearAll={clearAllHistory}
      />

      <ScopeModal lang={selectedScope?.lang ?? lang} scope={selectedScope?.scope ?? null} onClose={() => setSelectedScope(null)} />
    </div>
  );
}
