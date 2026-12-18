import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Dòng gọn: tên lỗi ngắn, chi tiết gấp lại. Từ 18/12/2026 giải trình làm ở file Excel bên ngoài nên sổ không còn ô giải trình, câu mẫu hay "áp cho lỗi cùng loại".
const ui = readFileSync("src/components/bhyt-review-client.tsx", "utf8");

describe("dòng gọn trên sổ BHYT", () => {
  it("mỗi lỗi chỉ hiện tên ngắn; lời giải thích dài nằm trong Chi tiết; cảnh báo nội bộ xếp sau", () => {
    expect(ui).toContain("<details><summary>Chi tiết</summary>");
    expect(ui).toContain("Number(isInternalCheck(x.rule_code)) - Number(isInternalCheck(y.rule_code))");
    expect(ui).toContain("cảnh báo dữ liệu nội bộ");
  });
  it("không còn ô giải trình, câu mẫu, lưu giải trình hay áp cho lỗi cùng loại", () => {
    for (const t of ["Lưu giải trình", "Chọn câu mẫu", "Lưu làm mẫu", "Áp cho lỗi cùng loại", "Trạng thái khác", "explain-templates"]) expect(ui, t).not.toContain(t);
  });
});
