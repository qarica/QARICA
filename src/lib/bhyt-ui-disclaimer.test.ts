import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
describe("giao diện rà soát BHYT: không để hiểu 'không có phát hiện' là hồ sơ đúng", () => {
  // Cảnh báo thiếu danh mục/dữ liệu nằm trong khung phạm vi kiểm tra dùng chung (xem trước và từng lô).
  const src = readFileSync("src/components/bhyt-review-client.tsx", "utf8") + readFileSync("src/components/bhyt-run-report-panel.tsx", "utf8");
  it("có lưu ý, bảng phạm vi kiểm tra, cảnh báo thiếu danh mục/dữ liệu", () => {
    expect(src).toContain("KHÔNG có nghĩa là hồ sơ đúng");
    expect(src).toContain("Phạm vi kiểm tra của lần chạy này");
    expect(src).toContain("Thiếu danh mục tham chiếu");
    expect(src).toContain("Không đủ dữ liệu để đánh giá");
  });
});
