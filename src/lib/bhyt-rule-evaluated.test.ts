import { describe, expect, it } from "vitest";
import { ruleEvaluated } from "./bhyt-rule-evaluated";
import { buildRunReport } from "./bhyt-run-report";
import { buildRuleCatalog } from "./bhyt-rule-catalog";
import { CROSS_PATIENT_RULES } from "./bhyt-coverage";

const L = (name: string, o: object = {}) => ({ case_ref: "LK1", patient_code: "BN1", department: "K1", icd: "J20", item_code: "C1", item_name: name, quantity: 1, unit_price: 1, amount: 1, order_date: "2026-03-01", group_code: "3", ...o });
const lines = [L("Công khám", { group_code: "13" }), L("Ngày giường nội khoa", { group_code: "15" }), L("Natri clorid 0,9%", { group_code: "4" }), L("Tổng phân tích tế bào máu", { group_code: "1" })];

describe("bằng chứng thực thi theo quy tắc (evaluated)", () => {
  const ev = ruleEvaluated(lines as never, { scope: "all" });
  it("phủ phần lớn catalog: họ giường/khám/dữ liệu có số dòng, quy tắc theo tên chỉ đếm dòng khớp", () => {
    const cat = buildRuleCatalog();
    expect(Object.keys(ev).filter((c) => cat.some((r) => r.code === c)).length).toBeGreaterThan(cat.length * 0.8);
    expect(ev.BED_SHORT_STAY).toBe(1); expect(ev.EXAM_REPEATED_SPECIALTY).toBe(1);
    expect(ev.LAB_INTERVAL_HBA1C_90D).toBe(0); // không có dòng HbA1c → NOT_APPLICABLE, không PASS
  });
  it("lượt local không đánh giá quy tắc liên người bệnh; lượt all/cross thì có", () => {
    const local = ruleEvaluated(lines as never, { scope: "local" });
    for (const c of CROSS_PATIENT_RULES) { expect(c in local, c).toBe(false); expect(c in ev, c).toBe(true); }
  });
  it("báo cáo: PASS chỉ khi có dòng đã đánh giá; 0 dòng → NOT_APPLICABLE; chưa có bộ đếm → INSUFFICIENT_DATA; có tên phiên bản quy tắc", () => {
    const r = buildRunReport({ byRule: {}, coverage: null, evaluated: ev });
    const st = (c: string) => r.rules.find((x) => x.code === c)!;
    expect(st("BED_SHORT_STAY").status).toBe("PASS");
    expect(st("LAB_INTERVAL_HBA1C_90D").status).toBe("NOT_APPLICABLE");
    expect(r.rule_master.version).toMatch(/^rm\d+-[0-9a-f]{8}$/);
    expect(r.rule_master.rules_with_evaluation).toBeGreaterThan(0);
    for (const x of r.rules) if (!(x.code in ev) && x.status !== "REFERENCE_MISSING") expect(x.status, x.code).toBe("INSUFFICIENT_DATA");
  });
  it("quy tắc chỉ đánh giá một phần dữ liệu không hiển thị PASS và nêu số dòng đã đánh giá", () => {
    const r = buildRunReport({ byRule: {}, coverage: { reference_missing: [], insufficient_data: [{ key: "age", count: 2, reason: "Thiếu tuổi" }] }, evaluated: { ...ev, DRUG_SAFETY_AGE: 5 } });
    const x = r.rules.find((y) => y.code === "DRUG_SAFETY_AGE");
    expect(x?.status).toBe("INSUFFICIENT_DATA");
  });
});

describe("evaluated: quy tắc đặc thù và XML", () => {
  const ln = (name: string, o: object = {}) => ({ case_ref: "C", patient_code: "P", department: "K", icd: "J20", item_code: "X", item_name: name, quantity: 1, unit_price: 1, amount: 1, order_date: "2026-03-01", ...o }) as never;
  it("DVKT/thông báo đặc thù có khóa: 0 khi không có dòng thuộc đối tượng, >0 khi có", () => {
    const ev = ruleEvaluated([ln("Nội soi dạ dày"), ln("Siêu âm tuyến giáp")], { scope: "all" });
    expect(ev.ENDOSCOPY_DIAG_WITH_INTERVENTION).toBe(1); expect(ev.THYROID_US_WITH_NECK_US).toBe(1); expect(ev.DENGUE_NS1_AND_ANTIBODY).toBe(0);
  });
  it("file không có cột XML: quy tắc XML_* không được tính là đã đánh giá", () => {
    expect(ruleEvaluated([ln("Khám")], { scope: "all", hasXml: false }).XML_TOTAL_BALANCE).toBe(0);
    expect(ruleEvaluated([ln("Khám")], { scope: "all", hasXml: true }).XML_TOTAL_BALANCE).toBe(1);
  });
});
