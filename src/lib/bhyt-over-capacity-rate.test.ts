import { describe, expect, it } from "vitest";
import type { ReviewLine } from "./bhyt-review-engine";
import { overCapacityPaidRate } from "./bhyt-reference-rules";

const L = (item_name: string): ReviewLine => ({ case_ref: "A", item_code: "X", item_name, order_date: "2026-03-02", department: null, icd: null, quantity: 1, unit_price: 100000, amount: 100000, ordering_staff: null, performing_staff: null });

// TT 35/2016 Điều 4d K6 (sửa bởi TT 39/2024 K4 Điều 1): phần vượt công suất vẫn được thanh toán theo tỷ lệ.
describe("tỷ lệ thanh toán phần vượt công suất CĐHA", () => {
  it("MRI 97%, CT ≤32 dãy 95%, siêu âm 55%, X-quang 85%", () => {
    expect(overCapacityPaidRate(L("Chụp cộng hưởng từ sọ não"))).toBe(0.97);
    expect(overCapacityPaidRate(L("Chụp cắt lớp vi tính bụng (từ 1-32 dãy)"))).toBe(0.95);
    expect(overCapacityPaidRate(L("Siêu âm ổ bụng"))).toBe(0.55);
    expect(overCapacityPaidRate(L("Chụp X-quang ngực thẳng"))).toBe(0.85);
  });
  it("CT 64 dãy trở lên, siêu âm nội soi/trong lòng mạch và loại khác: chưa có tỷ lệ, không tính tiền", () => {
    expect(overCapacityPaidRate(L("Chụp cắt lớp vi tính 64 dãy"))).toBeNull();
    expect(overCapacityPaidRate(L("Siêu âm nội soi dạ dày"))).toBeNull();
    expect(overCapacityPaidRate(L("Điện tim thường"))).toBeNull();
  });
});
