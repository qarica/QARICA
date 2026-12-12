import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

// Luồng nhập file BHYT: kết quả xem trước phải đọc được, nút ghi không trùng tên với ghi nhận thủ công,
// trường chỉ bắt buộc khi ghi không được đánh dấu như bắt buộc cho cả bước kiểm tra thử.
const src = readFileSync("src/components/bhyt-review-client.tsx", "utf8");

describe("Giao diện nhập file BHYT", () => {
  it("xem trước có tiêu đề kết quả, bảng theo quy tắc và phần chi tiết kỹ thuật gấp lại", () => {
    expect(src).toContain("Kết quả kiểm tra thử:");
    expect(src).toContain("<th>Quy tắc</th><th>Số ca</th>");
    expect(src).toContain("Chi tiết kỹ thuật của lần đọc file");
    expect(src).toContain("chưa phải kết luận");
  });
  it("nút ghi từ file và nút ghi nhận thủ công có tên khác nhau", () => {
    expect(src).toContain("ca từ file vào sổ");
    expect(src).toContain("Ghi nhận ca thủ công");
    expect(src).not.toMatch(/>Ghi nhận ca<\/button>/);
    expect(src).not.toContain("ca mới vào sổ</button>");
  });
  it("loại nhập và tên lô ghi rõ chỉ bắt buộc khi ghi, và báo thiếu ngay trước khi bấm ghi", () => {
    expect(src).toContain("Loại nhập (bắt buộc khi ghi)");
    expect(src).toContain("Tên lô (bắt buộc khi ghi)");
    expect(src).not.toContain("<span>Loại nhập *</span>");
    expect(src).toContain("Để ghi vào sổ còn thiếu:");
  });
  it("hiển thị tiền nguy cơ theo bộ lọc (cộng mọi trang) từ trường filtered của API và ghi chú thẻ KPI không theo bộ lọc", () => {
    expect(src).toContain("setFilteredTotals(");
    expect(src).toContain("Tiền nguy cơ của");
    expect(src).toContain("cộng tất cả các trang");
    expect(src).toContain("không đổi theo bộ lọc");
    const api = readFileSync("src/app/api/bhyt-review/route.ts", "utf8");
    expect(api).toContain("filtered: filteredTotals");
    expect(api).toMatch(/applyFilters\(ctx\.admin\.from\("bhyt_review_findings"\)\.select\("department_id,amount_at_risk"\)\)/);
  });
});
