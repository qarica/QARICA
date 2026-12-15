import { describe, expect, it } from "vitest";
import { runSharedBedChecks, runBedDailyTurnoverChecks, toWallMs, type BedCoverage } from "./bhyt-shared-bed";
import { isBed, runInpatientChecks } from "./bhyt-inpatient-rules";

// Dữ liệu hoàn toàn tổng hợp (synthetic).
const B = (o: object = {}) => ({ case_ref: "A", patient_code: "P1", department: "Khoa Nội", item_code: "BED1", item_name: "Ngày giường", group_code: "15", bed_code: "H.1.001", quantity: 1, unit_price: 300000, amount: 300000, benefit_rate: 80, pay_ratio: 100, order_at: "2026-12-10T00:00", result_at: "2026-12-10T23:59", order_date: "2026-12-10", icd: null, ...o });
const shared = (l: object[], cov?: BedCoverage) => runSharedBedChecks(l as never, isBed as never, cov);
const cov = (): BedCoverage => ({ considered: 0, missingPatient: 0, missingTime: 0, badQuantity: 0, assessed: 0 });
const inp = (l: object[], ctx = {}) => runInpatientChecks(l as never, ctx as never);

describe("giường ghép — định danh người bệnh", () => {
  it("thiếu MA_BN: không dùng MA_LK thay thế để khẳng định là người khác", () => {
    const c = cov();
    const f = shared([B({ patient_code: null }), B({ case_ref: "B", patient_code: null })], c);
    expect(f).toEqual([]);
    expect(c.missingPatient).toBe(2);
  });
  it("hai MA_LK cùng MA_BN: là cùng một người, không tính ghép", () => {
    expect(shared([B({}), B({ case_ref: "B" })])).toEqual([]);
  });
  it("khác MA_BN, trùng cả ngày: ghép 2 → báo", () => {
    expect(shared([B({}), B({ case_ref: "B", patient_code: "P2" })]).map((x) => x.rule_code)).toEqual(["BED_SHARED_UNDERPAID_RATIO", "BED_SHARED_UNDERPAID_RATIO"]);
  });
});

describe("giường ghép — thiếu dữ liệu không mặc định", () => {
  const two = (o: object) => shared([B(o), B({ case_ref: "B", patient_code: "P2", ...o })]);
  it("thiếu mức hưởng → vẫn cảnh báo nhưng số tiền null", () => {
    const f = two({ benefit_rate: null });
    expect(f.length).toBe(2);
    expect(f.every((x) => x.amount_at_risk === null)).toBe(true);
    expect(f[0].description).toMatch(/mức hưởng/);
  });
  it("thiếu tỷ lệ thanh toán → số tiền null", () => {
    expect(two({ pay_ratio: null }).every((x) => x.amount_at_risk === null)).toBe(true);
  });
  it("thiếu đơn giá hoặc số lượng → số tiền null", () => {
    expect(two({ unit_price: null }).every((x) => x.amount_at_risk === null)).toBe(true);
    expect(two({ quantity: null }).every((x) => x.amount_at_risk === null)).toBe(true);
  });
  it("đủ dữ liệu → có số tiền (ghép 2: chênh 50%)", () => {
    const f = two({});
    expect(f[0].amount_at_risk).toBe(Math.round(300000 * 0.8 * 0.5));
  });
  it("thiếu giờ → không kết luận, ghi nhận vào coverage", () => {
    const c = cov();
    expect(shared([B({ order_at: "2026-12-10", result_at: null, order_date: "2026-12-10", result_date: null }), B({ case_ref: "B", patient_code: "P2" })], c)).toEqual([]);
    expect(c.missingTime).toBe(1);
  });
  it("số lượng 0 hoặc âm: bị loại, không tạo cảnh báo", () => {
    const c = cov();
    expect(shared([B({ quantity: 0 }), B({ case_ref: "B", patient_code: "P2", quantity: -1 })], c)).toEqual([]);
    expect(c.badQuantity).toBe(2);
  });
  it("khác đơn giá: mỗi dòng tính theo đơn giá của chính nó", () => {
    const f = shared([B({ unit_price: 100000 }), B({ case_ref: "B", patient_code: "P2", unit_price: 500000 })]);
    const a = f.find((x) => x.case_ref === "A")!, b = f.find((x) => x.case_ref === "B")!;
    expect(a.amount_at_risk).toBe(Math.round(100000 * 0.8 * 0.5));
    expect(b.amount_at_risk).toBe(Math.round(500000 * 0.8 * 0.5));
  });
});

describe("giường ghép — thời gian", () => {
  it("đúng 4 giờ không phải ghép; hơn 4 giờ là ghép", () => {
    const base = B({ order_at: "2026-12-10T08:00", result_at: "2026-12-10T12:00" });
    expect(shared([base, B({ case_ref: "B", patient_code: "P2", order_at: "2026-12-10T08:00", result_at: "2026-12-10T12:00" })])).toEqual([]);
    expect(shared([B({ order_at: "2026-12-10T08:00", result_at: "2026-12-10T12:01" }), B({ case_ref: "B", patient_code: "P2", order_at: "2026-12-10T08:00", result_at: "2026-12-10T12:01" })]).length).toBe(2);
  });
  it("ghép tuần tự (không đồng thời) không bị coi là ghép 3", () => {
    const f = shared([B({}), B({ case_ref: "B", patient_code: "P2", order_at: "2026-12-10T00:00", result_at: "2026-12-10T10:00" }), B({ case_ref: "C", patient_code: "P3", order_at: "2026-12-10T11:00", result_at: "2026-12-10T23:59" })]);
    expect(f.every((x) => !/ghép 3/.test(x.description))).toBe(true);
  });
  it("qua đêm: hai người nằm chung qua hai ngày được xét theo từng ngày", () => {
    const f = shared([B({ order_at: "2026-12-10T20:00", result_at: "2026-12-11T10:00" }), B({ case_ref: "B", patient_code: "P2", order_at: "2026-12-10T20:00", result_at: "2026-12-11T10:00" })]);
    // mỗi ngày chỉ trùng 4 giờ (20–24 và 0–10 → ngày 11 trùng 10 giờ) → chỉ ngày 11 là ghép
    expect(f.length).toBe(2);
    expect(f[0].description).toMatch(/2026-12-11/);
    expect(f[0].description).not.toMatch(/2026-12-10:/);
  });
  it("hậu tố múi giờ không làm lệch ngày (dùng giờ địa phương trên hồ sơ)", () => {
    expect(toWallMs("2026-12-10T23:30:00+07:00")).toBe(toWallMs("2026-12-10T23:30"));
    expect(toWallMs("2026-12-10")).toBeNull();
  });
});

describe("lượt giường/ngày", () => {
  const mk = (n: number, o: object = {}) => Array.from({ length: n }, (_, i) => B({ case_ref: `C${i}`, patient_code: `P${i}`, order_at: "2026-12-10T00:00", result_at: "2026-12-10T01:00", ...o }));
  it("7 người → báo; 6 người → không", () => {
    expect(runBedDailyTurnoverChecks(mk(7) as never, isBed as never).length).toBe(1);
    expect(runBedDailyTurnoverChecks(mk(6) as never, isBed as never)).toEqual([]);
  });
  it("thiếu MA_BN: không đếm người", () => {
    const c = cov();
    expect(runBedDailyTurnoverChecks(mk(8, { patient_code: null }) as never, isBed as never, c)).toEqual([]);
    expect(c.missingPatient).toBe(8);
  });
  it("nằm dài > 31 ngày vẫn đếm đủ các ngày (không cắt âm thầm)", () => {
    const long = (i: number) => B({ case_ref: `C${i}`, patient_code: `P${i}`, order_at: "2026-10-01T00:00", result_at: "2026-12-10T10:00", order_date: "2026-10-01" });
    const f = runBedDailyTurnoverChecks(Array.from({ length: 7 }, (_, i) => long(i)) as never, isBed as never);
    expect(f.some((x) => x.order_date === "2026-12-10")).toBe(true);
  });
});

describe("tiền giường nội trú", () => {
  const stay = { admit_at: "2026-12-10T08:00", discharge_at: "2026-12-11T10:00" };
  it("khác đơn giá: cảnh báo số lượng, không suy ra tiền từ đơn giá thấp nhất", () => {
    const f = inp([B({ ...stay, quantity: 2, unit_price: 900000, item_code: "B1" }), B({ ...stay, quantity: 2, unit_price: 100000, item_code: "B2" })]);
    const x = f.find((y) => y.rule_code === "BED_STATISTICAL_EXCESS")!;
    expect(x.amount_at_risk).toBeNull();
    expect(x.description).toContain("4 (không nhân tỷ lệ)");
    expect(x.description).toMatch(/đơn giá khác nhau/);
  });
  it("thiếu tỷ lệ thanh toán → vẫn cảnh báo nhưng không tính tiền", () => {
    const x = inp([B({ ...stay, quantity: 4, pay_ratio: null })]).find((y) => y.rule_code === "BED_STATISTICAL_EXCESS")!;
    expect(x).toBeTruthy();
    expect(x.amount_at_risk).toBeNull();
    expect(x.description).toMatch(/Thiếu số lượng hoặc tỷ lệ/);
  });
  it("chưa biết kết quả điều trị: chỉ báo khi vượt cả +1, nói rõ trong mô tả", () => {
    expect(inp([B({ ...stay, quantity: 2 })]).map((f) => f.rule_code)).not.toContain("BED_STATISTICAL_EXCESS");
    const x = inp([B({ ...stay, quantity: 3 })]).find((y) => y.rule_code === "BED_STATISTICAL_EXCESS")!;
    expect(x.description).toMatch(/chỉ báo khi vượt cả mức \+1/);
  });
  it("vượt số giường: dòng thiếu tỷ lệ vẫn đếm; dòng đã ghép (<100%) và băng ca không đếm; trùng mã khoa gộp một", () => {
    const ctx = { bedsByDept: new Map([["noi", 2]]) };
    const l = (c: string, o: object = {}) => B({ case_ref: c, patient_code: c, ...o });
    expect(inp([l("A"), l("B"), l("C")], ctx).map((f) => f.rule_code)).toContain("BED_OVER_CAPACITY");
    expect(inp([l("A"), l("B"), l("C", { pay_ratio: 50 })], ctx).map((f) => f.rule_code)).not.toContain("BED_OVER_CAPACITY");
    expect(inp([l("A"), l("B"), l("C", { bed_code: "K001" })], ctx).map((f) => f.rule_code)).not.toContain("BED_OVER_CAPACITY");
    // cùng một ca có hai dòng giường trong một ngày không được đếm thành hai người
    expect(inp([l("A"), l("A", { item_code: "B2" }), l("B")], ctx).map((f) => f.rule_code)).not.toContain("BED_OVER_CAPACITY");
  });
});
