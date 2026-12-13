import type { Answer } from "./answer";
import type { Lang } from "./lang";
import { getScope } from "./scopes";

export type AssistantStatus = "connecting" | "thinking" | "writing" | "done" | "stopped" | "error";
export type ErrorCode = "offline" | "guardrail" | "llm" | "ratelimit" | "unknown";

export type ResponseMeta = {
  totalMs: number;
  thinkingMs: number;
  inputTokens: number;
  outputTokens: number;
  thinkingTokens: number;
  tokensPerSec: number;
  estimated: boolean;
  model?: string;
};

export type UserMessage = {
  id: number;
  sender: "user";
  text: string;
  documentName?: string;
};

export type AssistantMessage = {
  id: number;
  sender: "ai";
  question: string;
  lang?: Lang;
  document?: { name: string; content: string };
  status: AssistantStatus;
  startedAt: number;
  thinkingMs?: number;
  rawText: string;
  thinkingText: string;
  answer?: Answer;
  meta?: ResponseMeta;
  errorMessage?: string;
  errorCode?: ErrorCode;
  fromCache?: boolean;
};

export type ChatMessage = UserMessage | AssistantMessage;

export type ChatThread = {
  id: string;
  title: string;
  updatedAt: number;
  messages: ChatMessage[];
};

export type StreamEvent =
  | { type: "start"; model: string }
  | { type: "thinking"; delta: string }
  | { type: "text"; delta: string }
  | { type: "usage"; usage: { input: number; output: number; thinking: number } }
  | { type: "done"; answer: Answer }
  | { type: "error"; message: string; code?: ErrorCode };

export async function* readNdjson(res: Response): AsyncGenerator<StreamEvent> {
  if (!res.body) return;
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        yield JSON.parse(line) as StreamEvent;
      } catch {
        // skip malformed line
      }
    }
  }
  if (buffer.trim()) {
    try {
      yield JSON.parse(buffer) as StreamEvent;
    } catch {
      // ignore trailing fragment
    }
  }
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${Math.max(0, Math.round(ms))}ms`;
  const s = ms / 1000;
  if (s < 60) return `${s.toFixed(1)}s`;
  const m = Math.floor(s / 60);
  return `${m}m ${Math.round(s - m * 60)}s`;
}

export function formatTokens(n: number): string {
  if (n >= 10000) return `${Math.round(n / 1000)}k`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(Math.round(n));
}

export function answerToPlainText(a: Answer): string {
  const lines: string[] = [];
  a.recommendations.forEach((r, i) => {
    const name = getScope(r.scope)?.name ?? r.scope;
    lines.push(`${i === 0 ? "Primary recommendation" : "Also relevant"}: ${name} (${r.confidence}%)`);
    lines.push(r.reason, "");
  });
  if (a.steps.length) {
    lines.push("Next steps:");
    a.steps.forEach((s, i) => lines.push(`${i + 1}. ${s}`));
    lines.push("");
  }
  if (a.note) lines.push(`Note: ${a.note}`);
  return lines.join("\n").trim();
}

export function summarizeAnswer(a: Answer | undefined): string {
  if (!a) return "";
  if (a.recommendations.length === 0) return (a.note ?? "").slice(0, 400);
  const names = a.recommendations
    .map((r) => getScope(r.scope)?.name)
    .filter(Boolean)
    .join(", ");
  const reason = a.recommendations[0]?.reason ?? a.note ?? "";
  return `Scope: ${names || "none"}. ${reason}`.slice(0, 400);
}
