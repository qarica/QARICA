import { describe, expect, it } from "vitest";
import { buildRuleCatalog } from "./bhyt-rule-catalog";
import { ruleAssurance } from "./bhyt-rule-assurance";
import { runDvktChecks } from "./bhyt-dvkt-rules";
import { runPtttCdhaChecks } from "./bhyt-pttt-cdha-rules";
import { runLabDrugChecks } from "./bhyt-lab-drug-rules";
import type { ReviewLine } from "./bhyt-review-engine";

const L = (name: string, o: Partial<ReviewLine> = {}): ReviewLine => ({ case_ref: "LK1", item_code: `C${Math.random()}`, item_name: name, quantity: 1, unit_price: 100, amount: 100, order_date: null, ...o } as ReviewLine);

describe("V2 — catalog 285 quy tắc và mức bảo đảm", () => {
  it("đủ 285 quy tắc, mỗi quy tắc có mức bảo đảm hợp lệ; quy tắc chưa xác minh không thành kết luận chắc chắn", () => {
    const cat = buildRuleCatalog();
    expect(cat).toHaveLength(285);
    expect(new Set(cat.map((r) => r.code)).size).toBe(285);
    for (const r of cat) {
      expect(r.assurance).toEqual(ruleAssurance(r.code));
      if (r.assurance.verification === "NEEDS_VERIFICATION") expect(r.assurance.outcome).toBe("REVIEW_REQUIRED");
    }
    expect(cat.filter((r) => r.assurance.verification === "DETERMINISTIC").length).toBeGreaterThan(5);
  });
});

describe("V2 — thiếu ngày y lệnh không được coi là cùng ngày", () => {
  it("số lần/ngày không gộp các dòng thiếu ngày", () => {
    const lines = [L("Monitoring sản khoa"), L("Monitoring sản khoa")];
    expect(runDvktChecks(lines).map((f) => f.rule_code)).not.toContain("DVKT_OBSTETRIC_MONITOR_REPEAT");
    const dated = lines.map((l) => ({ ...l, order_date: "2026-01-01" }));
    expect(runDvktChecks(dated).map((f) => f.rule_code)).toContain("DVKT_OBSTETRIC_MONITOR_REPEAT");
  });
  it("AFB > 2 lần/ngày và CT nhiều lần/ngày không gộp dòng thiếu ngày", () => {
    const afb = [1, 2, 3].map(() => L("Nhuộm AFB soi trực tiếp"));
    expect(runLabDrugChecks(afb).map((f) => f.rule_code)).not.toContain("LAB_AFB_OVER_2_PER_DAY");
    expect(runLabDrugChecks(afb.map((l) => ({ ...l, order_date: "2026-01-01" }))).map((f) => f.rule_code)).toContain("LAB_AFB_OVER_2_PER_DAY");
    const ct = [1, 2].map(() => L("Chụp cắt lớp vi tính 64 dãy sọ não"));
    expect(runPtttCdhaChecks(ct).map((f) => f.rule_code)).not.toContain("CDHA_CT64_MULTI_PER_DAY");
    expect(runPtttCdhaChecks(ct.map((l) => ({ ...l, order_date: "2026-01-01" }))).map((f) => f.rule_code)).toContain("CDHA_CT64_MULTI_PER_DAY");
  });
  it("LDL nội suy không gom các dòng thiếu ngày", () => {
    const lines = ["Định lượng cholesterol toàn phần", "Định lượng triglycerid", "Định lượng HDL cholesterol", "Định lượng LDL cholesterol"].map((n) => L(n));
    expect(runLabDrugChecks(lines).map((f) => f.rule_code)).not.toContain("LAB_LDL_WITH_LIPID_PANEL");
    expect(runLabDrugChecks(lines.map((l) => ({ ...l, order_date: "2026-01-01" }))).map((f) => f.rule_code)).toContain("LAB_LDL_WITH_LIPID_PANEL");
  });
});
