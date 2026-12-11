import { describe, expect, it } from "vitest";
import { runBedDailyTurnoverChecks, runSharedBedChecks } from "./bhyt-shared-bed";

const B = (o: object) => ({ case_ref: "A", patient_code: "A", department: "Khoa Nội", item_code: "37.8B00.0001", item_name: "Ngày giường", bed_code: "H.1.001", quantity: 1, unit_price: 300000, benefit_rate: 80, pay_ratio: 100, order_at: "2026-12-10T00:00", result_at: "2026-12-10T23:59", ...o });
const run = (l: object[]) => runSharedBedChecks(l as never, () => true);

describe("CV 644 nằm ghép (PA1)", () => {
  it("ví dụ trong tài liệu: A, B ghép 2 → từ chối 120.000đ mỗi người; C trùng 3 giờ không tính", () => {
    const f = run([B({}), B({ case_ref: "B", patient_code: "B", order_at: "2026-12-10T08:00", result_at: "2026-12-10T20:00" }), B({ case_ref: "C", patient_code: "C", order_at: "2026-12-10T21:00", result_at: "2026-12-10T23:59" })]);
    expect(f.map((x) => `${x.case_ref}:${x.amount_at_risk}`).sort()).toEqual(["A:120000", "B:120000"]);
  });
  it("trùng ≤ 4 giờ, khác mã giường hoặc khác khoa thì không tính; đã đề nghị đúng 50% thì bỏ qua", () => {
    expect(run([B({}), B({ case_ref: "B", patient_code: "B", order_at: "2026-12-10T20:00", result_at: "2026-12-10T23:59" })])).toEqual([]);
    expect(run([B({}), B({ case_ref: "B", patient_code: "B", bed_code: "H.1.002" })])).toEqual([]);
    expect(run([B({}), B({ case_ref: "B", patient_code: "B", department: "Khoa Ngoại" })])).toEqual([]);
    expect(run([B({ pay_ratio: 50 }), B({ case_ref: "B", patient_code: "B", pay_ratio: 50 })])).toEqual([]);
  });
  it("ghép 3 tính 33%; một người bị tách 2 dòng không đếm thành 2 người; SL_TINH không vượt số lượng đề nghị", () => {
    const three = run([B({}), B({ case_ref: "B", patient_code: "B" }), B({ case_ref: "C", patient_code: "C" })]);
    expect(three.find((x) => x.case_ref === "A")?.amount_at_risk).toBe(Math.round(300000 * 0.8 * 0.67));
    const split = run([B({}), B({ case_ref: "B", patient_code: "B", order_at: "2026-12-10T00:00", result_at: "2026-12-10T12:00" }), B({ case_ref: "B", patient_code: "B", order_at: "2026-12-10T12:00", result_at: "2026-12-10T23:59" })]);
    expect(split.find((x) => x.case_ref === "A")?.description).toContain("ghép 2");
    const multi = run([B({ order_at: "2026-12-10T10:00", result_at: "2026-12-12T10:00", quantity: 1 }), B({ case_ref: "B", patient_code: "B", order_at: "2026-12-10T10:00", result_at: "2026-12-12T10:00", quantity: 2 })]);
    expect(multi.find((x) => x.case_ref === "A")?.amount_at_risk).toBe(120000);
    expect(multi.find((x) => x.case_ref === "B")?.amount_at_risk).toBe(240000);
  });
  it("thiếu giờ y lệnh/kết quả hoặc băng ca K thì bỏ qua", () => {
    expect(run([B({ order_at: "2026-12-10", result_at: null }), B({ case_ref: "B", patient_code: "B" })])).toEqual([]);
    expect(run([B({ bed_code: "K001" }), B({ case_ref: "B", patient_code: "B", bed_code: "K001" })])).toEqual([]);
  });
});

describe("một mã giường > 6 lượt/ngày", () => {
  const mk = (n: number) => Array.from({ length: n }, (_, i) => B({ case_ref: `C${i}`, patient_code: `P${i}`, order_at: "2026-12-10T00:00", result_at: "2026-12-10T01:00" }));
  it("báo khi từ 7 người, không báo khi 6", () => {
    expect(runBedDailyTurnoverChecks(mk(7) as never, () => true).map((x) => x.rule_code)).toEqual(["BED_DAILY_TURNOVER_OVER_6"]);
    expect(runBedDailyTurnoverChecks(mk(6) as never, () => true)).toEqual([]);
  });
});
