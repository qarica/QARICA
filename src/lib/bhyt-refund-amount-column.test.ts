import { describe, expect, it } from "vitest";
import { parseReviewLines } from "./bhyt-review-engine";

// Lô nhập thường (kết quả sau giám định quý): tiền xuất toán của dòng lấy từ cột xuất toán của file BHXH khi có, không lấy cả thành tiền.
describe("parseReviewLines đọc cột tiền xuất toán của file BHXH", () => {
  it("có cột SO_TIEN_XUAT_TOAN: dòng mang refused_amount, thành tiền giữ nguyên", () => {
    const rows = [
      ["MA_LK", "MA_BN", "MA_DICH_VU", "NGAY_YL", "SO_LUONG", "DON_GIA_BH", "THANH_TIEN_BH", "SO_TIEN_XUAT_TOAN"],
      ["LK1", "BN1", "22.0120.1370", "2026-09-01", 1, 21500, 21500, 10000],
      ["LK2", "BN2", "18.0001.0001", "2026-09-02", 1, 43900, 43900, ""],
    ];
    const p = parseReviewLines(rows);
    expect(p.lines).toHaveLength(2);
    expect(p.lines[0].refused_amount).toBe(10000);
    expect(p.lines[0].amount).toBe(21500);
    expect(p.lines[1].refused_amount).toBeNull();
  });
  it("không có cột xuất toán: không đặt refused_amount (dùng cả tiền BHYT của dòng như trước)", () => {
    const rows = [["MA_LK", "MA_BN", "MA_DICH_VU", "NGAY_YL", "THANH_TIEN_BH"], ["LK1", "BN1", "22.0120.1370", "2026-09-01", 21500]];
    const p = parseReviewLines(rows);
    expect("refused_amount" in p.lines[0]).toBe(false);
    expect(p.lines[0].amount).toBe(21500);
  });
});
