import { describe, expect, it } from "vitest";
import { annotateFund, fundEstimate, lineMoney, moneyConsistency } from "./bhyt-money";
import { LINE_ALIASES, locateColumns } from "./bhyt-review-engine";

describe("khái niệm tiền: bệnh viện / BHYT / quỹ / cùng chi trả / tự trả", () => {
  // Dòng mẫu tổng hợp: giá BV 1.000.000; giá BH 800.000 (TYLE_TT_BH 100); mức hưởng 80% → T_BHTT = BV×BH%×80% = 800.000 (theo công thức chuẩn);
  // T_BNCCT = BH×MUC_HUONG_BH(100%) − T_BHTT = 0; T_BNTT = BV − BHTT − BNCCT = 200.000.
  const m = lineMoney({ amount_basis: "BH", amount: 800000, hospital_amount: 1000000, fund_paid: 800000, copay: 0, patient_paid: 200000, other_source: null });
  it("nhất quán: BHTT + BNCCT + BNTT = BV", () => { expect(moneyConsistency(m)).toBe("OK"); });
  it("lệch > 1 đồng → MISMATCH; thiếu trường → INCOMPLETE; BHTT > BH → MISMATCH", () => {
    expect(moneyConsistency({ ...m, patient: 150000 })).toBe("MISMATCH");
    expect(moneyConsistency({ ...m, fund: null })).toBe("INCOMPLETE");
    expect(moneyConsistency({ ...m, hospital: null })).toBe("INCOMPLETE");
    expect(moneyConsistency({ ...m, fund: 900000 })).toBe("MISMATCH");
  });
  it("ước tính quỹ = tiền nghi vấn × T_BHTT/THANH_TIEN_BH; mức hưởng 80% trên giá BH 1.000.000 → quỹ 80%", () => {
    const mm = lineMoney({ amount_basis: "BH", amount: 1000000, hospital_amount: 1000000, fund_paid: 800000, copay: 0, patient_paid: 200000, other_source: null });
    expect(fundEstimate(500000, mm)).toBe(400000);
    expect(fundEstimate(1000000, mm)).toBe(800000);
    expect(fundEstimate(1000001, mm)).toBeNull();
    expect(fundEstimate(Infinity, mm)).toBeNull();
    expect(fundEstimate(-1, mm)).toBeNull();
    expect(fundEstimate(500000, lineMoney({ amount: 1000000, hospital_amount: null, fund_paid: null, copay: null, patient_paid: null, other_source: null }))).toBeNull();
    expect(fundEstimate(500000, { ...mm, bhyt: 0 })).toBeNull();
  });
  it("nguồn gốc/INCOMPLETE: amount lấy từ cột BV hoặc không rõ → không ước tính; thiếu BNCCT/BNTT/BV (INCOMPLETE) → không ước tính", () => {
    const base = { amount: 1000000, hospital_amount: 1000000, fund_paid: 800000, copay: 0, patient_paid: 200000, other_source: null };
    expect(fundEstimate(500000, lineMoney({ ...base, amount_basis: "BV" }))).toBeNull();
    expect(fundEstimate(500000, lineMoney({ ...base, amount_basis: "UNKNOWN" }))).toBeNull();
    expect(fundEstimate(500000, lineMoney({ ...base, amount_basis: undefined }))).toBeNull();
    expect(fundEstimate(500000, lineMoney({ ...base, amount_basis: "BH", copay: null }))).toBeNull();
    expect(fundEstimate(500000, lineMoney({ ...base, amount_basis: "BH" }))).toBe(400000);
  });
  it("amount_basis được suy ra từ tiêu đề cột amount", async () => {
    const { parseReviewLines } = await import("./bhyt-review-engine");
    const mk = (h: string) => parseReviewLines([["MA_LK", "MA_DICH_VU", "SO_LUONG", h], ["L1", "X1", 1, 100]]).lines[0].amount_basis;
    expect([mk("THANH_TIEN_BH"), mk("THANH_TIEN_BV"), mk("THANH_TIEN")]).toEqual(["BH", "BV", "UNKNOWN"]);
  });
  it("annotateFund chỉ ghi chú vào mô tả, không đổi amount_at_risk; dòng trùng line_id hoặc không nhất quán thì bỏ qua", () => {
    const L = (id: string, o: object = {}) => ({ line_id: id, amount_basis: "BH", case_ref: "A", amount: 1000000, hospital_amount: 1000000, fund_paid: 800000, copay: 0, patient_paid: 200000, ...o }) as never;
    const d = (id: string) => ({ line_id: id, case_ref: "A", rule_code: "X", description: "d", amount_at_risk: 500000 }) as never;
    const r = annotateFund([d("1")], [L("1")]);
    expect(r.annotated).toBe(1); expect((r.drafts[0] as { amount_at_risk: number }).amount_at_risk).toBe(500000); expect((r.drafts[0] as { description: string }).description).toContain("400.000");
    expect(annotateFund([d("1")], [L("1"), L("1")]).annotated).toBe(0);
    expect(annotateFund([d("1")], [L("1", { patient_paid: 1 })]).annotated).toBe(0);
  });
  it("cột: TYLE_TT_BH không bị nhận nhầm là TYLE_TT_DV; THANH_TIEN_BV riêng khi có THANH_TIEN_BH; chỉ có BV thì amount = BV", () => {
    const f = locateColumns(["MA_LK", "TYLE_TT_BH", "TYLE_TT_DV", "THANH_TIEN_BH", "THANH_TIEN_BV", "T_BHTT", "T_BNCCT", "T_BNTT", "T_NGUONKHAC"]) as Record<string, number>;
    expect(f.bh_ratio).toBe(1); expect(f.pay_ratio).toBe(2); expect(f.amount).toBe(3); expect(f.hospital_amount).toBe(4);
    expect([f.fund_paid, f.copay, f.patient_paid, f.other_source]).toEqual([5, 6, 7, 8]);
    const g = locateColumns(["MA_LK", "TYLE_TT_BH", "THANH_TIEN_BV"]) as Record<string, number>;
    expect(g.bh_ratio).toBe(1); expect(g.pay_ratio).toBeUndefined(); expect(g.amount).toBe(2); expect(g.hospital_amount).toBeUndefined();
    expect(Object.keys(LINE_ALIASES)).toContain("fund_paid");
  });
});

describe("nạp chỉ tiêu thuốc/VTYT (QĐ 3556)", () => {
  it("DUONG_DUNG, DANG_BAO_CHE, HAM_LUONG, DON_VI_TINH, TAI_SU_DUNG, TT_THAU được nạp; ô trống → null", async () => {
    const { parseReviewLines } = await import("./bhyt-review-engine");
    const r = parseReviewLines([["MA_LK", "MA_THUOC", "SO_LUONG", "DUONG_DUNG", "DANG_BAO_CHE", "HAM_LUONG", "DON_VI_TINH", "TAI_SU_DUNG", "TT_THAU"], ["L1", "X1", 1, "2.01", "Viên nén", "10mg", "Viên", "", "QD1;2026"]]).lines[0];
    expect([r.route, r.dosage_form, r.strength, r.unit_name, r.reuse_flag, r.tender_info]).toEqual(["2.01", "Viên nén", "10mg", "Viên", null, "QD1;2026"]);
  });
});


describe("confirmed monetary basis", () => {
  it("does not label hospital or unknown amounts as confirmed BHYT amounts", () => {
    const base = { amount: 500000, fund_paid: 400000, copay: 0, patient_paid: 100000 };
    const bv = lineMoney({ ...base, amount_basis: "BV" });
    expect(bv.bhyt).toBeNull();
    expect(bv.hospital).toBe(500000);
    expect(fundEstimate(100000, bv)).toBeNull();
    expect(lineMoney({ ...base, amount_basis: "UNKNOWN" }).bhyt).toBeNull();
  });
  it("rejects unsafe finite inputs and fund share above one", () => {
    const m = lineMoney({ amount: 100, amount_basis: "BH", hospital_amount: 101, fund_paid: 101, copay: 0, patient_paid: 0 });
    expect(fundEstimate(100, m)).toBeNull();
    expect(lineMoney({ amount: Number.MAX_SAFE_INTEGER + 1, amount_basis: "BH" }).bhyt).toBeNull();
  });
});

describe("cột tổng số lượng (sum(SO_LUONG))", () => {
  it("có cả SO_LUONG và sum(SO_LUONG): số lượng lấy SO_LUONG, tổng lấy cột gộp", () => {
    const f = locateColumns(["MA_LK", "MA_DICH_VU", "SO_LUONG", "sum(SO_LUONG)"]) as Record<string, number>;
    expect(f.quantity).toBe(2);
    expect(f.quantity_total).toBe(3);
  });
  it("chỉ có sum(SO_LUONG): dùng làm số lượng như trước, không có cột tổng riêng", () => {
    const f = locateColumns(["MA_LK", "MA_DICH_VU", "sum(SO_LUONG)"]) as Record<string, number>;
    expect(f.quantity).toBe(2);
    expect(f.quantity_total).toBeUndefined();
  });
});
