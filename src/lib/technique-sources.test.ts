import { pageList } from "../components/numbered-pager";
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { csvToRows } from "./xlsx-rows";
import { findHeaderRow, parseDate, parseNumber, parseSourceRows, splitCodes } from "./technique-sources";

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
      expect(src).toMatch(/p_organization_id: ctx\.organizationId|cachedTechniqueRpc\(ctx\.admin, "[a-z_0-9]+", ctx\.organizationId\)/);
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

describe("technique-sources: ô nhiều mã trên cổng BHYT và bảng mã dùng chung", () => {
  it("splitCodes tách theo dấu chấm phẩy, bỏ hậu tố _TT/_GT của mã TT23, bỏ trùng", () => {
    expect(splitCodes("01.0101.0125; 01.0101.0125_TT")).toEqual(["01.0101.0125"]);
    expect(splitCodes("03.1677.0788; 03.1677.0789;03.1677.0790")).toEqual(["03.1677.0788", "03.1677.0789", "03.1677.0790"]);
    expect(splitCodes("")).toEqual([]);
  });
  it("splitCodes không đụng tới mã nội bộ HIS có dấu gạch dưới", () => {
    expect(splitCodes("KH_ABC")).toEqual(["KH_ABC"]);
  });
  it("cổng BHYT: một dòng nhiều mã thành nhiều bản ghi cùng tên và giá, mã không trùng", () => {
    const r = parseSourceRows("BHYT_PORTAL", [["Mã tương đương", "Tên kỹ thuật (TT23 PL1)", "Đơn giá còn hiệu lực"], ["02.0243.0077; 02.0243.0078", "Chọc dò", "85.000"], ["02.0243.0077", "Chọc dò lặp", "1"]]);
    expect(r.error).toBeUndefined();
    expect(r.records.map((x) => x.code)).toEqual(["02.0243.0077", "02.0243.0078"]);
    expect(r.records.every((x) => x.ref_code === x.code)).toBe(true);
    expect(r.records[1]).toMatchObject({ name: "Chọc dò", price_fee: 85000 });
  });
  it("mã dùng chung QĐ 2010: nhận cột MA_DICH_VU, mã TT23, mã tương đương; bỏ dòng thiếu mã hoặc trùng", () => {
    const r = parseSourceRows("SHARED_CODES", [
      ["PHỤ LỤC 1. DANH MỤC", null, null],
      ["STT", "Mã tương đương", "Mã DVKT \r\ndùng chung\r\n(MA_DICH_VU)", "Tên chương theo TT 23/2024/TT-BYT", "Mã kỹ thuật theo TT23/2024", "Tên dịch vụ kỹ thuật theo Thông tư 23/2024/TT-BYT"],
      [1, "01.0303.0001", "01.0303.0001", "01. HỒI SỨC", "1.20", "Siêu âm cấp cứu"],
      [2, "01.0303.0001", "01.0303.0001", "01. HỒI SỨC", "1.20", "Trùng"],
      [3, "x", "", "01", "1.1", "Thiếu mã dịch vụ"],
    ]);
    expect(r.error).toBeUndefined();
    expect(r.records).toHaveLength(1);
    expect(r.records[0]).toMatchObject({ ma_dich_vu: "01.0303.0001", pl1_code: "1.20", equiv_code: "01.0303.0001", name_tt23: "Siêu âm cấp cứu" });
    expect(r.skipped).toBe(2);
    expect(parseSourceRows("SHARED_CODES", [["Mã kỹ thuật"], ["1.1"]]).error).toMatch(/ma_dich_vu/);
  });
  it("mã dùng chung và ngoại lệ: quyền, RLS, hàm chỉ cấp service_role", () => {
    expect(read("src/app/api/technique-catalog/sources/import/route.ts")).toContain("qlcl_technique_upsert_shared_v1");
    const exc = read("src/app/api/technique-catalog/compare/exceptions/route.ts");
    expect(exc).toContain('techniqueApiContext("technique_catalog.view")');
    expect(exc).toContain("ctx.organizationId");
    const sql = read("supabase/migrations/20261206000006_technique_shared_codes_v1.sql");
    expect(sql).toContain("alter table public.technique_shared_codes enable row level security");
    expect(sql).toContain("grant execute on function public.qlcl_technique_exceptions_v1(uuid, text) to service_role");
    expect(sql).not.toMatch(/grant execute on function public\.qlcl_technique_\w+\([^)]*\) to (anon|authenticated)/);
  });
  it("tổng quan: route chỉ đọc theo technique_catalog.view, hàm chỉ cấp service_role, có tab và mục menu", () => {
    const route = read("src/app/api/technique-catalog/dashboard/route.ts");
    expect(route).toContain('techniqueApiContext("technique_catalog.view")');
    expect(route).toContain("ctx.organizationId");
    const sql = read("supabase/migrations/20261206000007_technique_dashboard_v1.sql");
    expect(sql).toContain("grant execute on function public.qlcl_technique_dashboard_v1(uuid) to service_role");
    expect(read("src/components/technique-tabs.tsx")).toContain("/technique-catalog/tong-quan");
    expect(read("src/lib/navigation.ts")).toContain("/technique-catalog/tong-quan");
  });
  it("danh mục: lọc theo phân loại PTTT (TT50) và import đọc mã đã có theo trang 1000 dòng", () => {
    const route = read("src/app/api/technique-catalog/route.ts");
    expect(route).toContain('sp.get("class")');
    expect(route).toContain("TECHNIQUE_CLASSES");
    expect(read("src/components/technique-catalog-client.tsx")).toContain('sp.set("class", cls)');
    const imp = read("src/app/api/technique-catalog/import/route.ts");
    expect(imp).not.toContain("limit(20000)");
    expect(imp).toContain(".range(from, from + 999)");
  });
  it("thống kê theo phân loại PTTT: route chỉ đọc theo technique_catalog.view, hàm chỉ cấp service_role, có tab", () => {
    const route = read("src/app/api/technique-catalog/dashboard/classes/route.ts");
    expect(route).toContain('techniqueApiContext("technique_catalog.view")');
    expect(route).toContain("ctx.organizationId");
    const sql = read("supabase/migrations/20261206000008_technique_class_dashboard_v1.sql");
    expect(sql).toContain("grant execute on function public.qlcl_technique_class_dashboard_v1(uuid) to service_role");
    expect(sql).not.toMatch(/grant execute on function public\.qlcl_technique_class_dashboard_v1\([^)]*\) to (anon|authenticated)/);
    expect(read("src/components/technique-dashboard-client.tsx")).toContain("/api/technique-catalog/dashboard/classes");
  });
  it("tra cứu mã tương đương/giá, sửa tay ghi vào nguồn HIS, nhóm lọc đầy đủ, phân trang có số trang", () => {
    const sql = read("supabase/migrations/20261206000009_technique_lookup_perf_v1.sql");
    expect(sql).toContain("grant execute on function public.qlcl_technique_lookup_v1(uuid, text[]) to service_role");
    expect(sql).toContain("technique_reference_items_key_idx");
    expect(read("src/app/api/technique-catalog/route.ts")).toContain("qlcl_technique_lookup_v1");
    const patch = read("src/app/api/technique-catalog/[id]/route.ts");
    expect(patch).toContain('techniqueApiContext("technique_catalog.manage")');
    expect(patch).toContain('eq("source", "HIS")');
    expect(read("src/app/(app)/technique-catalog/page.tsx")).toContain("qlcl_technique_groups_v1");
    expect(read("src/components/technique-catalog-client.tsx")).toContain("Mã tương đương");
    expect(read("src/components/technique-sources-client.tsx")).toContain("NumberedPager");
  });
  it("pageList: 1 2 3 … n, luôn có trang đầu, cuối và lân cận", () => {
    expect(pageList(1, 3)).toEqual([1, 2, 3]);
    expect(pageList(1, 10)).toEqual([1, 2, 3, "gap", 10]);
    expect(pageList(5, 10)).toEqual([1, "gap", 3, 4, 5, 6, 7, "gap", 10]);
    expect(pageList(10, 10)).toEqual([1, "gap", 8, 9, 10]);
  });
  it("đối chiếu theo phạm vi kỹ thuật BYT duyệt: hàm chỉ cấp service_role, HIS ngoài phạm vi không đưa vào danh sách", () => {
    const sql = read("supabase/migrations/20261206000010_technique_scope_v1.sql");
    expect(sql).toContain("grant execute on function public.qlcl_technique_scope_rows_v1(uuid) to service_role");
    expect(sql).toContain("grant execute on function public.qlcl_technique_scope_stats_v1(uuid) to service_role");
    expect(sql).not.toMatch(/grant execute on function public\.qlcl_technique_scope_\w+\([^)]*\) to (anon|authenticated)/);
    const rows = read("src/app/api/technique-catalog/compare/rows/route.ts");
    expect(rows).toContain("qlcl_technique_scope_rows_v1");
    expect(rows).toContain('techniqueApiContext("technique_catalog.view")');
    expect(read("src/app/api/technique-catalog/compare/route.ts")).toContain("qlcl_technique_scope_stats_v1");
  });
  it("bảng giá NQ PL III.1: đọc mã tương đương + mức giá, bỏ mục B, nguồn NQ_PRICE được phép", () => {
    const rows = [
      ["PHỤ LỤC III.1"], [], ["STT", "Mã tương đương", "Tên chương", "Mã kỹ thuật (TT23/2024)", "Tên dịch vụ kỹ thuật (TT23/2024)", "Mức giá"],
      ["1", "01.0002.1778", "01. HSCC", "1.2", "Ghi điện tim", 39900],
      ["2", "01.0048.0290", "01. HSCC", "1.48", "Lọc máu", 5655200],
      ["3", "01.0048.0291", "01. HSCC", "1.48", "Lọc máu", 1665900],
      ["4", "01.0002.1778", "01. HSCC", "1.2", "Trùng mã", 39900],
      ["B. DANH MỤC KHÔNG THUỘC QUỸ BHYT"], ["5", "05.0001.0001", "05", "5.1", "Không BHYT", 100],
    ];
    const r = parseSourceRows("NQ_PRICE", rows as unknown[][]);
    expect(r.error).toBeUndefined();
    expect(r.records.map((x) => x.code)).toEqual(["01.0002.1778", "01.0048.0290", "01.0048.0291"]);
    expect(r.records[0]).toMatchObject({ ref_code: "1.2", price_bhyt: 39900 });
    expect(read("supabase/migrations/20261206000011_technique_nq_price_v1.sql")).toContain("'NQ_PRICE'");
  });
  it("gốc là mã + tên TT23; HIS/NQ ngoài danh sách BYT duyệt không được lưu", () => {
    const sql = read("supabase/migrations/20261206000012_technique_tt23_root_v1.sql");
    expect(sql).toContain("p_source not in ('HIS', 'NQ_PRICE')");
    expect(sql).toContain("coalesce(i.name, b.name) as name");
    expect(read("src/components/technique-sources-client.tsx")).toContain("Tên kỹ thuật theo TT23");
    expect(read("src/components/technique-catalog-client.tsx")).toContain("Mã TT23 (PL1)");
    expect(read("src/components/technique-sources-client.tsx")).not.toContain("his_out_of_scope");
  });
});

describe("biến thể kỹ thuật (mã tương đương)", () => {
  it("migration và API biến thể chỉ service_role, UI mở rộng theo biến thể", () => {
    const sql = read("supabase/migrations/20261206000013_technique_variants_v1.sql");
    expect(sql).toContain("qlcl_technique_variants_v1");
    expect(sql).toMatch(/grant execute on function public\.qlcl_technique_variants_v1\(uuid, text\) to service_role/);
    expect(sql).toContain("scope_variants_on_portal");
    const api = read("src/app/api/technique-catalog/compare/variants/route.ts");
    expect(api).toContain('techniqueApiContext("technique_catalog.view")');
    const ui = read("src/components/technique-sources-client.tsx");
    expect(ui).toContain("VariantRows");
    expect(ui).toContain("variants_total");
  });
});

describe("phạm vi hành nghề TT 32/2023", () => {
  it("nhận diện sheet và đọc danh mục kỹ thuật", async () => {
    const { classifySheet, parseScopeSheet } = await import("./practice-scope");
    expect(classifySheet("XII - Điều dưỡng")?.profession).toBe("DIEU_DUONG");
    expect(classifySheet("BS Y KHOA (ĐA KHOA)")?.profession).toBe("BS_DA_KHOA");
    expect(classifySheet("II. NỘI KHOA")).toEqual({ profession: "BS_CHUYEN_KHOA", specialty: "NỘI KHOA" });
    expect(classifySheet("DM DD có sao")).toBeNull();
    const rows = [
      ["PHỤ LỤC SỐ X", null, null],
      ["DANH MỤC KỸ THUẬT CHUYÊN MÔN KHÁM BỆNH, CHỮA BỆNH", null, null],
      ["Số TT", "Số TT theo Thông tư 43/2013/TT-BYT", "DANH MỤC KỸ THUẬT"],
      [null, null, "HỆ THẦN KINH"],
      ["1", "2.128", "Chăm sóc mắt ở người liệt VII ngoại biên (một lần)*"],
      ["2", null, "Kỹ thuật chưa có mã"],
    ];
    const r = parseScopeSheet("X - Y sỹ đa khoa", rows);
    expect(r.items).toHaveLength(2);
    expect(r.items[0]).toMatchObject({ profession: "YS_DA_KHOA", tt43_code: "2.128", flags: "*" });
    expect(r.items[1].tt43_code).toBeNull();
  });
  it("migration, route và cảnh báo ngoài phạm vi", () => {
    const sql = read("supabase/migrations/20261206000014_practice_scope_v1.sql");
    expect(sql).toMatch(/grant execute on function public\.qlcl_practice_scope_check_v1\(uuid, uuid, uuid\[\]\) to service_role/);
    expect(sql).toContain("OUT_OF_SCOPE");
    expect(read("src/app/api/technique-catalog/practice-scope/departments/route.ts")).toContain('techniqueApiContext("technique_catalog.manage")');
    expect(read("src/app/api/technique-catalog/practice-scope/credentials/route.ts")).toContain('techniqueApiContext("technique_catalog.manage")');
    expect(read("src/app/api/technique-catalog/practice-scope/check/route.ts")).toContain('techniqueApiContext("technique_catalog.view")');
    const priv = read("src/app/api/technique-catalog/privileges/route.ts");
    expect(priv).toContain("scope_justification");
    expect(priv).toContain("requires_justification");
    expect(read("src/lib/technique-sources.ts")).toMatch(/REFERENCE_TARGETS[^\n]*PRACTICE_SCOPE/);
  });
});

describe("QC e2e: sửa tay chỉ trong phạm vi BYT đã duyệt", () => {
  it("PATCH từ chối lưu mã tương đương/giá HIS cho kỹ thuật ngoài danh sách BYT", () => {
    const api = read("src/app/api/technique-catalog/[id]/route.ts");
    expect(api).toContain('eq("source", "BYT_APPROVED")');
    expect(api).toContain("không thuộc danh sách BYT đã phê duyệt");
    expect(read("src/components/technique-sources-client.tsx")).toContain('target === "PRACTICE_SCOPE"');
  });
});

describe("Liên kết QTKT/phác đồ với kỹ thuật", () => {
  const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), "utf8");
  it("migration: bảng quan hệ có RLS, hàm tổng hợp chỉ cấp service_role, 'hiệu lực' = PUBLISHED", () => {
    const sql = read("supabase/migrations/20261206000017_technique_qtkt_link_v1.sql");
    expect(sql).toContain("alter table public.document_publication_techniques enable row level security");
    expect(sql).toContain("d.stage = 'PUBLISHED'");
    expect(sql).toContain("grant execute on function public.qlcl_technique_qtkt_gaps_v1(uuid, int, int) to service_role");
    expect(sql).toContain("revoke all on function public.qlcl_technique_qtkt_summary_v1(uuid) from public, anon, authenticated");
  });
  it("API gắn văn bản chỉ nhận văn bản cùng tổ chức và đúng nhóm QTKT/phác đồ", () => {
    const src = read("src/app/api/technique-catalog/[id]/documents/route.ts");
    expect(src).toContain('.eq("organization_id", ctx.organizationId)');
    expect(src).toContain("QTKT_DOC_TYPES");
  });
});
