import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { csvToRows } from "./xlsx-rows";
import { findHeaderRow, parseDate, parseNumber, parseSourceRows } from "./technique-sources";

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), "utf8");

describe("technique-sources: đọc file nguồn đối chiếu TT23", () => {
  it("đọc số theo định dạng Việt Nam và quốc tế", () => {
    expect(parseNumber("1.234.567")).toBe(1234567);
    expect(parseNumber("1.234.567,50")).toBe(1234567.5);
    expect(parseNumber("1,234,567")).toBe(1234567);
    expect(parseNumber("85000")).toBe(85000);
    expect(parseNumber("12,5")).toBe(12.5);
    expect(parseNumber("")).toBeNull();
    expect(parseNumber(-5)).toBeNull();
  });
  it("đọc ngày dd/mm/yyyy và yyyy-mm-dd", () => {
    expect(parseDate("05/01/2026")).toBe("2026-01-05");
    expect(parseDate("2026-01-05")).toBe("2026-01-05");
    expect(parseDate("abc")).toBeNull();
  });
  it("HIS: nhận cột mã, mã TT23, giá BHYT, giá viện phí (tiêu đề không dấu/hoa thường)", () => {
    const r = parseSourceRows("HIS", [["Mã dịch vụ", "MÃ TƯƠNG ĐƯƠNG TT23", "Giá BHYT", "Giá thu viện phí", "Khoa"], ["H1", "01.0065.0071", "100.000", "120.000", "Nội"], ["", "x", "1", "1", ""]]);
    expect(r.error).toBeUndefined();
    expect(r.records).toHaveLength(1);
    expect(r.records[0]).toMatchObject({ code: "H1", ref_code: "01.0065.0071", price_bhyt: 100000, price_fee: 120000, department_name: "Nội" });
    expect(r.skipped).toBe(1);
  });
  it("nguồn chỉ có cột Mã TT23 thì dùng chính mã đó làm mã dòng", () => {
    const r = parseSourceRows("BYT_APPROVED", [["Mã TT23", "Số quyết định"], ["01.0001.0001", "123/QĐ-BYT"]]);
    expect(r.records[0]).toMatchObject({ code: "01.0001.0001", decision_ref: "123/QĐ-BYT" });
  });
  it("Phụ lục thiếu cột tên thì báo lỗi; ánh xạ cần cả hai cột mã", () => {
    expect(parseSourceRows("PL2", [["Mã"], ["1"]]).error).toMatch(/name/);
    expect(parseSourceRows("MAPPING", [["Mã phụ lục 1", "Mã phụ lục 2"], ["a", "b"]]).records).toHaveLength(1);
    expect(parseSourceRows("MAPPING", [["Mã phụ lục 1"], ["a"]]).error).toMatch(/pl2_code/);
  });
});

describe("technique-sources: file danh mục BV được BYT duyệt (mã TT43/2013, mã tương đương trên Cổng)", () => {
  const header = ["STT", "Dòng ở file DMKT", "Mã kỹ thuật", "Tên chương", "Tên kỹ thuật (TT43/2013)", "Tên kỹ thuật (TT23 PL1)", "TÌNH TRẠNG CỔNG", "Mã tương đương còn hiệu lực", "Đơn giá còn hiệu lực"];
  it("tự tìm hàng tiêu đề khi phía trên có dòng ghi chú", () => {
    const rows = [["DMKT ĐƯỢC BYT PHÊ DUYỆT"], [], header, [1, 7, "1.2", "01.HỒI SỨC", "Ghi điện tim (43)", "Ghi điện tim cấp cứu tại giường", "Còn hiệu lực", "01.0002.1778", "39,900"]];
    expect(findHeaderRow(rows, ["code", "name", "ref_code", "price_bhyt", "price_fee", "chapter"])).toBe(2);
    const r = parseSourceRows("BYT_APPROVED", rows);
    expect(r.error).toBeUndefined();
    expect(r.records[0]).toMatchObject({ code: "1.2", name: "Ghi điện tim cấp cứu tại giường", ref_code: "01.0002.1778", price_fee: 39900 });
  });
  it("migration chuẩn hóa mã về hai cụm đầu CC.NNNN cho cả mã chương.số và mã tương đương", () => {
    const sql = read("supabase/migrations/20261206000005_technique_code_key_v1.sql");
    expect(sql).toContain("lpad(split_part(c, '.', 1), 2, '0')");
    expect(sql).toContain("qlcl_technique_key_v1(coalesce(nullif(btrim(r.ref_code), ''), r.code))");
  });
});

describe("đọc CSV giữ nguyên mã dạng số", () => {
  it("keepText giữ '1.10' và '10.0100' (không đổi thành số 1.1 / 10.01)", () => {
    const rows = csvToRows("Mã,Tên\n1.10,a\n10.0100,b\n1.1,c", true);
    expect(rows.map((r) => r[0])).toEqual(["Mã", "1.10", "10.0100", "1.1"]);
    expect(csvToRows("1.10", false)[0][0]).toBe(1.1);
  });
  it("các route import dùng keepText cho cột mã", () => {
    expect(read("src/app/api/technique-catalog/sources/import/route.ts")).toContain("csvToRows(await file.text(), true)");
    expect(read("src/components/technique-catalog-client.tsx")).toContain("csvToRows(await file.text(), true)");
  });
});

describe("technique-sources: ranh giới quyền", () => {
  const importRoute = read("src/app/api/technique-catalog/sources/import/route.ts");
  it("import: dữ liệu dùng chung cần technique_reference.manage, nguồn của bệnh viện cần technique_catalog.manage", () => {
    expect(importRoute).toContain('requireApiPermission("technique_reference.manage")');
    expect(importRoute).toContain('techniqueApiContext("technique_catalog.manage")');
    expect(importRoute).toContain("REFERENCE_TARGETS.includes(target)");
  });
  it("đối chiếu: chỉ đọc, dùng technique_catalog.view và lọc theo tổ chức của người gọi", () => {
    for (const f of ["compare/route.ts", "compare/rows/route.ts"]) {
      const src = read(`src/app/api/technique-catalog/${f}`);
      expect(src).toContain('techniqueApiContext("technique_catalog.view")');
      expect(src).toContain("p_organization_id: ctx.organizationId");
      expect(src).not.toContain("export async function POST");
    }
  });
  it("migration: RLS cả 3 bảng nguồn, hàm tổng hợp chỉ cấp service_role", () => {
    const sql = read("supabase/migrations/20261206000003_technique_sources_v1.sql") + read("supabase/migrations/20261206000004_technique_sources_upsert_v1.sql");
    for (const t of ["technique_reference_items", "technique_reference_mappings", "technique_source_records"]) expect(sql).toContain(`alter table public.${t} enable row level security`);
    expect(sql).toMatch(/grant execute on function public\.qlcl_technique_compare_v1\(uuid\) to service_role/);
    expect(sql).not.toMatch(/grant execute[^;]*to (anon|authenticated)/);
  });
});
