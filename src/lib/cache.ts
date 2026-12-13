import type { Answer } from "./answer";

export type CacheEntry = {
  key: string;
  answer: Answer;
};

const MAX_ENTRIES = 3;
const MAX_BYTES = 3700;

function isValidEntry(x: unknown): x is CacheEntry {
  if (!x || typeof x !== "object") return false;
  const e = x as Record<string, unknown>;
  return typeof e.key === "string" && !!e.answer && typeof e.answer === "object";
}

export function readCache(raw: string | null | undefined): CacheEntry[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.filter(isValidEntry).slice(0, MAX_ENTRIES);
  } catch {
    return [];
  }
}

export function findCachedAnswer(entries: CacheEntry[], key: string): Answer | null {
  return entries.find((e) => e.key === key)?.answer ?? null;
}

export function upsertCache(entries: CacheEntry[], key: string, answer: Answer): string {
  const next = [{ key, answer }, ...entries.filter((e) => e.key !== key)].slice(0, MAX_ENTRIES);
  let json = JSON.stringify(next);
  while (next.length > 1 && encodeURIComponent(json).length > MAX_BYTES) {
    next.pop();
    json = JSON.stringify(next);
  }
  return json;
}
