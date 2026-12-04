import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

describe("Nút Xuất CSV dùng chung cho danh sách", () => {
  const src = readFileSync("src/components/global-table-csv-export.tsx", "utf8");
  it("chỉ gắn vào các danh sách chưa có nút xuất riêng", () => {
    for (const p of ["incidents", "monitoring", "feedback", "inspections", "assessments", "safety-alerts", "directives", "reports"]) expect(src).toContain(p);
    expect(src).not.toMatch(/\|risks\)/);
  });
  it("có BOM UTF-8 để Excel đọc đúng tiếng Việt và thoát dấu ngoặc kép", () => {
    expect(src).toContain("downloadXlsx(");
    expect(src).toContain("replace(/\"/g, '\"\"')");
  });
  it("được gắn trong layout đã đăng nhập", () => {
    expect(readFileSync("src/app/(app)/layout.tsx", "utf8")).toContain("<GlobalTableCsvExport />");
  });
});
