import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Giải trình nhanh: dòng gọn (tên lỗi ngắn, chi tiết gấp lại), câu mẫu theo loại lỗi, áp cho lỗi cùng loại.
const ui = readFileSync("src/components/bhyt-review-client.tsx", "utf8");

describe("giải trình nhanh trên sổ BHYT", () => {
  it("mỗi lỗi chỉ hiện tên ngắn; lời giải thích dài nằm trong Chi tiết; cảnh báo nội bộ xếp sau", () => {
    expect(ui).toContain("<details><summary>Chi tiết</summary>");
    expect(ui).toContain("Number(isInternalCheck(x.rule_code)) - Number(isInternalCheck(y.rule_code))");
    expect(ui).toContain("cảnh báo dữ liệu nội bộ");
  });

  it("câu mẫu: câu đã dùng cho cùng lỗi, mẫu tự lưu, mẫu chung; không đặt sẵn lời nghiệp vụ theo từng lỗi", () => {
    expect(ui).toContain("Đã dùng cho lỗi này");
    expect(ui).toContain("Mẫu đã lưu cho lỗi này");
    expect(ui).toContain("Lưu làm mẫu");
    expect(ui).toContain('x.status !== "EXPLAINED"');
  });

  it("áp cho lỗi cùng loại: chỉ lỗi chưa giải trình trong cùng lô, xem trước số lượng rồi mới ghi", () => {
    expect(ui).toContain('filters: { batch_id: a.batchId, rule_code: a.code, status: "OPEN" }, status: "EXPLAINED", note');
    expect(ui).toContain("preview: dry ? undefined : a.plan?.preview");
    expect(ui).toContain("Áp cho lỗi cùng loại");
  });
});
