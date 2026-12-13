import { describe, expect, it } from "vitest";
import { detectLang } from "../lang";

describe("detectLang", () => {
  it("keeps Malay prompts in Malay", () => {
    expect(detectLang("Sapa urus poster program?")).toBe("ms");
    expect(detectLang("kalau ada yang sakit, sapa urus?")).toBe("ms");
    expect(detectLang("Bendahari buat apa?")).toBe("ms");
    expect(detectLang("siapa pimpin pasukan ni")).toBe("ms");
  });

  it("routes every other language to English", () => {
    expect(detectLang("who responsible lead the team?")).toBe("en");
    expect(detectLang("Who handles event posters?")).toBe("en");
    expect(detectLang("活动里的食物或餐饮是谁负责的?")).toBe("en");
    expect(detectLang("Кто отвечает за еду?")).toBe("en");
    expect(detectLang("poster")).toBe("en");
  });
});
