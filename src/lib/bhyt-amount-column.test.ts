import { describe, it, expect } from "vitest";
import { locateColumns } from "./bhyt-review-engine";

describe("cột thành tiền: ưu tiên THANH_TIEN_BH hơn THANH_TIEN_BV", () => {
  it("file có cả BV và BH → chọn BH", () => {
    const h = ["MA_LK", "TEN_DICH_VU", "THANH_TIEN_BV", "THANH_TIEN_BH"];
    expect(locateColumns(h).amount).toBe(3);
  });
  it("file chỉ có BV → vẫn dùng BV (không có cột tốt hơn)", () => {
    expect(locateColumns(["MA_LK", "TEN_DICH_VU", "THANH_TIEN_BV"]).amount).toBe(2);
  });
  it("thành tiền trần + BH → chọn BH", () => {
    expect(locateColumns(["MA_LK", "TEN_DICH_VU", "THANH_TIEN", "THANH_TIEN_BH"]).amount).toBe(3);
  });
  it("nhận cột MA_PTTT và T_TRANTT", () => {
    const c = locateColumns(["MA_LK", "TEN_DICH_VU", "THANH_TIEN_BH", "MA_PTTT", "MA_PTTT_QT", "T_TRANTT"]);
    expect(c.pay_method).toBe(3);
    expect(c.max_pay).toBe(5);
  });
});
