import { describe, expect, it } from "vitest";
import { buildHistoryMessages, buildSystemPrompt } from "../prompt";
import { SCOPES } from "../scopes";

describe("system prompt", () => {
  it("includes all scope ids and core guardrails", () => {
    const p = buildSystemPrompt();
    for (const s of SCOPES) expect(p).toContain(s.id);
    expect(p).toContain("JSON");
    expect(p).toContain("LANGUAGE RULE");
    expect(p).toContain("personal information");
    expect(p).toContain("NEVER");
    expect(p).toContain("<question>");
    expect(p).not.toContain("Madam Yan");
  });
});

describe("chat history", () => {
  it("keeps only the last 6 valid messages", () => {
    const input = [
      ...Array.from({ length: 10 }, (_, i) => ({
        role: i % 2 === 0 ? "user" : "assistant",
        content: `m${i}`,
      })),
      { role: "admin", content: "drop" },
      { role: "user", content: 123 },
    ];
    const out = buildHistoryMessages(input);
    expect(out).toHaveLength(6);
    expect(out[0].content).toBe("m4");
    expect(out[5].content).toBe("m9");
  });
  it("rejects non-array input", () => {
    expect(buildHistoryMessages("invalid")).toEqual([]);
  });
});
