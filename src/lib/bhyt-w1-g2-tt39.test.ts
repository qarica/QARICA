import { describe, expect, it } from "vitest";
import { runInpatientChecks } from "./bhyt-inpatient-rules";
import { runExamFeeChecks } from "./bhyt-exam-fee-rules";
import { runAdminChecks } from "./bhyt-admin-rules";
import { EvidenceRecorder } from "./bhyt-rule-evidence";

// Dữ liệu hoàn toàn tổng hợp. Căn cứ: TT 39/2024/TT-BYT Điều 2 (hiệu lực 01/01/2025, khoản 4 chuyển tiếp), Điều 4b, Điều 4c (đọc bản gốc 17/12/2026).
const L = (o: object = {}) => ({ case_ref: "LK1", patient_code: "BN1", department: "Khoa Nội", icd: null, item_code: "X", item_name: "Dịch vụ", quantity: 1, unit_price: 200000, amount: 200000, order_date: "2026-12-10", ordering_staff: null, performing_staff: null, ...o });
const bed = (o: object = {}) => L({ item_code: "37.8B00.0001", item_name: "Ngày giường bệnh nội khoa", group_code: "15", ...o });
const inp = (l: object[], rec?: EvidenceRecorder) => runInpatientChecks(l as never, {}, rec);
const codes = (l: object[]) => inp(l).map((f) => f.rule_code);

describe("TT 39/2024 Điều 4c khoản 1 — số ngày giường", () => {
  it("≤ 4 giờ: biên 240 phút báo, 241 phút không báo (>4 giờ đến <24 giờ = 1 ngày)", () => {
    expect(codes([bed({ admit_at: "2026-12-10T08:00", discharge_at: "2026-12-10T12:00" })])).toEqual(["BED_SHORT_STAY"]);
    expect(codes([bed({ admit_at: "2026-12-10T08:00", discharge_at: "2026-12-10T12:01" })])).toEqual([]);
  });
  it("< 24 giờ: biên 1439 phút với 2 ngày giường báo; 1440 phút (24 giờ) không thuộc khoản c", () => {
    expect(codes([bed({ admit_at: "2026-12-10T08:00", discharge_at: "2026-12-11T07:59", quantity: 2 })])).toContain("BED_SHORT_STAY");
    expect(codes([bed({ admit_at: "2026-12-10T08:00", discharge_at: "2026-12-11T08:00", quantity: 2 })])).not.toContain("BED_SHORT_STAY");
  });
  it("≤ 4 giờ nhưng mọi dòng giường số lượng 0 (không phát sinh tiền giường): không báo", () => {
    expect(codes([bed({ admit_at: "2026-12-10T08:00", discharge_at: "2026-12-10T10:00", quantity: 0 })])).toEqual([]);
  });
  it("thiếu giờ vào/ra: không kết luận (noData), không báo", () => {
    const rec = new EvidenceRecorder();
    expect(inp([bed({ admit_at: "2026-12-10", discharge_at: "2026-12-10" })], rec)).toEqual([]);
    expect(rec.finalize([]).BED_SHORT_STAY.insufficient).toBe(1);
  });
  it("chuyển cơ sở khác (MA_LOAI_RV 2 hoặc 5) được cộng 1 ngày; ra viện thường không", () => {
    const stay = { admit_at: "2026-12-10T08:00", discharge_at: "2026-12-11T10:00", treat_result: "2", quantity: 2 };
    expect(codes([bed({ ...stay, discharge_type: "2" })])).not.toContain("BED_STATISTICAL_EXCESS");
    expect(codes([bed({ ...stay, discharge_type: "5" })])).not.toContain("BED_STATISTICAL_EXCESS");
    expect(codes([bed({ ...stay, discharge_type: "1" })])).toContain("BED_STATISTICAL_EXCESS");
  });
});

describe("TT 39/2024 Điều 2 khoản 4 — vào viện trước 01/01/2025 không áp Điều 4c", () => {
  it("ca vào viện 31/12/2024, ra 2025: không báo ≤ 4 giờ/băng ca; ghi thiếu tham chiếu", () => {
    const rec = new EvidenceRecorder();
    const f = inp([bed({ admit_at: "2024-12-31T08:00", discharge_at: "2024-12-31T10:00", order_date: "2024-12-31" }), bed({ admit_at: "2024-12-31T08:00", discharge_at: "2024-12-31T10:00", order_date: "2024-12-31", bed_code: "K001", pay_ratio: 100 })], rec);
    expect(f).toEqual([]);
    const ev = rec.finalize([]);
    expect(ev.BED_SHORT_STAY.reference_missing).toBeGreaterThan(0);
    expect(ev.BED_SHORT_STAY.evaluated).toBe(0);
  });
  it("cùng dữ liệu nhưng vào viện 01/01/2025: vẫn báo", () => {
    expect(codes([bed({ admit_at: "2025-01-01T08:00", discharge_at: "2025-01-01T10:00", order_date: "2025-01-01" })])).toEqual(["BED_SHORT_STAY"]);
  });
  it("quy tắc không dựa TT 39 (ra viện sớm) vẫn chạy với ca trước 2025", () => {
    const lines = [bed({ order_date: "2024-12-11", admit_at: "2024-12-10T08:00", discharge_at: "2024-12-11T07:30" }), L({ item_code: "T1", group_code: "4", order_date: "2024-12-10" })];
    expect(codes(lines)).toContain("BED_EARLY_DISCHARGE");
  });
});

describe("TT 39/2024 Điều 4b — tiền khám", () => {
  const ex = (o: object = {}) => L({ item_code: "K1", item_name: "Khám bệnh", ordering_staff: "BS1", pay_ratio: 100, amount_basis: "BH", visit_id: "V1", ...o });
  const run = (l: object[], rec?: EvidenceRecorder) => runExamFeeChecks(l as never, rec);
  it("EXAM_OVER_CAPACITY: lượt 65 không báo, lượt 66 báo (nội trú engine)", () => {
    const mk = (n: number) => Array.from({ length: n }, (_, i) => L({ case_ref: `C${i}`, item_code: "K1", item_name: "Khám bệnh", ordering_staff: "BS1", order_at: `2026-12-10T${String(7 + Math.floor(i / 60)).padStart(2, "0")}:${String(i % 60).padStart(2, "0")}` }));
    expect(inp(mk(65)).filter((f) => f.rule_code === "EXAM_OVER_CAPACITY")).toHaveLength(0);
    expect(inp(mk(66)).filter((f) => f.rule_code === "EXAM_OVER_CAPACITY")).toHaveLength(1);
  });
  it("EXAM_OVER_CAPACITY: ngày khám trước 01/01/2025 không kết luận", () => {
    const rec = new EvidenceRecorder();
    const l = Array.from({ length: 70 }, (_, i) => L({ case_ref: `C${i}`, item_name: "Khám bệnh", ordering_staff: "BS1", order_date: "2024-12-20", order_at: `2024-12-20T${String(7 + Math.floor(i / 60)).padStart(2, "0")}:${String(i % 60).padStart(2, "0")}` }));
    expect(inp(l, rec).filter((f) => f.rule_code === "EXAM_OVER_CAPACITY")).toHaveLength(0);
    expect(rec.finalize([]).EXAM_OVER_CAPACITY.reference_missing).toBe(70);
  });
  it("ADMIN_EXAM_OVER_65_PER_DESK: 66 lượt (số lượng) báo; 2024 không báo", () => {
    const one = (d: string) => [L({ item_name: "Khám bệnh", performing_staff: "BS1", order_date: d, quantity: 66 })];
    expect(runAdminChecks(one("2026-12-10") as never).map((f) => f.rule_code)).toEqual(["ADMIN_EXAM_OVER_65_PER_DESK"]);
    expect(runAdminChecks(one("2024-12-10") as never)).toEqual([]);
    expect(runAdminChecks([L({ item_name: "Khám bệnh", performing_staff: "BS1", quantity: 65 })] as never)).toEqual([]);
  });
  it("EXAM_SECOND_SPECIALTY_FULL_PRICE: khám thứ 2 cùng ngày 100% báo, 30% không; 2024 không báo", () => {
    const pair = (d: string, r2: number) => [ex({ order_date: d, order_at: `${d}T08:00` }), ex({ item_code: "K2", item_name: "Khám Ngoại", order_date: d, order_at: `${d}T09:00`, pay_ratio: r2, amount: 100000 })];
    expect(run(pair("2026-12-10", 100)).map((f) => f.rule_code)).toEqual(["EXAM_SECOND_SPECIALTY_FULL_PRICE"]);
    expect(run(pair("2026-12-10", 30))).toEqual([]);
    expect(run(pair("2024-12-10", 100))).toEqual([]);
  });
  it("không cộng trùng: lần 3 thanh toán 100% chỉ có 1 phát hiện (SECOND), lần 5 chỉ tính phần chênh thêm", () => {
    const d = "2026-12-10";
    const mkx = (i: number, r: number) => ex({ item_code: `K${i}`, item_name: `Khám CK${i}`, order_at: `${d}T0${i}:00`, pay_ratio: r, amount: r * 1000 });
    const f3 = run([mkx(1, 100), mkx(2, 30), mkx(3, 100)]);
    expect(f3.filter((x) => x.item_code === "K3")).toHaveLength(1);
    expect(f3.filter((x) => x.item_code === "K3")[0].rule_code).toBe("EXAM_SECOND_SPECIALTY_FULL_PRICE");
    const f5 = run([mkx(1, 100), mkx(2, 30), mkx(3, 30), mkx(4, 30), mkx(5, 100)]).filter((x) => x.item_code === "K5");
    const sec = f5.find((x) => x.rule_code === "EXAM_SECOND_SPECIALTY_FULL_PRICE")!, sc = f5.find((x) => x.rule_code === "EXAM_VISIT_RATIO_SCALE")!;
    expect(sec.amount_at_risk).toBe(70000);
    expect(sc.amount_at_risk).toBe(20000); // (100% − 10%) − (100% − 30%) của 100.000
    expect(sec.amount_at_risk! + sc.amount_at_risk!).toBe(90000);
  });
  it("EXAM_VISIT_RATIO_SCALE: lần 5 thanh toán 30% báo (cho 10%); lần 6 thanh toán 10% báo (cho 0); đúng thang không báo; thiếu tỷ lệ → không kết luận; 2024 không báo", () => {
    const d = "2026-12-10";
    const mk6 = (ratios: (number | null)[], day = d) => ratios.map((r, i) => ex({ item_code: `K${i + 1}`, item_name: `Khám CK${i + 1}`, order_date: day, order_at: `${day}T0${i + 1}:00`, pay_ratio: r, amount: 1000, visit_id: null }));
    expect(run(mk6([100, 30, 30, 30, 10, 0]))).toEqual([]);
    expect(run(mk6([100, 30, 30, 30, 30])).map((f) => f.item_code)).toEqual(["K5"]);
    expect(run(mk6([100, 30, 30, 30, 10, 10])).map((f) => f.item_code)).toEqual(["K6"]);
    const rec = new EvidenceRecorder();
    expect(run(mk6([100, 30, null, 30, 10, 0]), rec)).toEqual([]);
    expect(rec.finalize([]).EXAM_VISIT_RATIO_SCALE.insufficient).toBeGreaterThan(0);
    expect(run(mk6([100, 30, 30, 30, 30], "2024-12-10"))).toEqual([]);
  });
  it("EXAM_PICKUP_ONLY: loại KCB 07 có công khám báo; 02 không; thiếu loại KCB → không kết luận", () => {
    const e = (o: object) => [L({ item_name: "Khám bệnh", ...o })];
    expect(inp(e({ visit_type: "07" })).map((f) => f.rule_code)).toContain("EXAM_PICKUP_ONLY");
    expect(inp(e({ visit_type: "02" })).map((f) => f.rule_code)).not.toContain("EXAM_PICKUP_ONLY");
    const rec = new EvidenceRecorder();
    inp(e({}), rec);
    expect(rec.finalize([]).EXAM_PICKUP_ONLY.insufficient).toBe(1);
  });
});
