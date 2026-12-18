import { describe, expect, it } from "vitest";
import { caseGuide } from "./bhyt-explain";

describe("caseGuide", () => {
  it("diễn giải mã BHXH kèm sheet và file nguồn", () => {
    const g = caseGuide("BHXH_TH72_RESULTS", "THUOC_CDDT_Q3.xlsx")!;
    expect(g.title).toContain("TH72");
    expect(g.todo).toContain("THUOC_CDDT_Q3.xlsx");
    expect(caseGuide("BHXH_KT32")!.title).toContain("KT32");
  });
  it("có hướng dẫn cho quy tắc nội bộ và có mặc định cho mã lạ", () => {
    expect(caseGuide("DUPLICATE_ITEM")!.todo).toContain("HIS");
    expect(caseGuide("RULE_MOI")!.title).toBe("RULE_MOI");
    expect(caseGuide(null)).toBeNull();
  });
});

import { caseGuide as caseGuideKt251 } from "./bhyt-explain";
import { parseFlaggedLines as parseKt251 } from "./bhyt-review-engine";
describe("KT251 giường nằm ghép", () => {
  it("diễn giải riêng, có cả mã có/không hậu tố _RESULTS", () => {
    expect(caseGuideKt251("BHXH_KT251_RESULTS")?.title).toContain("nằm ghép");
    expect(caseGuideKt251("BHXH_KT251")?.todo).toContain("50%");
  });
  it("lấy tiền từ cột T_KIEM_TRA_BHYT (tiền bị từ chối), không lấy THANH_TIEN", () => {
    const rows = [["Ghi chú"], ["MA_LK", "MA_BN", "MA_CP", "NGAY_YL", "THANH_TIEN", "T_KIEM_TRA_BHYT"], ["LK1", "BN1", "G01", "2026-07-01", 500000, 120000]];
    const p = parseKt251(rows);
    expect(p.lines[0].refused_amount).toBe(120000);
    expect(p.lines[0].amount).toBe(500000);
  });
  it("cột “Số tiền xuất toán” của file BHXH (xuất toán một phần) là tiền dòng; cột “Xuất toán” chữ của QARICA không bị nhận nhầm", () => {
    const rows = [["MA_LK", "MA_BN", "MA_CP", "NGAY_YL", "THANH_TIEN_BH", "Số tiền xuất toán", "Xuất toán"], ["LK1", "BN1", "G01", "2026-07-01", 500000, 200000, "Đồng ý xuất toán"]];
    const p = parseKt251(rows);
    expect(p.lines[0].refused_amount).toBe(200000);
    expect(p.lines[0].amount).toBe(500000);
  });
});
