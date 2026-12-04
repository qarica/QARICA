import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(p, "utf8");

describe("DataTable mở rộng: dòng tổng, dòng mở rộng, sắp xếp client, phân trang phía server", () => {
  const client = read("src/components/data-table.tsx");
  it("hỗ trợ footer (tfoot), expandedRow, sortValue và serverPage", () => {
    expect(client).toContain("<tfoot>{footer}</tfoot>");
    expect(client).toContain("expandedRow?: (row: T) => ReactNode | null;");
    expect(client).toContain("sortValue");
    expect(client).toContain("serverPage?: DataTableServerPage;");
    expect(client).toContain("aria-sort");
  });
  it("giữ tương thích: pagination mặc định 'more', STT vẫn là cột đầu có data-stt", () => {
    expect(client).toContain('pagination = "more"');
    expect(client).toContain('<th className="dt-stt" data-stt="1">STT</th>');
  });
});

describe("StaticDataTable: bản cho trang server, không hook và không 'use client'", () => {
  const src = read("src/components/data-table-static.tsx");
  it("không dùng hook/use client, dùng chung CSS và kiểu cột với DataTable", () => {
    expect(src).not.toContain('"use client"');
    expect(src).not.toMatch(/\buse(State|Effect|Memo)\b/);
    expect(src).toContain("DATA_TABLE_CSS");
    expect(src).toContain("serverPage");
  });
  it("Nhật ký hệ thống, CAPA, Rủi ro dùng StaticDataTable và vẫn giữ phân trang phía server", () => {
    for (const f of ["src/app/(app)/admin/audit-log/page.tsx", "src/app/(app)/capa/page.tsx", "src/app/(app)/risks/page.tsx"]) {
      const page = read(f);
      expect(page, f).toContain("<StaticDataTable");
      expect(page, f).toContain("serverPage={{");
      expect(page, f).toMatch(/hrefBuilder:\s?pageHref/);
    }
  });
});

describe("Giấy phép hành nghề: bảng dùng DataTable, sửa-tại-dòng giữ nguyên", () => {
  const src = read("src/components/physician-license-client.tsx");
  it("dùng DataTable với cột render và vẫn có nút Lưu/Huỷ/Sửa/Xoá theo quyền canManage", () => {
    expect(src).toContain("<DataTable");
    expect(src).toContain("...(canManage ? [{");
    expect(src).toContain("void saveEdit(r)");
    expect(src).toContain("void removeRegistration(r)");
  });
});

describe("Kho giữ độc lập: không import DataTable (lab-supplies-independence)", () => {
  it("file Kho không import data-table", () => {
    for (const f of ["lab-supplies-catalog", "lab-supplies-stock", "lab-supplies-ledger"]) {
      expect(read(`src/components/${f}.tsx`)).not.toContain("data-table");
    }
  });
});
