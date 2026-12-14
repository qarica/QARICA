import { describe, expect, it } from "vitest";
import { lineAmount, lineAmountDetail } from "./bhyt-excess";
import { parseReviewLines, type ReviewLine } from "./bhyt-review-engine";

const L = (o: Partial<ReviewLine>): ReviewLine => ({ case_ref: "A", patient_code: "P", department: "K", icd: null, item_code: "X", item_name: "x", quantity: 1, unit_price: null, amount: null, order_date: "2026-03-01", ...o } as ReviewLine);
describe("lineAmount — tiền nghi vấn theo giá BHYT, không suy diễn", () => {
  it("thành tiền BH/không rõ dùng được; BV (giá bệnh viện) → null; hỏng → null, không quay sang đơn giá", () => {
    expect(lineAmountDetail(L({ amount: 900, amount_basis: "BH" }))).toMatchObject({ value: 900, source: "AMOUNT_BH" });
    expect(lineAmountDetail(L({ amount: 900, amount_basis: "UNKNOWN" }))).toMatchObject({ value: 900, source: "AMOUNT_UNKNOWN" });
    expect(lineAmount(L({ amount: 900, amount_basis: "BV", unit_price: 100, quantity: 9 }))).toBeNull();
    for (const bad of [NaN, Infinity, -1]) expect(lineAmount(L({ amount: bad, unit_price: 100, quantity: 2 }))).toBeNull();
  });
  it("thiếu thành tiền: đơn giá × số lượng hợp lệ × tỷ lệ; thiếu số lượng/đơn giá → null; đơn giá BV → null", () => {
    expect(lineAmount(L({ unit_price: 100, quantity: 3 }))).toBe(300);
    expect(lineAmount(L({ unit_price: 100, quantity: 3, pay_ratio: 30 } as never))).toBeCloseTo(90);
    expect(lineAmount(L({ unit_price: 100, quantity: 3, pay_ratio: 50, bh_ratio: 80 } as never))).toBeCloseTo(120);
    for (const q of [null, 0, -1, NaN, Infinity]) expect(lineAmount(L({ unit_price: 100, quantity: q as never }))).toBeNull();
    expect(lineAmount(L({ unit_price: null, quantity: 2 }))).toBeNull();
    expect(lineAmount(L({ unit_price: 100, quantity: 2, unit_price_basis: "BV" }))).toBeNull();
    expect(lineAmount(L({ unit_price: 100, quantity: 2, pay_ratio: 150 } as never))).toBeNull(); // tỷ lệ ngoài 0–100
    expect(lineAmount(L({ unit_price: 1e308, quantity: 1e10 }))).toBeNull(); // phép nhân tràn → không hữu hạn
  });
  it("parse: nhận diện nguồn thành tiền/đơn giá theo tên cột", () => {
    const rows = [["MA_LK", "MA_DICH_VU", "TEN_DICH_VU", "SO_LUONG", "DON_GIA_BV", "THANH_TIEN_BV"], ["L1", "X1", "Khám", 1, 100, 100]];
    const l = parseReviewLines(rows as never).lines[0];
    expect(l.amount_basis).toBe("BV"); expect(l.unit_price_basis).toBe("BV");
    expect(lineAmount(l)).toBeNull();
    const rows2 = [["MA_LK", "MA_DICH_VU", "TEN_DICH_VU", "SO_LUONG", "DON_GIA_BH", "THANH_TIEN_BH"], ["L1", "X1", "Khám", 1, 80, 80]];
    const m = parseReviewLines(rows2 as never).lines[0];
    expect(m.amount_basis).toBe("BH"); expect(m.unit_price_basis).toBe("BH"); expect(lineAmount(m)).toBe(80);
  });
});
