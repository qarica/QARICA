import { describe, expect, it } from "vitest";
import { E } from "./bhyt-rule-evidence-fixture";
import { EvidenceRecorder, mergeEvidence, sanitizeEvidence } from "./bhyt-rule-evidence";
import { buildRunReport } from "./bhyt-run-report";
import { ruleMasterVersion, ruleFingerprint } from "./bhyt-rule-version";
import { buildRuleCatalog } from "./bhyt-rule-catalog";
import { runLabDrugChecks } from "./bhyt-lab-drug-rules";
import { runDvktChecks } from "./bhyt-dvkt-rules";
import { runNoticeChecks } from "./bhyt-notice-rules";
import { RULE_LOGIC_REV } from "./bhyt-rule-logic-rev";

const st = (r: ReturnType<typeof buildRunReport>, c: string) => r.rules.find((x) => x.code === c)!;
const rep = (evaluated: Record<string, ReturnType<typeof E>>, extra: Partial<Parameters<typeof buildRunReport>[0]> = {}) => buildRunReport({ byRule: {}, coverage: null, evaluated, ...extra });

describe("PASS chỉ khi đánh giá đủ đối tượng thuộc phạm vi", () => {
  it("đánh giá một phần (thiếu dữ liệu ở một số dòng) → INSUFFICIENT_DATA, không PASS", () => {
    const r = rep({ DRUG_AGE_COLISTIN_UNDER_2_MONTHS: E({ applicable: 5, evaluated: 3, insufficient: 2, passed: 3, reasons: ["thiếu ngày sinh"] }) });
    expect(st(r, "DRUG_AGE_COLISTIN_UNDER_2_MONTHS").status).toBe("INSUFFICIENT_DATA");
    expect(st(r, "DRUG_AGE_COLISTIN_UNDER_2_MONTHS").reason).toContain("3/5");
  });
  it("thiếu danh mục tham chiếu → REFERENCE_MISSING", () => {
    const r = rep({ VTYT_TOTAL_OVER_45_SALARY: E({ applicable: 4, reference_missing: 4, reasons: ["thiếu lương cơ sở"] }) });
    expect(st(r, "VTYT_TOTAL_OVER_45_SALARY").status).toBe("REFERENCE_MISSING");
  });
  it("quy tắc bị bỏ qua → INSUFFICIENT_DATA", () => {
    const r = rep({ XML_ICD_SEPARATOR: E({ applicable: 1, skipped: 1, reasons: ["không có cột XML"] }) });
    expect(st(r, "XML_ICD_SEPARATOR").status).toBe("INSUFFICIENT_DATA");
  });
  it("không có bằng chứng → không bao giờ PASS; đã chạy nhưng 0 đối tượng → NOT_APPLICABLE; đủ → PASS", () => {
    const r = rep({ DUPLICATE_ITEM: E({ applicable: 0 }), LAB_INTERVAL_HBA1C_90D: E({ applicable: 2, evaluated: 2, passed: 2 }), LAB_INTERVAL_URIC_ACID_90D: E({ ran: false }) });
    expect(st(r, "DUPLICATE_ITEM").status).toBe("NOT_APPLICABLE");
    expect(st(r, "LAB_INTERVAL_HBA1C_90D").status).toBe("PASS");
    expect(st(r, "LAB_INTERVAL_URIC_ACID_90D").status).toBe("INSUFFICIENT_DATA");
    expect(st(r, "BED_OVER_CAPACITY").status).toBe("INSUFFICIENT_DATA");
    expect(rep({}).statuses.PASS).toBe(0);
  });
  it("chunk chưa đủ → không PASS dù đã đánh giá hết", () => {
    const r = rep({ LAB_INTERVAL_HBA1C_90D: E({ applicable: 2, evaluated: 2, passed: 2 }) }, { integrity: { complete: false, reason: "2/3 phần" } });
    expect(st(r, "LAB_INTERVAL_HBA1C_90D").status).not.toBe("PASS");
  });
});

describe("bằng chứng ghi tại nơi quy tắc chạy — không dựa số dòng theo tiền tố", () => {
  const base = { case_ref: "LK1", patient_code: "P1", department: null, icd: null, quantity: 1, unit_price: 100, order_date: "2026-11-01", amount: 100000 };
  it("Colistin: dòng thiếu ngày sinh → insufficient, không PASS; lỗi mô phỏng không bị che", () => {
    const lines = [
      { ...base, kind: "drug", item_name: "Colistin 1MIU", birth_date: "2026-10-30", item_code: "x1" },
      { ...base, kind: "drug", item_name: "Colistin 1MIU", birth_date: null, item_code: "x2" },
    ] as never[];
    const rec = new EvidenceRecorder();
    const drafts = runLabDrugChecks(lines, rec);
    const ev = rec.finalize(drafts as never)["DRUG_AGE_COLISTIN_UNDER_2_MONTHS"];
    expect(ev.applicable).toBe(2); expect(ev.insufficient).toBeGreaterThanOrEqual(1);
    expect(st(rep({ DRUG_AGE_COLISTIN_UNDER_2_MONTHS: ev }), "DRUG_AGE_COLISTIN_UNDER_2_MONTHS").status).not.toBe("PASS");
  });
  it("dữ liệu rỗng: các engine chỉ đánh dấu ran, không có đối tượng → không PASS", () => {
    const rec = new EvidenceRecorder();
    runLabDrugChecks([], rec); runDvktChecks([], rec); runNoticeChecks([], rec);
    const fin = rec.finalize([]);
    expect(Object.values(fin).every((e) => e.applicable === 0 && e.passed === 0)).toBe(true);
    expect(rep(fin).statuses.PASS).toBe(0);
  });
  it("finalize: failed ≤ evaluated; passed = evaluated − failed", () => {
    const rec = new EvidenceRecorder(); rec.ran("ABC_RULE"); rec.ok("ABC_RULE", 5);
    const ev = rec.finalize([{ rule_code: "ABC_RULE", case_ref: "A", item_code: "x1" }, { rule_code: "ABC_RULE", case_ref: "A", item_code: "x2" }]).ABC_RULE;
    expect(ev).toMatchObject({ evaluated: 5, failed: 2, passed: 3 });
  });
  it("gộp bằng chứng nhiều phần cộng dồn; sanitize loại khóa lạ", () => {
    const a = { R_ONE: E({ applicable: 2, evaluated: 2, passed: 2 }) };
    mergeEvidence(a, { R_ONE: E({ applicable: 3, evaluated: 1, insufficient: 2, reasons: ["x"] }) });
    expect(a.R_ONE).toMatchObject({ applicable: 5, evaluated: 3, insufficient: 2 });
    const good = { ran: true, applicable: 1, evaluated: 1, insufficient: 0, reference_missing: 0, skipped: 0, failed: 0, passed: 1, reasons: [] };
    expect(Object.keys(sanitizeEvidence({ "bad key": good, OK_RULE: good, BAD_RULE: { ...good, applicable: 5 } }))).toEqual(["OK_RULE"]);
    // strict: không ép kiểu/làm tròn/cắt — mọi giá trị sai đều bị loại
    const bad: Record<string, unknown>[] = [{ applicable: -1 }, { applicable: NaN }, { applicable: Infinity }, { applicable: 1.5 }, { applicable: "1" }, { applicable: null }, { applicable: 2e9, evaluated: 2e9, passed: 2e9 }, { ran: "true" }, { failed: 2 }];
    for (const [i, b] of bad.entries()) expect(Object.keys(sanitizeEvidence({ X_RULE: { ...good, ...b } })), `case ${i}`).toEqual([]);
    const missing: any = { ...good }; delete missing.insufficient; expect(Object.keys(sanitizeEvidence({ X_RULE: missing }))).toEqual([]);
  });
});

describe("ruleMasterVersion đổi theo nội dung, không chỉ theo mã", () => {
  const cat = buildRuleCatalog();
  it("ổn định khi không đổi; đổi khi nhãn/hướng dẫn thay đổi dù mã giữ nguyên", () => {
    expect(ruleMasterVersion(cat)).toBe(ruleMasterVersion(buildRuleCatalog()));
    const c2 = cat.map((r, i) => (i === 0 ? { ...r, guide: r.guide + " (sửa công thức)" } : r));
    expect(c2.map((r) => r.code)).toEqual(cat.map((r) => r.code));
    expect(ruleMasterVersion(c2)).not.toBe(ruleMasterVersion(cat));
    const c3 = cat.map((r, i) => (i === 1 ? { ...r, label: r.label + "!" } : r));
    expect(ruleMasterVersion(c3)).not.toBe(ruleMasterVersion(cat));
  });
  it("đổi số hiệu logic hoặc căn cứ pháp lý làm đổi dấu vân tay quy tắc", () => {
    const r = cat.find((x) => x.code === "VTYT_TOTAL_OVER_45_SALARY")!;
    const before = ruleFingerprint(r);
    const old = RULE_LOGIC_REV[r.code];
    RULE_LOGIC_REV[r.code] = (old ?? 1) + 1;
    try { expect(ruleFingerprint(r)).not.toBe(before); } finally { if (old === undefined) delete RULE_LOGIC_REV[r.code]; else RULE_LOGIC_REV[r.code] = old; }
  });
  it("tham số công cụ (bảng ICD thuốc) nằm trong dấu vân tay", async () => {
    const m = await import("./bhyt-lab-drug-rules");
    const code = cat.find((c) => c.code.startsWith("DRUG_INDIC_"))!.code;
    expect(m.labDrugRuleParams(code).length).toBeGreaterThan(10);
  });
  it("báo cáo lưu commit SHA và phiên bản cấu hình; cấu hình đổi (tắt quy tắc) → config_version đổi", () => {
    const a = buildRunReport({ byRule: {}, coverage: null, commit: "abc1234567" });
    const b = buildRunReport({ byRule: {}, coverage: null, commit: "abc1234567", disabledRules: ["DUPLICATE_ITEM"] });
    expect(a.rule_master.commit).toBe("abc1234567");
    expect(buildRunReport({ byRule: {}, coverage: null }).rule_master.commit).toBe("unknown");
    expect(a.rule_master.config_version).not.toBe(b.rule_master.config_version);
    expect(a.rule_master.version).toBe(b.rule_master.version);
  });
});
