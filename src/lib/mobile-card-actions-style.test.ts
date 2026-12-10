import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

// Hàng nhập mã + nút thao tác trong bảng đã chuyển dạng thẻ (điện thoại) phải xuống dòng, không tràn khỏi thẻ.
describe("bảng dạng thẻ trên điện thoại: hàng thao tác", () => {
  const css = readFileSync("src/app/umc-theme.css", "utf8");
  it("cho phép xuống dòng và ô nhập chiếm cả hàng", () => {
    expect(css).toContain("table.umc-cards tbody td .tc-actions{flex-wrap:wrap!important");
    expect(css).toContain("table.umc-cards tbody td .tc-actions .tc-inline-input{flex:1 1 100%");
  });
});

// Số kết quả phải nằm TRÊN danh sách (ngay dưới ô lọc), không chỉ ở cuối trang.
describe("số kết quả đặt phía trên danh sách", () => {
  const src = (f: string) => readFileSync(`src/components/${f}.tsx`, "utf8");
  it("mọi màn dùng bộ phân trang chung đều có ResultCount trước bảng", () => {
    for (const [f, n] of [["technique-sources-client", 2], ["clinical-meetings-client", 1], ["technique-catalog-client", 3], ["bhyt-review-client", 1], ["technique-tt23-lookup-client", 1]] as const) {
      expect(src(f).match(/<ResultCount /g)?.length, f).toBe(n);
    }
  });
  it("bảng dữ liệu dùng chung và danh sách hồ sơ có dòng kết quả phía trên", () => {
    for (const f of ["data-table", "data-table-static", "registry-module-workspace", "emr-category-client"]) expect(src(f), f).toContain("result-count");
  });
});
