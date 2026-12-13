"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { buildCacheKey } from "@/lib/answer";
import { findCachedAnswer, readCache, upsertCache } from "@/lib/cache";
import {
  readNdjson,
  summarizeAnswer,
  type AssistantMessage,
  type ChatMessage,
  type ChatThread,
  type ErrorCode,
  type ResponseMeta,
} from "@/lib/chat";

const THREADS_KEY = "skopsiapa_threads_v1";
const CACHE_KEY = "skopsiapa_cache_v1";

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

export function saveStorage(key: string, value: string) {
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

export function useChatSession(
  isReady: boolean,
  onAfterFinish?: () => void,
  getTurnstileToken?: () => string,
) {
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isBusy, setIsBusy] = useState(false);

  const messagesRef = useRef<ChatMessage[]>([]);
  const activeThreadIdRef = useRef<string | null>(null);
  const skipReorderRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const newMessageIdsRef = useRef<Set<number>>(new Set());

  messagesRef.current = messages;
  activeThreadIdRef.current = activeThreadId;

  useEffect(() => {
    setThreads(loadThreads());
  }, []);

  useEffect(() => {
    if (!isReady || isBusy || messages.length === 0) return;
    if (skipReorderRef.current) {
      skipReorderRef.current = false;
      return;
    }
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

  const updateAssistantMessage = (id: number, updater: (m: AssistantMessage) => AssistantMessage) =>
    setMessages((prev) => prev.map((m) => (m.id === id && m.sender === "ai" ? updater(m) : m)));

  const submitQuestion = useCallback(
    async (rawInput: string, options: { appendUser?: boolean; bypassCache?: boolean } = {}) => {
      const { appendUser = true, bypassCache = false } = options;
      const question = rawInput.trim().slice(0, 500);
      if (!question || abortControllerRef.current) return;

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
      const assistantMsg: AssistantMessage = {
        id: assistantId,
        sender: "ai",
        question,
        status: "connecting",
        startedAt,
        rawText: "",
        thinkingText: "",
      };
      setMessages((prev) => [
        ...prev,
        ...(appendUser ? [{ id: startedAt, sender: "user" as const, text: question }] : []),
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
      const cached = bypassCache ? null : findCachedAnswer(cache, cacheKey);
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
          body: JSON.stringify({
            question,
            history,
            ...(getTurnstileToken ? { turnstileToken: getTurnstileToken() } : {}),
          }),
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
            thinkingText += event.delta.replace(/\s*[—–]\s*/g, ", ");
            updateAssistantMessage(assistantId, (m) => ({ ...m, status: "thinking", thinkingText }));
          } else if (event.type === "text") {
            firstTokenAt ||= Date.now();
            firstTextAt ||= Date.now();
            rawText += event.delta.replace(/\s*[—–]\s*/g, ", ");
            updateAssistantMessage(assistantId, (m) => ({
              ...m,
              status: "writing",
              thinkingMs: m.thinkingMs ?? firstTextAt - startedAt,
              rawText,
            }));
          } else if (event.type === "usage") usage = event.usage;
          else if (event.type === "done") {
            completed = true;
            const answer = event.answer;
            saveStorage(CACHE_KEY, upsertCache(cache, cacheKey, answer));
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
        onAfterFinish?.();
      }
    },
    [onAfterFinish, getTurnstileToken],
  );

  const stopGenerating = useCallback(() => abortControllerRef.current?.abort(), []);

  const regenerateLast = useCallback(() => {
    const last = messagesRef.current.at(-1);
    if (!last || last.sender !== "ai" || abortControllerRef.current) return;
    setMessages((prev) => prev.slice(0, -1));
    void submitQuestion(last.question, { appendUser: false, bypassCache: true });
  }, [submitQuestion]);

  const startNewChat = useCallback(() => {
    abortControllerRef.current?.abort();
    setActiveThreadId(null);
    setMessages([]);
  }, []);

  const selectThread = useCallback(
    (id: string) => {
      abortControllerRef.current?.abort();
      const found = threads.find((t) => t.id === id);
      if (!found) return;
      newMessageIdsRef.current.clear();
      skipReorderRef.current = true;
      setActiveThreadId(found.id);
      setMessages(found.messages);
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

  return {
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
  };
}
