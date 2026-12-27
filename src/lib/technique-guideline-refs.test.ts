import { describe, expect, it } from "vitest";
import { GUIDELINE_REFS, guidelineRefsFor } from "./technique-guideline-refs";
import { buildRuleCatalog } from "./bhyt-rule-catalog";

describe("căn cứ phác đồ BYT 12/2026 ở Danh mục kỹ thuật", () => {
  it("gắn đúng dịch vụ: HbA1c, Fructosamin, albumin niệu, siêu âm ổ bụng, NS1, tiêm bao gân", () => {
    const ids = (n: string) => guidelineRefsFor(n).map((r) => r.id);
    expect(ids("Định lượng HbA1c [Máu]")).toEqual(["DM_HBA1C"]);
    expect(ids("Định lượng Fructosamin")).toEqual(["DM_FRUCTOSAMINE"]);
    expect(ids("Định lượng Albumin niệu (Microalbumin)")).toEqual(["DM_UACR"]);
    expect(ids("Siêu âm ổ bụng")).toEqual(["DM_US_ABDOMEN"]);
    expect(ids("Dengue virus NS1Ag test nhanh")).toEqual(["DENGUE_NS1"]);
    expect(ids("Tiêm bao gân gấp ngón tay")).toEqual(["TRIGGER_FINGER_INJECTION"]);
    expect(ids("Xét nghiệm đường máu mao mạch tại giường (một lần)")).toEqual(["DM_CAPILLARY"]);
    expect(ids("Tổng phân tích tế bào máu ngoại vi (bằng máy đếm laser)").sort()).toEqual(["DENGUE_CBC", "DM_CBC"]);
  });
  it("không gắn nhầm: creatinin niệu không phải creatinin máu, siêu âm tim thai không phải siêu âm tim, Clo test không phải điện giải", () => {
    expect(guidelineRefsFor("Định lượng Creatinin niệu").map((r) => r.id)).toEqual(["DM_UACR"]);
    expect(guidelineRefsFor("Siêu âm tim thai").map((r) => r.id)).toEqual([]);
    expect(guidelineRefsFor("Clo test chẩn đoán H.pylori").map((r) => r.id)).toEqual([]);
    expect(guidelineRefsFor("Phẫu thuật nội soi cắt ruột thừa")).toEqual([]);
  });
  it("mỗi căn cứ ghi số trang, mã quy tắc nêu kèm có trong danh mục quy tắc BHYT", () => {
    const codes = new Set(buildRuleCatalog().map((r) => r.code));
    for (const r of GUIDELINE_REFS) {
      expect(r.clause, r.id).toMatch(/trang \d+/);
      if (r.rule) for (const c of r.rule.split(", ")) expect(codes.has(c), `${r.id}: ${c}`).toBe(true);
    }
  });
});
