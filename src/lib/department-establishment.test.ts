import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { formatEstablishment, parseEstablishment } from "./department-establishment";

const read = (p: string) => readFileSync(p, "utf8");

// Sơ đồ tổ chức: thêm Quyết định thành lập (số, ngày ký, cơ quan ban hành, ghi chú) - field cấu hình chung, nhập ở trang Khoa/Phòng.
describe("Quyết định thành lập khoa/phòng", () => {
  it("parseEstablishment chuẩn hoá chuỗi rỗng thành null, chặn ngày sai", () => {
    expect(parseEstablishment({ establishment_decision_no: " 1262/QĐ ", establishment_decision_date: "2019-02-01", establishment_issuer: "", establishment_note: null })).toEqual({ value: { establishment_decision_no: "1262/QĐ", establishment_decision_date: "2019-02-01", establishment_issuer: null, establishment_note: null } });
    expect(parseEstablishment({ establishment_decision_date: "2019-02-30" })).toEqual({ error: "Ngày ký quyết định thành lập không hợp lệ." });
    expect(parseEstablishment({ establishment_decision_date: "01/02/2019" })).toEqual({ error: "Ngày ký quyết định thành lập không hợp lệ." });
  });

  it("formatEstablishment hiện số QĐ và ngày dd/mm/yyyy", () => {
    expect(formatEstablishment({ establishment_decision_no: "1262/QĐ/TCNS-HĐIII", establishment_decision_date: "2019-02-01" })).toBe("QĐ 1262/QĐ/TCNS-HĐIII · 01/02/2019");
    expect(formatEstablishment({ establishment_decision_no: "405/QĐ-BVHĐ", establishment_decision_date: null })).toBe("QĐ 405/QĐ-BVHĐ");
    expect(formatEstablishment({})).toBeNull();
  });

  it("UI form → body → API POST/PATCH → SELECT trang Khoa/Phòng và Sơ đồ tổ chức đều có 4 field", () => {
    const form = read("src/components/admin-departments-client.tsx");
    for (const f of ["establishment_decision_no:form.decisionNo", "establishment_decision_date:form.decisionDate", "establishment_issuer:form.decisionIssuer", "establishment_note:form.decisionNote"]) expect(form).toContain(f);
    expect(read("src/app/api/admin/departments/route.ts")).toContain("...establishment.value}");
    expect(read("src/app/api/admin/departments/[id]/route.ts")).toContain("...establishment.value,");
    for (const p of ["src/app/(app)/admin/departments/page.tsx", "src/app/(app)/admin/org-chart/page.tsx"]) expect(read(p)).toContain("establishment_decision_no,establishment_decision_date,establishment_issuer,establishment_note");
    expect(read("src/components/admin-org-chart-client.tsx")).toContain("Quyết định thành lập");
  });

  it("migration thêm cột bằng add column if not exists", () => {
    const sql = read("supabase/migrations/20261203000000_department_establishment_decision_v1.sql");
    for (const c of ["establishment_decision_no text", "establishment_decision_date date", "establishment_issuer text", "establishment_note text"]) expect(sql).toContain(`add column if not exists ${c}`);
  });
});
