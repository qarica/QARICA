import { describe, expect, it } from "vitest";
import { isPerformingOnlyGroup, runChecks, type ResolverContext } from "./bhyt-review-engine";
import { runDataQualityChecks } from "./bhyt-data-quality";
import { runInpatientChecks } from "./bhyt-inpatient-rules";
import { ruleAssurance } from "./bhyt-rule-assurance";
import { PARTIAL_CASE_BATCH_KINDS, PARTIAL_CASE_REASON } from "./bhyt-batches";
import { EvidenceRecorder } from "./bhyt-rule-evidence";

// Rà bộ quy tắc 17/12/2026: các quy tắc báo sai nhiều trên file BHXH đã nạp.
const L = (o: object = {}) => ({ case_ref: "LK1", patient_code: "BN1", department: "khoa a", icd: null, item_code: "dv1", item_name: "DV 1", quantity: 1, unit_price: 100, amount: 100, order_date: "2026-03-10", group_code: "2", ...o });
const ctx = (o: Partial<ResolverContext> = {}): ResolverContext => ({ priceCeiling: new Map(), icdRules: new Map(), approvedDepartments: new Map(), ...o });
const codes = (lines: object[], c: ResolverContext) => runChecks(lines as never, c).map((f) => f.rule_code);

describe("ICD_MISMATCH: mã ICD 3 ký tự với quy tắc chỉ cho phép mã con", () => {
  const c = ctx({ icdRules: new Map([["metformin", ["E11.0", "E11.9"]]]) });
  it("HIS gửi E11 (không có mã con) → không kết luận sai; ICD khác nhóm vẫn báo", () => {
    expect(codes([L({ item_code: "metformin", group_code: "4", icd: "E11" })], c)).not.toContain("ICD_MISMATCH");
    expect(codes([L({ item_code: "metformin", group_code: "4", icd: "E11.9" })], c)).not.toContain("ICD_MISMATCH");
    expect(codes([L({ item_code: "metformin", group_code: "4", icd: "J18" })], c)).toContain("ICD_MISMATCH");
    expect(codes([L({ item_code: "metformin", group_code: "4", icd: "E10" })], c)).toContain("ICD_MISMATCH");
  });
  it("khoảng mã (C00~C97) vẫn nhận mã 3 ký tự trong khoảng", () => {
    const r = ctx({ icdRules: new Map([["x", ["C00.0~C97.9"]]]) });
    expect(codes([L({ item_code: "x", icd: "C34" })], r)).not.toContain("ICD_MISMATCH");
    expect(codes([L({ item_code: "x", icd: "D10" })], r)).toContain("ICD_MISMATCH");
  });
  it("không nới chiều chống chỉ định: E11 không bị coi là thuộc mẫu chống chỉ định E11.2", () => {
    expect(codes([L({ item_code: "y", icd: "E11" })], ctx({ icdDeny: new Map([["y", ["E11.2"]]]) }))).not.toContain("ICD_CONTRAINDICATED");
  });
  it("mô tả ghi rõ nguồn là bảng của bệnh viện", () => {
    const f = runChecks([L({ item_code: "metformin", icd: "J18" })] as never, c).find((x) => x.rule_code === "ICD_MISMATCH");
    expect(f?.description).toContain("bảng chỉ định – ICD do bệnh viện nạp");
  });
});

describe("TECHNIQUE_NOT_APPROVED_FOR_DEPT: không báo khi file không cho biết khoa thực hiện", () => {
  it("chương nội soi chẩn đoán – can thiệp được coi là đơn vị thực hiện theo chỉ định", () => {
    expect(isPerformingOnlyGroup("20. NSCĐ CAN THIỆP")).toBe(true);
    expect(isPerformingOnlyGroup("20. NỘI SOI CHẨN ĐOÁN, CAN THIỆP")).toBe(true);
    expect(isPerformingOnlyGroup("27. PHẪU THUẬT NỘI SOI")).toBe(false);
  });
  it("dòng tiền khám (tên bắt đầu 'Khám', không có mã nhóm) không bị đọc như mã kỹ thuật", () => {
    const c = ctx({ approvedDepartments: new Map([["15.28", new Set(["khoa tai mũi họng"])]]) });
    expect(codes([L({ item_code: "15.28", item_name: "Khám Tai Mũi Họng", group_code: undefined, department: "khoa khám bệnh" })], c)).not.toContain("TECHNIQUE_NOT_APPROVED_FOR_DEPT");
    // Dịch vụ kỹ thuật thật, khoa không có trong danh sách duyệt → vẫn báo.
    expect(codes([L({ item_code: "15.28", item_name: "Mở sào bào", group_code: "8", department: "khoa khám bệnh" })], c)).toContain("TECHNIQUE_NOT_APPROVED_FOR_DEPT");
  });
});

describe("DUPLICATE_ITEM: thuốc so cả giờ y lệnh khi file có giờ", () => {
  const D = (at: string, o: object = {}) => L({ item_code: "para", item_name: "Paracetamol", group_code: "4", order_date: at.slice(0, 10), order_at: at, ...o });
  it("hai y lệnh thuốc khác giờ cùng ngày → không trùng; cùng giờ → trùng", () => {
    expect(codes([D("2026-03-10T08:00"), D("2026-03-10T20:00")], ctx())).not.toContain("DUPLICATE_ITEM");
    expect(codes([D("2026-03-10T08:00"), D("2026-03-10T08:00")], ctx())).toContain("DUPLICATE_ITEM");
  });
  it("file không có giờ hoặc không phải thuốc → giữ cách so theo ngày", () => {
    expect(codes([D("2026-03-10", { order_at: "2026-03-10" }), D("2026-03-10", { order_at: "2026-03-10" })], ctx())).toContain("DUPLICATE_ITEM");
    expect(codes([L({ order_at: "2026-03-10T08:00" }), L({ order_at: "2026-03-10T20:00" })], ctx())).toContain("DUPLICATE_ITEM");
  });
});

describe("Quy tắc cần toàn bộ chi phí của ca: không đánh giá trên file BHXH chỉ có dòng bị nêu", () => {
  it("lô chuyên đề, sau giám định quý, thanh tra là file một phần; tự kiểm tra và danh sách trước giám định thì không", () => {
    expect([...PARTIAL_CASE_BATCH_KINDS].sort()).toEqual(["INSPECTION", "QUARTERLY", "TOPIC"]);
  });
  it("DQ_LAST_ORDER_FAR_BEFORE_DISCHARGE: không báo, ghi chưa đánh giá được", () => {
    const far = { case_ref: "LK1", patient_code: "BN1", department: null, icd: null, item_code: "X", item_name: "DV", quantity: 1, unit_price: 100, amount: 100, visit_type: "03", treat_days: 12, admit_at: "2026-12-01T08:00", discharge_at: "2026-12-12T08:00", order_at: "2026-12-02T09:00", order_date: "2026-12-02" };
    expect(runDataQualityChecks([far] as never).map((f) => f.rule_code)).toContain("DQ_LAST_ORDER_FAR_BEFORE_DISCHARGE");
    const rec = new EvidenceRecorder();
    expect(runDataQualityChecks([far] as never, { partialCases: PARTIAL_CASE_REASON }, rec).map((f) => f.rule_code)).not.toContain("DQ_LAST_ORDER_FAR_BEFORE_DISCHARGE");
    const e = rec.finalize([]).DQ_LAST_ORDER_FAR_BEFORE_DISCHARGE;
    expect(e.evaluated).toBe(0); expect(e.insufficient).toBe(1); expect(e.reasons).toContain(PARTIAL_CASE_REASON);
  });
  it("BED_SURGICAL_PRICE_NO_PROCEDURE: không báo, ghi chưa đánh giá được", () => {
    const B = { case_ref: "LK1", patient_code: "BN1", department: "Ngoại", icd: null, item_code: "B-NK2", item_name: "Ngày giường bệnh Ngoại khoa loại 2", group_code: "15", quantity: 1, unit_price: 200000, amount: 200000, order_date: "2026-12-03", pay_ratio: 100 };
    const X = { ...B, item_code: "X", item_name: "Xét nghiệm công thức máu", group_code: "1", unit_price: 50000, amount: 50000 };
    expect(runInpatientChecks([B, X] as never).map((f) => f.rule_code)).toContain("BED_SURGICAL_PRICE_NO_PROCEDURE");
    const rec = new EvidenceRecorder();
    expect(runInpatientChecks([B, X] as never, { partialCases: PARTIAL_CASE_REASON }, rec).map((f) => f.rule_code)).not.toContain("BED_SURGICAL_PRICE_NO_PROCEDURE");
    expect(rec.finalize([]).BED_SURGICAL_PRICE_NO_PROCEDURE.evaluated).toBe(0);
  });
});

describe("XML_TOTAL_BALANCE: công thức là suy luận, chỉ cần đối chiếu", () => {
  it("không còn là lỗi dữ liệu tất định", () => {
    expect(ruleAssurance("XML_TOTAL_BALANCE")).toMatchObject({ verification: "NEEDS_VERIFICATION", outcome: "REVIEW_REQUIRED" });
    expect(ruleAssurance("XML_PP_DIEU_TRI_BLANK").verification).toBe("DETERMINISTIC");
  });
});
