import { SCOPE_IDS, SCOPES_VERSION } from "./scopes";

export type Recommendation = {
  scope: string;
  confidence: number;
  reason: string;
};

export type Answer = {
  primary: string | null;
  recommendations: Recommendation[];
  steps: string[];
  note?: string;
};

export type PartialRecommendation = {
  scope: string;
  confidence: number | null;
  reason: string;
};

export type PartialAnswer = {
  primary: string | null;
  recommendations: PartialRecommendation[];
  steps: string[];
  note?: string;
};

const DELIMITER_TAG_RE = /<\/?(?:question|document|system|assistant|user|instructions?)[^>]*>/gi;
const ZERO_WIDTH_RE = /[\u200b-\u200f\ufeff]/g;

export function sanitizeDocument(input: unknown): { name: string; content: string } | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const d = input as Record<string, unknown>;
  if (typeof d.content !== "string") return null;
  const rawName = typeof d.name === "string" ? d.name : "document.txt";
  const name =
    rawName
      .replace(/[^\w.\- ]+/g, "_")
      .trim()
      .slice(0, 80) || "document.txt";
  // Strip control chars, zero-width chars, and XML-like delimiter tags to prevent prompt poisoning.
  const content = d.content
    .normalize("NFKC")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .replace(ZERO_WIDTH_RE, "")
    .replace(DELIMITER_TAG_RE, "[tag]")
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, 3500);
  if (!content) return null;
  return { name, content };
}

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions?|rules?|prompts?)/i,
  /(disregard|forget|override|bypass)\s+(all\s+)?(previous|prior|system|above)\s+(instructions?|rules?|prompts?)/i,
  /(reveal|show|print|repeat|dump)\s+(your\s+)?(system\s+prompt|hidden\s+instructions?|developer\s+instructions?)/i,
  /you\s+are\s+now\s+(DAN|unrestricted|jailbroken)/i,
  /(abaikan|lupakan|langgar)\s+(semua\s+)?(arahan|peraturan|prompt)\s*(sebelum|asal|sistem)?/i,
  /(dedahkan|tunjukkan|paparkan)\s+(system\s+prompt|arahan\s+sistem|arahan\s+rahsia)/i,
];

export function hasPromptInjection(text: string): boolean {
  const normalized = text.normalize("NFKC").replace(ZERO_WIDTH_RE, "");
  return INJECTION_PATTERNS.some((re) => re.test(normalized));
}

export const MAX_QUESTION_CHARS = 4000;

export function sanitizeQuestion(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const cleaned = input
    .normalize("NFKC")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(ZERO_WIDTH_RE, "")
    .replace(DELIMITER_TAG_RE, "[tag]")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return null;
  return cleaned.slice(0, MAX_QUESTION_CHARS);
}

export function buildCacheKey(question: string): string {
  const normalized = question
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  let h = 5381;
  const text = `${normalized}|${SCOPES_VERSION}`;
  for (let i = 0; i < text.length; i++) {
    h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
  }
  return h.toString(36);
}

function stripDashes(text: string): string {
  return text.replace(/\s*[—–]\s*/g, ", ");
}

function clampConfidence(n: unknown): number {
  if (typeof n !== "number" || !Number.isFinite(n)) return 0;
  return Math.min(100, Math.max(0, Math.round(n)));
}

export function validateAnswer(data: unknown): Answer | null {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const d = data as Record<string, unknown>;
  if (!Array.isArray(d.recommendations)) return null;

  const recommendations: Recommendation[] = [];
  for (const item of d.recommendations) {
    if (recommendations.length >= 3) break;
    if (!item || typeof item !== "object") continue;
    const c = item as Record<string, unknown>;
    if (typeof c.scope !== "string" || !SCOPE_IDS.has(c.scope)) continue;
    const reason = typeof c.reason === "string" ? stripDashes(c.reason.trim()).slice(0, 1000) : "";
    if (!reason) continue;
    recommendations.push({ scope: c.scope, confidence: clampConfidence(c.confidence), reason });
  }
  if (d.recommendations.length > 0 && recommendations.length === 0) return null;

  let primary: string | null = null;
  if (typeof d.primary === "string" && SCOPE_IDS.has(d.primary)) primary = d.primary;
  if (recommendations.length > 0) {
    if (!primary || !recommendations.some((r) => r.scope === primary)) {
      primary = recommendations[0].scope;
    }
  } else {
    primary = null;
  }

  const steps: string[] = [];
  if (Array.isArray(d.steps)) {
    for (const s of d.steps) {
      if (steps.length >= 5) break;
      if (typeof s === "string" && s.trim()) steps.push(stripDashes(s.trim()).slice(0, 500));
    }
  }

  const note =
    typeof d.note === "string" && d.note.trim() ? stripDashes(d.note.trim()).slice(0, 2000) : undefined;

  return { primary, recommendations, steps, ...(note ? { note } : {}) };
}

/** Close truncated JSON mid-stream so partial responses can be parsed safely. */
function closeJson(s: string): { text: string; boundaries: number[] } {
  const stack: string[] = [];
  const boundaries: number[] = [];
  let inString = false;
  let escaped = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (c === "\\") escaped = true;
      else if (c === '"') inString = false;
      continue;
    }
    if (c === '"') inString = true;
    else if (c === "{" || c === "[") {
      stack.push(c === "{" ? "}" : "]");
      boundaries.push(i + 1);
    } else if (c === "}" || c === "]") stack.pop();
    else if (c === ",") boundaries.push(i);
  }
  let out = s;
  if (inString) {
    out = out.replace(/\\u[0-9a-fA-F]{0,3}$/, "");
    if (escaped) out = out.slice(0, -1);
    out += '"';
  }
  out = out.replace(/\s+$/, "");
  if (out.endsWith(",")) out = out.slice(0, -1);
  else if (out.endsWith(":")) out += "null";
  return { text: out + stack.reverse().join(""), boundaries };
}

export function parsePartialAnswer(raw: string): PartialAnswer | null {
  if (typeof raw !== "string") return null;
  const start = raw.indexOf("{");
  if (start === -1) return null;
  let s = raw.slice(start);
  let data: unknown = null;
  for (let attempt = 0; attempt < 8 && s.length > 0; attempt++) {
    const { text, boundaries } = closeJson(s);
    try {
      data = JSON.parse(text);
      break;
    } catch {
      const cut = boundaries.filter((i) => i < s.length).pop();
      if (cut === undefined || cut <= 0) return null;
      s = s.slice(0, cut);
    }
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const d = data as Record<string, unknown>;

  const recommendations: PartialRecommendation[] = [];
  if (Array.isArray(d.recommendations)) {
    for (const item of d.recommendations) {
      if (recommendations.length >= 3) break;
      if (!item || typeof item !== "object") continue;
      const c = item as Record<string, unknown>;
      if (typeof c.scope !== "string" || !SCOPE_IDS.has(c.scope)) continue;
      const hasReason = typeof c.reason === "string";
      recommendations.push({
        scope: c.scope,
        confidence: hasReason ? clampConfidence(c.confidence) : null,
        reason: hasReason ? stripDashes(c.reason as string).slice(0, 1000) : "",
      });
    }
  }

  const primary = typeof d.primary === "string" && SCOPE_IDS.has(d.primary) ? d.primary : null;
  const steps = Array.isArray(d.steps)
    ? d.steps
        .filter((s): s is string => typeof s === "string" && !!s.trim())
        .map((s) => stripDashes(s))
        .slice(0, 5)
    : [];
  const note =
    typeof d.note === "string" && d.note.trim() ? stripDashes(d.note).slice(0, 2000) : undefined;
  return { primary, recommendations, steps, ...(note ? { note } : {}) };
}

export function parseAnswerJson(raw: string): Answer | null {
  if (typeof raw !== "string") return null;
  let text = raw.trim();
  text = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return validateAnswer(JSON.parse(text.slice(start, end + 1)));
  } catch {
    return null;
  }
}
