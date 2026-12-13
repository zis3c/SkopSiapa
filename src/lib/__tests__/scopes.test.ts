import { describe, expect, it } from "vitest";
import { ORG, SCOPES, SCOPE_IDS } from "../scopes";

describe("scopes data", () => {
  it("has 12 unique scopes: 5 MT and 7 EXCO", () => {
    expect(SCOPES).toHaveLength(12);
    expect(new Set(SCOPES.map((s) => s.id)).size).toBe(12);
    expect(SCOPES.filter((s) => s.group === "MT")).toHaveLength(5);
    expect(SCOPES.filter((s) => s.group === "EXCO")).toHaveLength(7);
  });

  it("each scope has slug id, name, summary, tasks, and examples", () => {
    for (const s of SCOPES) {
      expect(s.id).toMatch(/^[a-z0-9-]+$/);
      expect(s.name.length).toBeGreaterThan(2);
      expect(s.summary.length).toBeGreaterThan(5);
      expect(s.tasks.length).toBeGreaterThanOrEqual(2);
      expect(s.examples.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("contains no personal information (phone or matric numbers)", () => {
    const text = JSON.stringify({ ORG, SCOPES });
    expect(text).not.toMatch(/01\d[-\s]?\d{7,8}/);
    expect(text).not.toMatch(/[A-Z]\d{8}/);
  });

  it("SCOPE_IDS matches SCOPES list", () => {
    expect(SCOPE_IDS.size).toBe(SCOPES.length);
    expect(SCOPE_IDS.has("president")).toBe(true);
    expect(SCOPE_IDS.has("exco-operations-logistics")).toBe(true);
  });

  it("Operations & Logistics owns digital systems", () => {
    const ops = SCOPES.find((s) => s.id === "exco-operations-logistics");
    expect(ops).toBeDefined();
    expect(ops!.tasks.some((t) => /digital systems/i.test(t))).toBe(true);
  });
});
