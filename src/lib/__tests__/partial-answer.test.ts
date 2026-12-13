import { describe, expect, it } from "vitest";
import { parsePartialAnswer } from "../answer";

const fullJson = JSON.stringify({
  primary: "secretary",
  recommendations: [
    { scope: "secretary", confidence: 88, reason: 'Manages "official" society letters.' },
    { scope: "president", confidence: 40, reason: "Signs off on letters." },
  ],
  steps: ["Draft letter.", "Send for review."],
  note: "MT should confirm.",
});

describe("parsePartialAnswer", () => {
  it("returns null without braces", () => {
    expect(parsePartialAnswer("")).toBeNull();
    expect(parsePartialAnswer("abc")).toBeNull();
  });

  it("parses every stream prefix without throwing", () => {
    for (let i = 1; i <= fullJson.length; i++) {
      const out = parsePartialAnswer(fullJson.slice(0, i));
      expect(out === null || Array.isArray(out.recommendations)).toBe(true);
    }
  });

  it("reveals partial reason and waits for reason before confidence", () => {
    const cut = fullJson.indexOf("society letters.");
    const out = parsePartialAnswer(fullJson.slice(0, cut));
    expect(out?.primary).toBe("secretary");
    expect(out?.recommendations[0].confidence).toBe(88);
    expect(out?.recommendations[0].reason).toBe('Manages "official" ');

    const early = parsePartialAnswer(fullJson.slice(0, fullJson.indexOf('"reason"')));
    expect(early?.recommendations[0].confidence).toBeNull();
  });

  it("hides partial scope ids", () => {
    const out = parsePartialAnswer('{"primary":"sec');
    expect(out?.primary).toBeNull();
  });

  it("matches full payload when complete", () => {
    const out = parsePartialAnswer(fullJson);
    expect(out?.recommendations).toHaveLength(2);
    expect(out?.steps).toEqual(["Draft letter.", "Send for review."]);
    expect(out?.note).toBe("MT should confirm.");
  });
});
