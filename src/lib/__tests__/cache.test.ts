import { describe, expect, it } from "vitest";
import { findCachedAnswer, readCache, upsertCache } from "../cache";
import type { Answer } from "../answer";

const sampleAnswer = (primary: string): Answer => ({
  primary,
  recommendations: [{ scope: primary, confidence: 90, reason: "Test" }],
  steps: ["Step 1"],
});

describe("cache", () => {
  it("returns empty array for invalid raw strings", () => {
    expect(readCache(undefined)).toEqual([]);
    expect(readCache("{invalid")).toEqual([]);
    expect(readCache(JSON.stringify([{ bad: 1 }]))).toEqual([]);
  });

  it("stores and finds entries by key", () => {
    const json = upsertCache([], "k1", sampleAnswer("president"));
    const entries = readCache(json);
    expect(findCachedAnswer(entries, "k1")?.primary).toBe("president");
    expect(findCachedAnswer(entries, "missing")).toBeNull();
  });

  it("caps stored entries at 3", () => {
    let entries = readCache(upsertCache([], "k1", sampleAnswer("president")));
    entries = readCache(upsertCache(entries, "k2", sampleAnswer("secretary")));
    entries = readCache(upsertCache(entries, "k3", sampleAnswer("treasurer")));
    entries = readCache(upsertCache(entries, "k4", sampleAnswer("exco-operations-logistics")));
    expect(entries).toHaveLength(3);
    expect(findCachedAnswer(entries, "k4")).not.toBeNull();
    expect(findCachedAnswer(entries, "k1")).toBeNull();
  });
});
