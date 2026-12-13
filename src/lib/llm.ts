import { parseAnswerJson, type Answer } from "./answer";
import { buildHistoryMessages, buildSystemPrompt, type HistoryMessage } from "./prompt";

const DEFAULT_ENDPOINT = "https://opencode.ai/inference/go/openai/v1";
const DEFAULT_MODEL = "deepseek-v4.1-flash";
const DEFAULT_SESSION = "skopsiapa";
const TIMEOUT_MS = 15000;
const IDLE_TIMEOUT_MS = 25000;
const MAX_TOKENS = 2000;

type ChatCompletionMessage = { role: "system" | "user" | "assistant"; content: string };

export type TokenUsage = {
  input: number;
  output: number;
  thinking: number;
};

export type LlmEvent =
  | { type: "thinking"; delta: string }
  | { type: "text"; delta: string }
  | { type: "usage"; usage: TokenUsage };

export type DocumentInput = { name: string; content: string } | null;

function getConfig() {
  return {
    endpoint: (process.env.LLM_ENDPOINT || DEFAULT_ENDPOINT).replace(/\/+$/, ""),
    model: process.env.LLM_MODEL || DEFAULT_MODEL,
    session: process.env.LLM_SESSION || DEFAULT_SESSION,
  };
}

export function getModelInfo() {
  const { endpoint, model, session } = getConfig();
  let host = endpoint;
  try {
    host = new URL(endpoint).host;
  } catch {
    // keep raw string if not a valid URL
  }
  return {
    model,
    host,
    session,
    temperature: 0.2,
    maxTokens: MAX_TOKENS,
    configured: !!process.env.LLM_API_KEY,
  };
}

function buildMessages(
  question: string,
  history: HistoryMessage[],
  document?: DocumentInput,
  language?: "en" | "ms",
): ChatCompletionMessage[] {
  const userContent = document
    ? `<document name="${document.name}">\n${document.content}\n</document>\n\n<question>${question}</question>`
    : `<question>${question}</question>`;
  const languageRule: ChatCompletionMessage[] = language
    ? [
        {
          role: "system",
          content:
            language === "ms"
              ? "Preferred reply language: Bahasa Melayu only. Use the Malay role names in every reason, step, and note. Do not reply in any other language."
              : "Preferred reply language: English only. Use the English role names in every reason, step, and note. Do not reply in any other language.",
        },
      ]
    : [];
  return [
    { role: "system", content: buildSystemPrompt() },
    ...languageRule,
    ...history.map((m) => ({ role: m.role, content: m.content })),
    { role: "user", content: userContent },
  ];
}

async function callOnce(
  question: string,
  history: HistoryMessage[],
  apiKey: string,
): Promise<Answer> {
  const { endpoint, model, session } = getConfig();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${endpoint}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "x-opencode-session": session,
      },
      body: JSON.stringify({
        model,
        messages: buildMessages(question, history),
        temperature: 0.2,
        max_tokens: MAX_TOKENS,
        response_format: { type: "json_object" },
      }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`LLM HTTP ${res.status}`);
    const data = (await res.json()) as { choices?: { message?: { content?: unknown } }[] };
    const content = data.choices?.[0]?.message?.content;
    const answer = parseAnswerJson(typeof content === "string" ? content : "");
    if (!answer) throw new Error("Invalid LLM response");
    return answer;
  } finally {
    clearTimeout(timer);
  }
}

export async function askLlm(question: string, history: HistoryMessage[]): Promise<Answer> {
  const apiKey = process.env.LLM_API_KEY;
  if (!apiKey) throw new Error("LLM_API_KEY is not configured");
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await callOnce(question, buildHistoryMessages(history), apiKey);
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("LLM request failed");
}

type StreamChunk = {
  choices?: { delta?: { content?: unknown; reasoning_content?: unknown; reasoning?: unknown } }[];
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    completion_tokens_details?: { reasoning_tokens?: number };
  };
};

function toNumber(n: unknown): number {
  return typeof n === "number" && Number.isFinite(n) ? n : 0;
}

/**
 * Streams model output as thinking/text/usage events.
 * Retries once only if the connection fails before any chunk arrives.
 */
export async function* streamLlm(
  question: string,
  history: HistoryMessage[],
  signal?: AbortSignal,
  document?: DocumentInput,
  language?: "en" | "ms",
): AsyncGenerator<LlmEvent> {
  const apiKey = process.env.LLM_API_KEY;
  if (!apiKey) throw new Error("LLM_API_KEY is not configured");
  const { endpoint, model, session } = getConfig();
  const messages = buildMessages(question, buildHistoryMessages(history), document, language);

  let res: Response | null = null;
  let controller: AbortController | null = null;
  let lastError: unknown;
  for (let attempt = 0; attempt < 2 && !res; attempt++) {
    controller = new AbortController();
    const c = controller;
    const abort = () => c.abort();
    signal?.addEventListener("abort", abort, { once: true });
    const timer = setTimeout(abort, TIMEOUT_MS);
    try {
      const r = await fetch(`${endpoint}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
          "x-opencode-session": session,
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.2,
          max_tokens: MAX_TOKENS,
          response_format: { type: "json_object" },
          stream: true,
          stream_options: { include_usage: true },
        }),
        signal: c.signal,
      });
      if (!r.ok || !r.body) throw new Error(`LLM HTTP ${r.status}`);
      res = r;
    } catch (e) {
      lastError = e;
      if (signal?.aborted) break;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
    }
  }
  if (!res || !res.body || !controller) {
    throw lastError instanceof Error ? lastError : new Error("LLM request failed");
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let idleTimer = setTimeout(() => controller?.abort(), IDLE_TIMEOUT_MS);
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => controller?.abort(), IDLE_TIMEOUT_MS);
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data:")) continue;
        const data = trimmed.slice(5).trim();
        if (!data || data === "[DONE]") continue;
        let chunk: StreamChunk;
        try {
          chunk = JSON.parse(data) as StreamChunk;
        } catch {
          continue;
        }
        const delta = chunk.choices?.[0]?.delta;
        const thinking = delta?.reasoning_content ?? delta?.reasoning;
        if (typeof thinking === "string" && thinking) yield { type: "thinking", delta: thinking };
        if (typeof delta?.content === "string" && delta.content) {
          yield { type: "text", delta: delta.content };
        }
        if (chunk.usage) {
          yield {
            type: "usage",
            usage: {
              input: toNumber(chunk.usage.prompt_tokens),
              output: toNumber(chunk.usage.completion_tokens),
              thinking: toNumber(chunk.usage.completion_tokens_details?.reasoning_tokens),
            },
          };
        }
      }
    }
  } finally {
    clearTimeout(idleTimer);
    reader.releaseLock();
  }
}
