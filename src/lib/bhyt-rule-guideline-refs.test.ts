import { describe, expect, it } from "vitest";
import { buildRuleCatalog } from "./bhyt-rule-catalog";
import { caseGuide } from "./bhyt-explain";
import { RULE_GUIDELINE_REFS, withGuidelineRef } from "./bhyt-rule-guideline-refs";
import { RULE_LEGAL } from "./bhyt-rule-legal";

describe("căn cứ phác đồ Bộ Y tế hiện hành của quy tắc", () => {
  const catalog = new Map(buildRuleCatalog().map((r) => [r.code, r]));
  it("mọi mã có trong danh mục quy tắc; hướng dẫn trên màn hình Quy tắc và Chi tiết phát hiện đều có dòng phác đồ", () => {
    for (const [code, ref] of Object.entries(RULE_GUIDELINE_REFS)) {
      expect(catalog.has(code), code).toBe(true);
      // Hướng dẫn đã có sẵn đúng câu phác đồ thì không nối lại.
      expect(catalog.get(code)!.guide, code).toContain(catalog.get(code)!.guide.includes("Phác đồ Bộ Y tế hiện hành:") ? "Phác đồ Bộ Y tế hiện hành:" : ref);
      expect(caseGuide(code)!.todo, code).toContain(ref);
    }
  });
  it("không dẫn quyết định đã bị thay làm căn cứ hiện hành, chỉ nêu là văn bản bị thay", () => {
    for (const [code, ref] of Object.entries(RULE_GUIDELINE_REFS)) for (const old of ["2065", "3310", "5448", "2767", "3942", "1314", "1762", "1494", "2834", "3931"]) {
      const m = ref.match(new RegExp(`QĐ ${old}/QĐ-BYT`));
      if (m) expect(ref, code).toMatch(new RegExp(`thay QĐ ${old}/QĐ-BYT`));
    }
  });
  it("quy tắc AFP không còn dẫn QĐ 2065 như văn bản hiện hành", () => {
    const g = catalog.get("LAB_INTERVAL_AFP_90D_NO_LIVER_CA")!.guide;
    expect(g).toContain("đã được QĐ 2855/QĐ-BYT ngày 25/9/2024 thay thế");
    expect(g).not.toMatch(/^QĐ 2065/);
  });
  it("không đổi trạng thái căn cứ pháp lý; quy tắc khác giữ nguyên chữ; không nối hai lần", () => {
    expect(catalog.get("LAB_INTERVAL_AFP_90D_NO_LIVER_CA")!.legal).toBe("UNVERIFIED");
    expect(catalog.get("LAB_INTERVAL_HBV_VIRAL_LOAD_90D")!.legal).toBe("VERIFIED");
    expect(withGuidelineRef("PRICE_ABOVE_NQ", "abc")).toBe("abc");
    const once = withGuidelineRef("LAB_INTERVAL_HBV_VIRAL_LOAD_90D", "x");
    expect(withGuidelineRef("LAB_INTERVAL_HBV_VIRAL_LOAD_90D", once)).toBe(once);
    expect(Object.keys(RULE_LEGAL).length).toBeGreaterThan(0);
  });
});
