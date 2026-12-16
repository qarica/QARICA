import { describe, expect, it } from "vitest";
import { runBedDailyTurnoverChecks, runSharedBedChecks } from "./bhyt-shared-bed";
import { isBed, runInpatientChecks } from "./bhyt-inpatient-rules";

/**
 * Bộ dữ liệu tổng hợp (KHÔNG phải dữ liệu thật, chưa DATA_VERIFIED) để đo CẢNH BÁO SAI của nhóm tiền giường:
 * mọi tình huống HỢP LỆ dưới đây phải cho 0 phát hiện BED_*; các cặp VI PHẠM tương ứng phải bị bắt;
 * và mỗi dòng không bị tính tiền nguy cơ vượt thành tiền của dòng (chống cộng trùng).
 */
const B = (o: object) => ({ case_ref: "A", patient_code: "A", department: "Khoa Nội", item_code: "37.8B00.0001", item_name: "Ngày giường bệnh", group_code: "15", bed_code: "H.1.001", quantity: 1, unit_price: 300000, amount: 300000, benefit_rate: 80, pay_ratio: 100, order_at: "2026-12-10T00:00", result_at: "2026-12-10T23:59", order_date: "2026-12-10", ...o });
const all = (l: object[]) => {
  const ls = l as never[];
  const shared = runSharedBedChecks(ls, isBed);
  const daily = runBedDailyTurnoverChecks(ls, isBed);
  const inp = runInpatientChecks(ls).filter((f) => f.rule_code.startsWith("BED_"));
  return [...shared, ...daily, ...inp];
};
const codes = (l: object[]) => all(l).map((f) => f.rule_code);

describe("nhóm tiền giường — trường hợp HỢP LỆ phải 0 cảnh báo", () => {
  const valid: [string, object[]][] = [
    ["một người một giường một ngày", [B({})]],
    ["hai người cùng giường nối tiếp, không chồng", [B({ result_at: "2026-12-10T12:00" }), B({ case_ref: "B", patient_code: "B", order_at: "2026-12-10T12:00", result_at: "2026-12-10T23:59" })]],
    ["chồng đúng 240 phút (ngưỡng không bắt)", [B({}), B({ case_ref: "B", patient_code: "B", order_at: "2026-12-10T19:59", result_at: "2026-12-10T23:59" })]],
    ["chồng dưới 240 phút", [B({}), B({ case_ref: "B", patient_code: "B", order_at: "2026-12-10T21:00", result_at: "2026-12-10T23:59" })]],
    ["hai người cùng khung giờ nhưng KHÁC giường vật lý", [B({}), B({ case_ref: "B", patient_code: "B", bed_code: "H.1.002" })]],
    ["hai người cùng mã giường nhưng KHÁC khoa", [B({}), B({ case_ref: "B", patient_code: "B", department: "Khoa Ngoại" })]],
    ["giường ghép 2 đã thanh toán đúng 50%", [B({ pay_ratio: 50 }), B({ case_ref: "B", patient_code: "B", pay_ratio: 50 })]],
    ["giường ghép 3 đã thanh toán đúng 33%", [B({ pay_ratio: 33 }), B({ case_ref: "B", patient_code: "B", pay_ratio: 33 }), B({ case_ref: "C", patient_code: "C", pay_ratio: 33 })]],
    ["một người bị tách thành 2 dòng liên tục, không ai khác", [B({ result_at: "2026-12-10T12:00" }), B({ order_at: "2026-12-10T12:00", result_at: "2026-12-10T23:59" })]],
    ["băng ca K thanh toán đúng 50% — không tính ghép", [B({ bed_code: "K001", pay_ratio: 50, amount: 150000 }), B({ case_ref: "B", patient_code: "B", bed_code: "K001", pay_ratio: 50, amount: 150000 })]],
    ["lưu nhiều ngày qua đêm, một người", [B({ order_at: "2026-12-10T08:00", result_at: "2026-12-14T08:00", quantity: 4, amount: 1200000 })]],
    ["người sau nhận giường đúng lúc người trước ra (qua ngày)", [B({ order_at: "2026-12-10T08:00", result_at: "2026-12-11T08:00" }), B({ case_ref: "B", patient_code: "B", order_at: "2026-12-11T08:00", result_at: "2026-12-12T08:00" })]],
    ["chuyển khoa: mỗi khoa 0,5 ngày cùng ngày", [B({ quantity: 0.5, amount: 150000 }), B({ department: "Khoa B", bed_code: "H.2.001", quantity: 0.5, amount: 150000 })]],
    ["chuyển khoa: mỗi khoa tính 50% cùng ngày", [B({ pay_ratio: 50, amount: 150000 }), B({ department: "Khoa B", bed_code: "H.2.001", pay_ratio: 50, amount: 150000 })]],
    ["chuyển khoa nối tiếp khác ngày", [B({ order_at: "2026-12-10T00:00", result_at: "2026-12-11T00:00" }), B({ department: "Khoa B", bed_code: "H.2.001", order_date: "2026-12-11", order_at: "2026-12-11T00:00", result_at: "2026-12-12T00:00" })]],
  ];
  for (const [name, lines] of valid) {
    it(`HỢP LỆ — ${name}`, () => expect(codes(lines)).toEqual([]));
  }
  it("đo tỷ lệ cảnh báo sai trên bộ hợp lệ = 0", () => {
    const fp = valid.filter(([, l]) => codes(l).length > 0).length;
    expect(`${fp}/${valid.length}`).toBe(`0/${valid.length}`);
  });
});

describe("nhóm tiền giường — VI PHẠM tương ứng phải bị bắt", () => {
  it("chồng 241 phút, giường ghép 2 thu đủ 100% → BED_SHARED_UNDERPAID_RATIO cho cả hai người", () => {
    const f = all([B({}), B({ case_ref: "B", patient_code: "B", order_at: "2026-12-10T19:58", result_at: "2026-12-10T23:59" })]);
    expect(f.map((x) => x.case_ref).sort()).toEqual(["A", "B"]);
    expect(new Set(f.map((x) => x.rule_code))).toEqual(new Set(["BED_SHARED_UNDERPAID_RATIO"]));
  });
  it("giường ghép 3 chỉ trả 50% (đáng lẽ 33%) → vẫn bắt phần chênh", () => {
    const f = all([B({ pay_ratio: 50 }), B({ case_ref: "B", patient_code: "B", pay_ratio: 50 }), B({ case_ref: "C", patient_code: "C", pay_ratio: 50 })]);
    expect(f.length).toBe(3);
    expect(f[0].amount_at_risk).toBe(Math.round(300000 * 0.8 * (0.5 - 0.33)));
  });
  it("băng ca K tính nguyên giá → BED_FOLDING_FULL_PRICE (không bị bắt thành giường ghép)", () => {
    const c = codes([B({ bed_code: "K001" }), B({ case_ref: "B", patient_code: "B", bed_code: "K001" })]);
    expect(c).toContain("BED_FOLDING_FULL_PRICE"); expect(c).not.toContain("BED_SHARED_UNDERPAID_RATIO");
  });
  it("hai khoa cùng ngày mỗi khoa tính trọn ngày → BED_MULTI_DEPT_DAY_OVER", () => {
    expect(codes([B({}), B({ department: "Khoa B", bed_code: "H.2.001" })])).toContain("BED_MULTI_DEPT_DAY_OVER");
  });
});

describe("nhóm tiền giường — chống cộng trùng tiền", () => {
  it("tiền nguy cơ của từng dòng không vượt thành tiền dòng; tổng cả hồ sơ ghép không vượt tổng thành tiền", () => {
    const lines = [B({}), B({ case_ref: "B", patient_code: "B", order_at: "2026-12-10T08:00", result_at: "2026-12-10T20:00", amount: 300000 })];
    const f = all(lines);
    expect(f.length).toBeGreaterThan(0);
    for (const x of f) expect(x.amount_at_risk ?? 0).toBeLessThanOrEqual(300000);
    expect(f.reduce((n, x) => n + (x.amount_at_risk ?? 0), 0)).toBeLessThanOrEqual(600000);
  });
  it("chạy lặp cùng dữ liệu cho cùng kết quả (không tích lũy trạng thái)", () => {
    const lines = [B({}), B({ case_ref: "B", patient_code: "B", order_at: "2026-12-10T08:00", result_at: "2026-12-10T20:00" })];
    expect(JSON.stringify(all(lines))).toBe(JSON.stringify(all(lines)));
  });
  it("dòng dữ liệu bị nhân đôi y hệt không làm tăng tiền nguy cơ của người khác", () => {
    const base = [B({}), B({ case_ref: "B", patient_code: "B", order_at: "2026-12-10T08:00", result_at: "2026-12-10T20:00" })];
    const a = all(base).find((x) => x.case_ref === "A")?.amount_at_risk;
    const dup = all([...base, B({ case_ref: "B", patient_code: "B", order_at: "2026-12-10T08:00", result_at: "2026-12-10T20:00" })]).find((x) => x.case_ref === "A")?.amount_at_risk;
    expect(dup).toBe(a);
  });
});
