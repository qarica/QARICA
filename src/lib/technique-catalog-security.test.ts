import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { mapImportRows } from "./technique-catalog";

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), "utf8");
const API = "src/app/api/technique-catalog";
const handler = (src: string, method: string) => {
  const start = src.indexOf(`export async function ${method}`);
  expect(start).toBeGreaterThanOrEqual(0);
  const next = src.indexOf("export async function", start + 10);
  return src.slice(start, next === -1 ? undefined : next);
};

describe("Danh mục kỹ thuật: ranh giới quyền view/manage", () => {
  const routes: [string, string[], string[]][] = [
    [`${API}/route.ts`, ["GET"], ["POST"]],
    [`${API}/[id]/route.ts`, [], ["PATCH"]],
    [`${API}/import/route.ts`, [], ["POST"]],
    [`${API}/approvals/route.ts`, ["GET"], ["POST"]],
    [`${API}/approvals/bulk/route.ts`, ["GET"], ["POST"]],
    [`${API}/approvals/[id]/route.ts`, [], ["PATCH"]],
    [`${API}/privileges/route.ts`, ["GET"], ["POST"]],
    [`${API}/privileges/[id]/route.ts`, [], ["PATCH"]],
    [`${API}/qtkt/route.ts`, ["GET"], []],
    [`${API}/qtkt/documents/route.ts`, ["GET"], []],
    [`${API}/[id]/documents/route.ts`, ["GET"], ["POST", "DELETE"]],
  ];
  for (const [file, reads, writes] of routes) {
    it(`${file}: đọc dùng technique_catalog.view, ghi dùng technique_catalog.manage`, () => {
      const src = read(file);
      for (const m of reads) expect(handler(src, m)).toContain('techniqueApiContext("technique_catalog.view")');
      for (const m of writes) expect(handler(src, m)).toContain('techniqueApiContext("technique_catalog.manage")');
    });
  }

  it("phê duyệt bắt buộc số quyết định; cấp quyền bác sĩ bắt buộc khoa đã APPROVED", () => {
    expect(read(`${API}/approvals/[id]/route.ts`)).toMatch(/approval_ref/);
    expect(read(`${API}/approvals/[id]/route.ts`)).toMatch(/approve:\s*\{ from: \["PROPOSED", "SUSPENDED"\]/);
    expect(read(`${API}/privileges/route.ts`)).toContain('approval.status !== "APPROVED"');
  });

  it("migration bật RLS cho cả 3 bảng và khai báo 2 quyền", () => {
    const sql = read("supabase/migrations/20261206000001_technique_catalog_v1.sql");
    for (const t of ["technique_catalog_items", "technique_department_approvals", "technique_practitioner_privileges"]) {
      expect(sql).toContain(`alter table public.${t} enable row level security`);
    }
    expect(sql).toContain("technique_catalog.view");
    expect(sql).toContain("technique_catalog.manage");
  });

  it("trang giao diện kiểm quyền xem ở layout và truyền canManage từ technique_catalog.manage", () => {
    expect(read("src/app/(app)/technique-catalog/layout.tsx")).toContain('requirePermission(user, "technique_catalog.view")');
    for (const p of ["page.tsx", "phe-duyet/page.tsx", "du-lieu-nguon/page.tsx", "phan-quyen/page.tsx"]) {
      expect(read(`src/app/(app)/technique-catalog/${p}`)).toContain('hasPermission(user, "technique_catalog.manage")');
    }
  });

  it("mapImportRows đọc tiêu đề tiếng Việt không dấu và bỏ dòng thiếu mã/tên", () => {
    const { items, skipped } = mapImportRows([["Mã", "Tên kỹ thuật", "Nhóm"], ["K1", "Nội soi", "Thủ thuật"], ["", "x", ""]]);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ code: "K1", name: "Nội soi", group_name: "Thủ thuật" });
    expect(skipped).toBe(1);
  });
});

describe("Chia kỹ thuật cho khoa theo chương", () => {
  it("API gọi hàm SQL, xem trước mặc định, có số quyết định mới ghi APPROVED; UI gắn vào trang phê duyệt", () => {
    const api = read(`${API}/approvals/bulk/route.ts`);
    expect(api).toContain("qlcl_technique_assign_group_v1"); expect(api).toContain("body.dry !== false");
    const sql = read("supabase/migrations/20261209000012_technique_assign_by_group_v1.sql");
    expect(sql).toContain("on conflict (technique_id, department_id) do nothing");
    expect(sql).toMatch(/revoke all on function public\.qlcl_technique_assign_group_v1[^;]*from public, anon, authenticated/);
    expect(sql).toMatch(/grant execute on function public\.qlcl_technique_assign_group_v1[^;]*to service_role/);
    expect(read("src/components/technique-catalog-client.tsx")).toContain("AssignByGroupPanel");
  });
});

describe("Nạp bảng chương → khoa", () => {
  it("UI đọc Excel, khớp tên/mã khoa, xem trước rồi chia qua API bulk", () => {
    const ui = read("src/components/technique-catalog-client.tsx");
    expect(ui).toContain("parseGroupDeptMap"); expect(ui).toContain("runPlan(true)");
    expect(read("src/app/(app)/technique-catalog/phe-duyet/page.tsx")).toContain("code,short_name");
  });
});
