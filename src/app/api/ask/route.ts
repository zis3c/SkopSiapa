import { NextRequest, NextResponse } from "next/server";
import { hasPromptInjection, parseAnswerJson, sanitizeDocument, sanitizeQuestion } from "@/lib/answer";
import { getModelInfo, streamLlm } from "@/lib/llm";
import { buildHistoryMessages } from "@/lib/prompt";

export const dynamic = "force-dynamic";

const MAX_PER_HOUR = 30;
const WINDOW_MS = 60 * 60 * 1000;

const requestCounts = new Map<string, { count: number; expiresAt: number }>();

function isWithinRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = requestCounts.get(ip);
  if (!record || now > record.expiresAt) {
    requestCounts.set(ip, { count: 1, expiresAt: now + WINDOW_MS });
    return true;
  }
  record.count += 1;
  return record.count <= MAX_PER_HOUR;
}

export async function GET() {
  return NextResponse.json({ ok: true, ...getModelInfo() });
}

/**
 * Response is NDJSON, one event per line:
 * {type:"start",model} {type:"thinking",delta} {type:"text",delta} {type:"usage",usage} {type:"done",answer} {type:"error",code,message}
 */
export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local";

  if (!isWithinRateLimit(ip)) {
    return NextResponse.json(
      { ok: false, code: "ratelimit", error: "Too many requests. Please try again in an hour." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, code: "bad_request", error: "Invalid request format." }, { status: 400 });
  }

  const payload = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const question = sanitizeQuestion(payload.question);
  if (!question) {
    return NextResponse.json(
      { ok: false, code: "bad_request", error: "Please enter a question (max 500 characters)." },
      { status: 400 },
    );
  }

  const document = sanitizeDocument(payload.document);
  if (hasPromptInjection(question) || (document && hasPromptInjection(document.content))) {
    return NextResponse.json(
      {
        ok: false,
        code: "guardrail",
        error: "Blocked by safety guardrails: prompt-injection or instruction-override text detected.",
      },
      { status: 422 },
    );
  }

  const history = buildHistoryMessages(payload.history);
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
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
