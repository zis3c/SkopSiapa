import { getCloudflareContext } from "@opennextjs/cloudflare";
import { NextRequest, NextResponse } from "next/server";
import { hasPromptInjection, parseAnswerJson, sanitizeDocument, sanitizeQuestion } from "@/lib/answer";
import { getModelInfo, streamLlm } from "@/lib/llm";
import { buildHistoryMessages } from "@/lib/prompt";

export const dynamic = "force-dynamic";

const MAX_PER_HOUR = 30;
const WINDOW_MS = 60 * 60 * 1000;
const MAX_RATE_LIMIT_ENTRIES = 1000;
const MAX_BODY_BYTES = 16 * 1024;

const requestCounts = new Map<string, { count: number; expiresAt: number }>();

function pruneExpired(now: number) {
  for (const [key, entry] of requestCounts) {
    if (now > entry.expiresAt) requestCounts.delete(key);
  }
  if (requestCounts.size > MAX_RATE_LIMIT_ENTRIES) {
    const excess = requestCounts.size - MAX_RATE_LIMIT_ENTRIES;
    let removed = 0;
    for (const key of requestCounts.keys()) {
      requestCounts.delete(key);
      if (++removed >= excess) break;
    }
  }
}

function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  if (requestCounts.size >= MAX_RATE_LIMIT_ENTRIES) pruneExpired(now);
  const record = requestCounts.get(ip);
  if (!record || now > record.expiresAt) {
    requestCounts.set(ip, { count: 1, expiresAt: now + WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }
  record.count += 1;
  const retryAfterSec = Math.max(1, Math.ceil((record.expiresAt - now) / 1000));
  return { allowed: record.count <= MAX_PER_HOUR, retryAfterSec };
}

function isAllowedOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  const host = req.headers.get("host");
  try {
    const parsed = new URL(origin);
    if (host && parsed.host === host) return true;
    if (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") return true;
  return parsed.origin === "https://skopsiapa.zis3c.dev";
  } catch {
    return false;
  }
}

type RateLimitBinding = {
  limit: (options: { key: string }) => Promise<{ success: boolean }>;
};

async function checkEdgeRateLimit(ip: string): Promise<boolean> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const limiter = (env as Record<string, unknown> | undefined)?.ASK_RATE_LIMITER as
      | RateLimitBinding
      | undefined;
    if (limiter && typeof limiter.limit === "function") {
      const { success } = await limiter.limit({ key: ip });
      return success;
    }
  } catch {
    // Outside Cloudflare Workers runtime (e.g. next dev / vitest)
  }
  return true;
}

async function verifyTurnstileToken(token: unknown, remoteip: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET;
  if (!secret) return true;
  const expectedHostnames = new Set(
    (process.env.TURNSTILE_HOSTNAMES ?? "")
      .split(",")
      .map((h) => h.trim())
      .filter(Boolean),
  );
  if (typeof token !== "string" || token.length === 0 || token.length > 2048 || expectedHostnames.size === 0) {
    return false;
  }
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      signal: AbortSignal.timeout(10_000),
      body: new URLSearchParams({
        secret,
        response: token,
        ...(remoteip && remoteip !== "local" ? { remoteip } : {}),
      }),
    });
    if (!r.ok) return false;
    const result = (await r.json()) as {
      success?: unknown;
      action?: unknown;
      hostname?: unknown;
    };
    return (
      result.success === true &&
      result.action === "ask" &&
      typeof result.hostname === "string" &&
      expectedHostnames.has(result.hostname)
    );
  } catch {
    return false;
  }
}

export async function GET() {
  return NextResponse.json(
    { ok: true, ...getModelInfo() },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/**
 * Response is NDJSON, one event per line:
 * {type:"start",model} {type:"thinking",delta} {type:"text",delta} {type:"usage",usage} {type:"done",answer} {type:"error",code,message}
 */
export async function POST(req: NextRequest) {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json({ ok: false, code: "forbidden", error: "Origin not allowed." }, { status: 403 });
  }

  const contentLength = Number(req.headers.get("content-length") || "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return NextResponse.json({ ok: false, code: "bad_request", error: "Request body too large." }, { status: 413 });
  }

  const ip =
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-real-ip") ||
    "local";

  const edgeAllowed = await checkEdgeRateLimit(ip);
  if (!edgeAllowed) {
    return NextResponse.json(
      { ok: false, code: "ratelimit", error: "Too many requests. Please slow down and try again in a minute." },
      { status: 429, headers: { "Retry-After": "60" } },
    );
  }

  const rate = checkRateLimit(ip);
  if (!rate.allowed) {
    return NextResponse.json(
      { ok: false, code: "ratelimit", error: "Too many requests. Please try again in an hour." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } },
    );
  }

  let body: unknown;
  try {
    const rawBody = await req.text();
    if (rawBody.length > MAX_BODY_BYTES) {
      return NextResponse.json({ ok: false, code: "bad_request", error: "Request body too large." }, { status: 413 });
    }
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ ok: false, code: "bad_request", error: "Invalid request format." }, { status: 400 });
  }

  const payload = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const turnstileOk = await verifyTurnstileToken(payload.turnstileToken, ip);
  if (!turnstileOk) {
    return NextResponse.json(
      { ok: false, code: "turnstile", error: "Bot verification failed. Please refresh and try again." },
      { status: 403 },
    );
  }
  const question = sanitizeQuestion(payload.question);
  if (!question) {
    return NextResponse.json(
      { ok: false, code: "bad_request", error: "Please enter a question (max 500 characters)." },
      { status: 400 },
    );
  }

  const document = sanitizeDocument(payload.document);
  const history = buildHistoryMessages(payload.history);
  const hasInjectedHistory = history.some((m) => m.role === "user" && hasPromptInjection(m.content));
  if (hasPromptInjection(question) || hasInjectedHistory || (document && hasPromptInjection(document.content))) {
    return NextResponse.json(
      {
        ok: false,
        code: "guardrail",
        error: "Blocked by safety guardrails: prompt-injection or instruction-override text detected.",
      },
      { status: 422 },
    );
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (obj: unknown) => {
        try {
          controller.enqueue(encoder.encode(JSON.stringify(obj) + "\n"));
        } catch {
          // client disconnected
        }
      };
      send({ type: "start", model: getModelInfo().model });
      let rawText = "";
      try {
        for await (const event of streamLlm(question, history, req.signal, document)) {
          if (event.type === "text") rawText += event.delta;
          send(event);
        }
        const answer = parseAnswerJson(rawText);
        if (!answer) throw new Error("Invalid LLM response");
        send({ type: "done", answer });
      } catch (e) {
        if (!req.signal.aborted) {
          console.error("SkopSiapa LLM failed:", e instanceof Error ? e.message : e);
          send({
            type: "error",
            code: "llm",
            message: "The AI service could not respond right now. Please try again in a moment.",
          });
        }
      } finally {
        try {
          controller.close();
        } catch {
          // already closed
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
