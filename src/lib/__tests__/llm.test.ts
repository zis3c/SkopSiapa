import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { askLlm } from "../llm";

const validAnswer = {
  primary: "president",
  recommendations: [{ scope: "president", confidence: 90, reason: "Leads the society." }],
  steps: ["Consult MT."],
};

function mockResponse(content: string, ok = true, status = 200) {
  return { ok, status, json: async () => ({ choices: [{ message: { content } }] }) } as Response;
}

describe("askLlm", () => {
  beforeEach(() => {
    process.env.LLM_API_KEY = "oc_sk_test";
    process.env.LLM_ENDPOINT = "https://example.test/v1";
    process.env.LLM_MODEL = "test-model";
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.LLM_API_KEY;
    delete process.env.LLM_ENDPOINT;
    delete process.env.LLM_MODEL;
  });

  it("sends question and parses JSON response", async () => {
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) =>
      mockResponse(JSON.stringify(validAnswer)),
    );
    vi.stubGlobal("fetch", fetchMock);
    const out = await askLlm("Who is the head?", []);
    expect(out.primary).toBe("president");
    const body = JSON.parse(fetchMock.mock.calls[0][1]!.body as string);
    expect(body.model).toBe("test-model");
    expect(body.messages[0].role).toBe("system");
    expect(body.messages.at(-1).content).toContain("Who is the head?");
  });

  it("retries once on invalid response", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(mockResponse("not json"))
      .mockResolvedValueOnce(mockResponse(JSON.stringify(validAnswer)));
    vi.stubGlobal("fetch", fetchMock);
    const out = await askLlm("Who is the head?", []);
    expect(out.primary).toBe("president");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("fails after two attempts", async () => {
    const fetchMock = vi.fn(async () => mockResponse("broken"));
    vi.stubGlobal("fetch", fetchMock);
    await expect(askLlm("Who is the head?", [])).rejects.toThrow();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("fails immediately without API key", async () => {
    delete process.env.LLM_API_KEY;
    await expect(askLlm("Who is the head?", [])).rejects.toThrow();
  });
});
