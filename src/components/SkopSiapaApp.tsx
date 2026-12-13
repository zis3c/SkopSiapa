"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, FileText, Menu, PanelLeft, SquarePen, WifiOff } from "lucide-react";
import Sidebar from "./Sidebar";
import ScopeModal from "./ScopeModal";
import SettingsModal, { type ApiInfo } from "./SettingsModal";
import Composer, { type AttachedDocument } from "./Composer";
import AssistantMessage from "./AssistantMessage";
import type { Scope } from "@/lib/scopes";
import { buildCacheKey } from "@/lib/answer";
import { findCachedAnswer, readCache, upsertCache } from "@/lib/cache";
import {
  readNdjson,
  summarizeAnswer,
  type AssistantMessage as AssistantMessageType,
  type ChatMessage,
  type ChatThread,
  type ErrorCode,
  type ResponseMeta,
} from "@/lib/chat";

const THREADS_KEY = "skopsiapa_threads_v1";
const CACHE_KEY = "skopsiapa_cache_v1";
const THEME_KEY = "skopsiapa_theme";

const SUGGESTION_POOL = [
  "Who handles event posters?",
  "Someone fell sick, who handles?",
  "Who manages sales booths?",
  "Who handles VIP protocol?",
  "Sapa buat video montaj?",
  "Sapa urus tuntutan resit?",
  "Who sets up PA & venue?",
  "Sapa urus surat jemputan?",
  "Who handles club partnerships?",
  "Sapa jaga pendaftaran acara?",
];

type Theme = "light" | "dark";

function normalizeMessages(rawList: unknown[]): ChatMessage[] {
  return rawList
    .filter((m): m is ChatMessage => {
      if (!m || typeof m !== "object") return false;
      const obj = m as Record<string, unknown>;
      return typeof obj.id === "number" && (obj.sender === "user" || obj.sender === "ai");
    })
    .map((m) =>
      m.sender === "ai" && m.status !== "done" && m.status !== "error"
        ? { ...m, status: "stopped" }
        : m,
    );
}

function loadThreads(): ChatThread[] {
  try {
    const raw = localStorage.getItem(THREADS_KEY);
    if (!raw) return [];
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data
      .filter(
        (t): t is ChatThread =>
          !!t &&
          typeof t === "object" &&
          typeof t.id === "string" &&
          typeof t.title === "string" &&
          Array.isArray(t.messages),
      )
      .map((t) => ({ ...t, messages: normalizeMessages(t.messages) }))
      .filter((t) => t.messages.length > 0)
      .slice(0, 30);
  } catch {
    return [];
  }
}

function saveStorage(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // storage full or blocked
  }
}

class ApiError extends Error {
  code: ErrorCode;
  constructor(message: string, code: ErrorCode) {
    super(message);
    this.code = code;
  }
}

export default function SkopSiapaApp() {
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [document, setDocument] = useState<AttachedDocument | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<"roles" | "api" | null>(null);
  const [selectedScope, setSelectedScope] = useState<Scope | null>(null);
  const [apiInfo, setApiInfo] = useState<ApiInfo | null>(null);
  const [theme, setTheme] = useState<Theme>("light");
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [suggestions, setSuggestions] = useState<string[]>(() => SUGGESTION_POOL.slice(0, 4));

  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef(true);
  const messagesRef = useRef<ChatMessage[]>([]);
  const activeThreadIdRef = useRef<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const newMessageIdsRef = useRef<Set<number>>(new Set());

  messagesRef.current = messages;
  activeThreadIdRef.current = activeThreadId;

  useEffect(() => {
    setThreads(loadThreads());
    setTheme(window.document.documentElement.dataset.theme === "dark" ? "dark" : "light");
    setIsOffline(!navigator.onLine);
    setSuggestions([...SUGGESTION_POOL].sort(() => Math.random() - 0.5).slice(0, 4));
    setIsReady(true);

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    fetch("/api/ask")
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && d.model) setApiInfo({ model: d.model, host: d.host, session: d.session });
      })
      .catch(() => {
        // ignore if offline
      });

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!isReady || isBusy || messages.length === 0) return;
    const persistable = messages
      .filter((m) => m.sender === "user" || m.status !== "error")
      .slice(-30)
      .map((m) => (m.sender === "ai" && m.answer ? { ...m, rawText: "" } : m));
    if (persistable.length === 0) return;

    const title = persistable.find((m) => m.sender === "user")?.text ?? "New chat";
    const id = activeThreadIdRef.current ?? `chat-${Date.now()}`;
    if (!activeThreadIdRef.current) setActiveThreadId(id);

    setThreads((prev) => {
      const now = Date.now();
      const others = prev.filter((t) => t.id !== id);
      const updated: ChatThread[] = [{ id, title, updatedAt: now, messages: persistable }, ...others].slice(0, 30);
      saveStorage(THREADS_KEY, JSON.stringify(updated));
      return updated;
    });
  }, [messages, isReady, isBusy]);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (el && stickToBottomRef.current) el.scrollTop = el.scrollHeight;
  });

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
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    stickToBottomRef.current = nearBottom;
    if (nearBottom !== isAtBottom) setIsAtBottom(nearBottom);
  };

  const scrollToBottom = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    stickToBottomRef.current = true;
    setIsAtBottom(true);
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  };

  const updateAssistantMessage = (id: number, updater: (m: AssistantMessageType) => AssistantMessageType) =>
    setMessages((prev) => prev.map((m) => (m.id === id && m.sender === "ai" ? updater(m) : m)));

  const submitQuestion = useCallback(
    async (
      rawInput: string,
      options: { appendUser?: boolean; bypassCache?: boolean; doc?: AttachedDocument | null } = {},
    ) => {
      const { appendUser = true, bypassCache = false, doc = document } = options;
      const question = rawInput.trim().slice(0, 500);
      if (!question || abortControllerRef.current) return;

      setInput("");
      if (appendUser) setDocument(null);
      setSelectedScope(null);
      setIsMobileMenuOpen(false);
      stickToBottomRef.current = true;
      setIsAtBottom(true);
      if (!activeThreadIdRef.current) setActiveThreadId(`chat-${Date.now()}`);

      const history = messagesRef.current
        .slice(-6)
        .map((m) => ({
          role: m.sender === "user" ? ("user" as const) : ("assistant" as const),
          content: m.sender === "user" ? m.text : m.status === "done" ? summarizeAnswer(m.answer) : "",
        }))
        .filter((m) => m.content);

      const startedAt = Date.now();
      const assistantId = startedAt + 1;
      newMessageIdsRef.current.add(assistantId);
      const assistantMsg: AssistantMessageType = {
        id: assistantId,
        sender: "ai",
        question,
        ...(doc ? { document: doc } : {}),
        status: "connecting",
        startedAt,
        rawText: "",
        thinkingText: "",
      };
      setMessages((prev) => [
        ...prev,
        ...(appendUser
          ? [{ id: startedAt, sender: "user" as const, text: question, ...(doc ? { documentName: doc.name } : {}) }]
          : []),
        assistantMsg,
      ]);

      if (!navigator.onLine) {
        updateAssistantMessage(assistantId, (m) => ({
          ...m,
          status: "error",
          errorCode: "offline",
          errorMessage: "You appear to be offline. Reconnect to the internet and try again.",
        }));
        return;
      }

      const cacheKey = buildCacheKey(question);
      const cache = readCache(localStorage.getItem(CACHE_KEY));
      const cached = bypassCache || doc ? null : findCachedAnswer(cache, cacheKey);
      if (cached) {
        const meta: ResponseMeta = {
          totalMs: Date.now() - startedAt,
          thinkingMs: 0,
          inputTokens: 0,
          outputTokens: 0,
          thinkingTokens: 0,
          tokensPerSec: 0,
          estimated: false,
        };
        updateAssistantMessage(assistantId, (m) => ({
          ...m,
          status: "done",
          fromCache: true,
          answer: cached,
          rawText: JSON.stringify(cached),
          meta,
        }));
        return;
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;
      setIsBusy(true);

      let firstTokenAt = 0;
      let firstTextAt = 0;
      let rawText = "";
      let thinkingText = "";
      let model: string | undefined;
      let usage: { input: number; output: number; thinking: number } | null = null;

      const buildMeta = (): ResponseMeta => {
        const endedAt = Date.now();
        const estimated = !usage;
        const outputTokens = usage?.output ?? Math.ceil((rawText.length + thinkingText.length) / 4);
        const genSeconds = (endedAt - (firstTokenAt || endedAt)) / 1000;
        return {
          totalMs: endedAt - startedAt,
          thinkingMs: (firstTextAt || endedAt) - startedAt,
          inputTokens: usage?.input ?? 0,
          outputTokens,
          thinkingTokens: usage?.thinking ?? Math.ceil(thinkingText.length / 4),
          tokensPerSec: genSeconds > 0.2 ? outputTokens / genSeconds : 0,
          estimated,
          model,
        };
      };

      try {
        const res = await fetch("/api/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question, history, ...(doc ? { document: doc } : {}) }),
          signal: controller.signal,
        });
        if (!res.ok) {
          const data = await res.json().catch(() => null);
          const code: ErrorCode =
            data?.code === "guardrail" || res.status === 422
              ? "guardrail"
              : data?.code === "ratelimit" || res.status === 429
                ? "ratelimit"
                : "llm";
          throw new ApiError(data?.error || "Unknown error occurred.", code);
        }

        let completed = false;
        for await (const event of readNdjson(res)) {
          if (event.type === "start") model = event.model;
          else if (event.type === "thinking") {
            firstTokenAt ||= Date.now();
            thinkingText += event.delta;
            updateAssistantMessage(assistantId, (m) => ({ ...m, status: "thinking", thinkingText }));
          } else if (event.type === "text") {
            firstTokenAt ||= Date.now();
            firstTextAt ||= Date.now();
            rawText += event.delta;
            updateAssistantMessage(assistantId, (m) => ({ ...m, status: "writing", rawText }));
          } else if (event.type === "usage") usage = event.usage;
          else if (event.type === "done") {
            completed = true;
            const answer = event.answer;
            if (!doc) saveStorage(CACHE_KEY, upsertCache(cache, cacheKey, answer));
            const meta = buildMeta();
            updateAssistantMessage(assistantId, (m) => ({
              ...m,
              status: "done",
              answer,
              rawText,
              thinkingText,
              meta,
            }));
          } else if (event.type === "error") throw new ApiError(event.message, event.code ?? "llm");
        }
        if (!completed) throw new ApiError("Connection closed before the response finished.", "llm");
      } catch (e) {
        if (controller.signal.aborted) {
          const meta = buildMeta();
          updateAssistantMessage(assistantId, (m) => ({
            ...m,
            status: "stopped",
            rawText,
            thinkingText,
            meta,
          }));
        } else {
          const code: ErrorCode =
            e instanceof ApiError
              ? e.code
              : !navigator.onLine || e instanceof TypeError
                ? "offline"
                : "unknown";
          const errorMessage =
            code === "offline"
              ? "No internet connection. Please check your network and try again."
              : e instanceof Error
                ? e.message
                : "Unknown error occurred.";
          updateAssistantMessage(assistantId, (m) => ({
            ...m,
            status: "error",
            errorCode: code,
            errorMessage,
          }));
        }
      } finally {
        abortControllerRef.current = null;
        setIsBusy(false);
        requestAnimationFrame(() => inputRef.current?.focus());
      }
    },
    [document],
  );

  const stopGenerating = useCallback(() => abortControllerRef.current?.abort(), []);

  const regenerateLast = useCallback(() => {
    const last = messagesRef.current.at(-1);
    if (!last || last.sender !== "ai" || abortControllerRef.current) return;
    setMessages((prev) => prev.slice(0, -1));
    void submitQuestion(last.question, {
      appendUser: false,
      bypassCache: true,
      doc: last.document ?? null,
    });
  }, [submitQuestion]);

  const startNewChat = useCallback(() => {
    abortControllerRef.current?.abort();
    setActiveThreadId(null);
    setMessages([]);
    setDocument(null);
    setIsMobileMenuOpen(false);
    requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

  const selectThread = useCallback(
    (id: string) => {
      abortControllerRef.current?.abort();
      const found = threads.find((t) => t.id === id);
      if (!found) return;
      newMessageIdsRef.current.clear();
      setActiveThreadId(found.id);
      setMessages(found.messages);
      setIsMobileMenuOpen(false);
    },
    [threads],
  );

  const deleteThread = useCallback((id: string) => {
    setThreads((prev) => {
      const remaining = prev.filter((t) => t.id !== id);
      saveStorage(THREADS_KEY, JSON.stringify(remaining));
      return remaining;
    });
    if (activeThreadIdRef.current === id) {
      abortControllerRef.current?.abort();
      setActiveThreadId(null);
      setMessages([]);
    }
  }, []);

  const clearAllHistory = useCallback(() => {
    abortControllerRef.current?.abort();
    setThreads([]);
    setActiveThreadId(null);
    setMessages([]);
    try {
      localStorage.removeItem(THREADS_KEY);
      localStorage.removeItem(CACHE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: Theme = prev === "dark" ? "light" : "dark";
      window.document.documentElement.dataset.theme = next;
      saveStorage(THEME_KEY, next);
      return next;
    });
  }, []);

  const isEmpty = messages.length === 0;
  const headerTitle = messages.find((m) => m.sender === "user")?.text;
  const lastMessageId = messages.at(-1)?.id;

  const composer = (
    <Composer
      ref={inputRef}
      value={input}
      onChange={setInput}
      document={document}
      onChangeDocument={setDocument}
      modelName={apiInfo?.model}
      onSubmit={() => void submitQuestion(input)}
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
          <Sidebar
            theme={theme}
            threads={threads}
            activeThreadId={activeThreadId}
            onToggleTheme={toggleTheme}
            onClose={() => setIsSidebarOpen(false)}
            onNewChat={startNewChat}
            onSelectThread={selectThread}
            onDeleteThread={deleteThread}
            onOpenSettings={() => setSettingsTab("roles")}
          />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-1.5 px-2.5 md:px-4">
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(true)}
            aria-label="Open menu"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-muted transition-all duration-200 hover:bg-hover hover:text-ink active:scale-95 md:hidden"
          >
            <Menu size={20} />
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
              onClick={startNewChat}
              aria-label="New chat"
              title="New chat"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-muted transition-all duration-200 hover:bg-hover hover:text-ink active:scale-95 md:hidden"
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
            No internet connection
          </div>
        )}

        {isEmpty ? (
          <main className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4">
            <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center pb-[10vh]">
              <div className="enter flex flex-col items-center text-center">
                <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                  Who should handle this?
                </h1>
                <p className="mt-2.5 max-w-md text-[15px] text-muted">
                  Describe any task, situation, or attach a brief. SkopSiapa routes it to the right MT or EXCO role.
                </p>
              </div>
              <div className="enter mt-8" style={{ animationDelay: "60ms" }}>
                {composer}
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {suggestions.map((suggestion, index) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => void submitQuestion(suggestion)}
                    style={{ animationDelay: `${110 + index * 40}ms` }}
                    className="enter truncate whitespace-nowrap rounded-2xl border border-line px-3.5 py-2.5 text-left text-[13px] text-ink-2 transition-all duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:bg-subtle hover:text-ink active:scale-[0.99]"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          </main>
        ) : (
          <>
            <main ref={scrollContainerRef} onScroll={handleScroll} className="relative min-h-0 flex-1 overflow-y-auto px-4">
              <ol className="mx-auto w-full max-w-2xl space-y-8 pb-16 pt-4 sm:pb-24" role="log" aria-live="polite">
                {messages.map((msg) => (
                  <li key={msg.id} className="enter">
                    {msg.sender === "user" ? (
                      <div className="flex flex-col items-end gap-1.5">
                        {msg.documentName && (
                          <span className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-2.5 py-1 text-xs text-muted">
                            <FileText size={12} aria-hidden />
                            {msg.documentName}
                          </span>
                        )}
                        <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl bg-subtle px-4 py-2.5 text-[15px] leading-relaxed">
                          {msg.text}
                        </p>
                      </div>
                    ) : (
                      <AssistantMessage
                        message={msg}
                        isNew={newMessageIdsRef.current.has(msg.id)}
                        isLast={msg.id === lastMessageId}
                        isBusy={isBusy}
                        onSelectScope={setSelectedScope}
                        onRegenerate={regenerateLast}
                      />
                    )}
                  </li>
                ))}
              </ol>
            </main>

            <footer className="relative shrink-0 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              {!isAtBottom && (
                <button
                  type="button"
                  onClick={scrollToBottom}
                  aria-label="Scroll to bottom"
                  className="enter absolute -top-12 left-1/2 flex h-9 w-9 -translate-x-1/2 items-center justify-center rounded-full border border-line bg-surface/90 text-ink-2 shadow-sm backdrop-blur-sm transition-all duration-200 hover:bg-subtle active:scale-95"
                >
                  <ArrowDown size={16} />
                </button>
              )}
              <div className="mx-auto w-full max-w-2xl">
                {composer}
                <p className="mt-2 text-center text-xs text-muted">
                  Guidance based on official 2026/2027 scopes. Final decisions rest with MT.
                </p>
              </div>
            </footer>
          </>
        )}
      </div>

      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setIsMobileMenuOpen(false)}
            className="enter absolute inset-0 bg-black/40 backdrop-blur-[2px]"
          />
          <div className="absolute inset-y-0 left-0 w-[280px] max-w-[85vw] border-r border-line shadow-xl">
            <Sidebar
              theme={theme}
              threads={threads}
              activeThreadId={activeThreadId}
              onToggleTheme={toggleTheme}
              onClose={() => setIsMobileMenuOpen(false)}
              onNewChat={startNewChat}
              onSelectThread={selectThread}
              onDeleteThread={deleteThread}
              onOpenSettings={() => {
                setIsMobileMenuOpen(false);
                setSettingsTab("roles");
              }}
            />
          </div>
        </div>
      )}

      {settingsTab && (
        <SettingsModal
          initialTab={settingsTab}
          apiInfo={apiInfo}
          threadCount={threads.length}
          onClose={() => setSettingsTab(null)}
          onSelectScope={setSelectedScope}
          onClearAll={clearAllHistory}
        />
      )}

      {selectedScope && (
        <ScopeModal
          scope={selectedScope}
          onClose={() => setSelectedScope(null)}
          onAsk={(text) => void submitQuestion(text)}
        />
      )}
    </div>
  );
}
