import { describe, expect, it } from "vitest";
import { EvidenceRecorder } from "./bhyt-rule-evidence";
import { buildRuleCatalog } from "./bhyt-rule-catalog";
import { baseEquivCode, dm3Match, isRobotSurgery, lookupKeys, PAYMENT_CONDITION_RULE_CODES, runPaymentConditionChecks, type PaymentConditionContext } from "./bhyt-payment-condition-rules";
import type { ReviewLine } from "./bhyt-review-engine";

let n = 0;
const L = (o: Partial<ReviewLine>): ReviewLine => ({ case_ref: `LK${++n}`, line_id: `x${n}`, department: "K", icd: null, item_code: "01.0175.0196", item_name: "Thận nhân tạo", quantity: 1, unit_price: 100000, amount: 100000, order_date: "2026-03-01", group_code: "8", ...o } as ReviewLine);
const CTX: PaymentConditionContext = {
  pricedCodes: new Set(["01.0175.0196", "03.1067.0498", "03.3811.0571"]), priceCatalogLoaded: true,
  sharedCodes: new Set(["01.0175.0196", "03.1067.0498", "03.3811.0571", "02.0365.0541"]), sharedCatalogLoaded: true,
  refOf: new Map([["27669340", "02.0365.0541"], ["his-tnt", "01.0175.0196"]]),
};
const run = (lines: ReviewLine[], ctx: PaymentConditionContext = CTX) => { const R = new EvidenceRecorder(); const f = runPaymentConditionChecks(lines, ctx, R); return { f, ev: R.finalize(f as never) }; };
const codes = (f: { rule_code: string }[]) => f.map((x) => x.rule_code);

describe("điều kiện thanh toán chung của DVKT (TT 35/2016 Điều 3, Danh mục 1 mục 15, Danh mục 3)", () => {
  it("4 quy tắc có trong danh mục, đúng nhóm, có hướng dẫn và căn cứ", () => {
    const cat = new Map(buildRuleCatalog().map((r) => [r.code, r]));
    for (const c of Object.keys(PAYMENT_CONDITION_RULE_CODES)) {
      const r = cat.get(c);
      expect(r, c).toBeDefined();
      expect(r!.group).toBe("dvkt");
      expect(r!.guide.length).toBeGreaterThan(50);
      expect(r!.legal).toBe("PARTIAL");
      expect(r!.default_enabled).toBe(true);
    }
  });
  it("mã có giá và có trong danh mục dùng chung: không báo", () => {
    expect(run([L({})]).f).toEqual([]);
  });
  it("_GT chỉ tra theo số phía trước (giá và danh mục dùng chung)", () => {
    expect(baseEquivCode("03.3811.0571_GT")).toBe("03.3811.0571");
    expect(run([L({ item_code: "03.3811.0571_GT", group_code: "8" })]).f).toEqual([]);
  });
  it("mã nội bộ HIS tra qua mã tương đương: thiếu giá → cảnh báo thấp, không tiền", () => {
    expect(lookupKeys("27669340", CTX.refOf)).toContain("02.0365.0541");
    const { f, ev } = run([L({ item_code: "27669340", item_name: "Siêu âm", group_code: "2" })]);
    expect(codes(f)).toEqual(["DVKT_NO_APPROVED_PRICE"]);
    expect(f[0]).toMatchObject({ risk_level: "LOW", amount_at_risk: null });
    expect(f[0].description).toContain("02.0365.0541");
    expect(ev.DVKT_NO_APPROVED_PRICE).toMatchObject({ evaluated: 1, failed: 1 });
    expect(ev.DVKT_EQUIV_CODE_NOT_SHARED).toMatchObject({ evaluated: 1, failed: 0 });
  });
  it("mã tương đương không có trong danh mục dùng chung → cảnh báo", () => {
    const { f } = run([L({ item_code: "02.9999.0001", group_code: "1" })]);
    expect(codes(f).sort()).toEqual(["DVKT_EQUIV_CODE_NOT_SHARED", "DVKT_NO_APPROVED_PRICE"]);
    expect(f.every((x) => x.amount_at_risk === null)).toBe(true);
  });
  it("ngoài nhóm DVKT, mã chuyển gửi, mã đuôi 0000: không xét mã và giá", () => {
    expect(run([L({ item_code: "02.9999.0001", group_code: "13" }), L({ item_code: "18.0001.K.79001", group_code: "2" }), L({ item_code: "13.0023.0000", group_code: "8" })]).f).toEqual([]);
  });
  it("mã nội bộ chưa ánh xạ → thiếu tham chiếu, không kết luận", () => {
    const { f, ev } = run([L({ item_code: "KH-xyz", group_code: "8" })]);
    expect(f).toEqual([]);
    expect(ev.DVKT_NO_APPROVED_PRICE.reference_missing).toBe(1);
    expect(ev.DVKT_EQUIV_CODE_NOT_SHARED.reference_missing).toBe(1);
  });
  it("chưa nạp bảng giá / danh mục dùng chung → thiếu tham chiếu, không báo", () => {
    const { f, ev } = run([L({ item_code: "02.9999.0001" })], {});
    expect(f).toEqual([]);
    expect(ev.DVKT_NO_APPROVED_PRICE.reference_missing).toBe(1);
    expect(ev.DVKT_EQUIV_CODE_NOT_SHARED.reference_missing).toBe(1);
  });
  it("Danh mục 3: nhận đúng 16 dịch vụ theo tên, không nhầm PCR thường", () => {
    for (const name of ["HIV genotype giải trình tự gene", "HBV genotype giải trình tự gen", "Điều trị bằng bùn", "Điều trị bằng nước khoáng", "Luyện tập dưỡng sinh", "ANA 17 profile test", "Helicobacter pylori giải trình tự gene", "Chlamydia giải trình tự gene", "Neisseria gonorrhoeae kháng thuốc giải trình tự gene", "Vibrio cholerae giải trình tự gene", "Vi khuẩn kháng thuốc giải trình tự gene", "Rubella virus giải trình tự gene", "Influenza virus A, B giải trình tự gene", "HPV genotype giải trình tự gene", "Enterovirus genotype giải trình tự gene", "EV71 genotype giải trình tự gene"]) expect(dm3Match(name), name).not.toBeNull();
    for (const name of ["HPV genotype Real-time PCR", "HBV đo tải lượng Real-time PCR", "Định lượng ANA", "Xoa bóp bấm huyệt", "Giải trình tự gen BRCA1"]) expect(dm3Match(name), name).toBeNull();
    const { f } = run([L({ item_code: "22.0001.0001", item_name: "HPV genotype giải trình tự gene", group_code: "1" })], { ...CTX, pricedCodes: new Set(["22.0001.0001"]), sharedCodes: new Set(["22.0001.0001"]) });
    expect(codes(f)).toEqual(["DVKT_DM3_NOT_YET_COVERED"]);
    expect(f[0]).toMatchObject({ risk_level: "MEDIUM", amount_at_risk: null, issue_type: "KY_THUAT_NGOAI_DANH_MUC" });
  });
  it("Robot: trên 40% → trung bình; 31–40% → thấp; ≤30% đạt; thiếu tỷ lệ → thiếu dữ liệu", () => {
    expect(isRobotSurgery("Phẫu thuật nội soi có Robot cắt thùy phổi")).toBe(true);
    expect(isRobotSurgery("Phẫu thuật nội soi cắt thùy phổi")).toBe(false);
    const name = "Phẫu thuật nội soi có Robot cắt u nang ống mật chủ";
    const c = { ...CTX, pricedCodes: new Set(["10.9999.0001"]), sharedCodes: new Set(["10.9999.0001"]) };
    const base = { item_code: "10.9999.0001", item_name: name, group_code: "8" };
    const { f, ev } = run([L({ ...base, pay_ratio: 100 }), L({ ...base, pay_ratio: 40 }), L({ ...base, pay_ratio: 30 }), L({ ...base, pay_ratio: null })], c);
    expect(f.map((x) => [x.rule_code, x.risk_level, x.amount_at_risk])).toEqual([["DVKT_ROBOT_PAY_RATIO_OVER", "MEDIUM", null], ["DVKT_ROBOT_PAY_RATIO_OVER", "LOW", null]]);
    expect(ev.DVKT_ROBOT_PAY_RATIO_OVER).toMatchObject({ evaluated: 3, insufficient: 1, failed: 2 });
  });
});

describe("ô Tra cứu nhanh: bảng 5 điều kiện của một DVKT", () => {
  const base = { code: "1.175", name: "Thận nhân tạo thường quy", group_name: null, price_bhyt: null, approved: ["Khoa Thận"], proposed: [] };
  it("đủ mã, giá, khoa duyệt; nhắc mã máy và thiếu hồ sơ hành nghề", async () => {
    const { paymentConditionRows } = await import("./bhyt-payment-condition-view");
    const rows = paymentConditionRows({ ...base, conditions: { dm3: null, robot: false, equivs: [{ code: "01.0175.0196", name: null, price_bhyt: 543000, needs_device: true }], icd_allow: 2, icd_deny: 0, credentials: 0 } });
    expect(rows).toHaveLength(5);
    expect(rows.map((r) => r.tone)).toEqual(["neutral", "success", "success", "warning", "neutral"]);
    expect(rows[2].detail).toContain("01.0175.0196");
    expect(rows[3].detail).toContain("MA_MAY");
    expect(rows[3].detail).toContain("hồ sơ hành nghề");
  });
  it("Danh mục 3, chưa khoa nào duyệt, mã không có giá", async () => {
    const { paymentConditionRows } = await import("./bhyt-payment-condition-view");
    const rows = paymentConditionRows({ ...base, name: "Luyện tập dưỡng sinh", approved: [], conditions: { dm3: "luyện tập dưỡng sinh", robot: false, equivs: [{ code: "08.0001.0001", name: null, price_bhyt: null, needs_device: false }], icd_allow: 0, icd_deny: 0, credentials: 5 } });
    expect(rows.map((r) => r.tone)).toEqual(["danger", "danger", "danger", "neutral", "neutral"]);
    expect(rows[0].detail).toContain("Danh mục 3");
  });
});
