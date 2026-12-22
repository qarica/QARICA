import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TT23_LOOKUP_LABEL, TT23_LOOKUP_STATUSES } from "./technique-tt23-lookup";

describe("Tra cứu bộ DMKT TT23", () => {
  const api = readFileSync("src/app/api/technique-catalog/tt23/route.ts", "utf8");
  const sql = readFileSync("supabase/migrations/20261207000005_technique_tt23_lookup_v2_both_appendices.sql", "utf8");
  it("API chỉ đọc: dùng technique_catalog.view, không có handler ghi", () => {
    expect(api).toContain('techniqueApiContext("technique_catalog.view")');
    expect(api).not.toMatch(/export async function (POST|PATCH|PUT|DELETE)/);
    expect(api).not.toContain("technique_catalog.manage");
  });
  it("mọi trạng thái đều có nhãn tiếng Việt", () => {
    for (const s of TT23_LOOKUP_STATUSES) expect(TT23_LOOKUP_LABEL[s]).toBeTruthy();
  });
  it("SQL lọc theo tổ chức, chỉ Phụ lục 1, không hard-code bệnh viện", () => {
    expect(sql).toContain("c.organization_id = p_organization_id");
    expect(sql).toContain("r.appendix = 1");
    expect(sql).toContain("r.appendix = 2");
    expect(sql).toContain("security invoker");
  });
  it("tra cứu có Mã dùng chung và Mã tương đương, nối từ bảng mã dùng chung, tìm được theo hai mã", () => {
    const v3 = readFileSync("supabase/migrations/20261207000006_technique_tt23_lookup_v3_shared_equiv_codes.sql", "utf8");
    expect(v3).toContain("technique_shared_codes");
    expect(v3).toContain("b.shared_codes ilike");
    expect(v3).toContain("b.equiv_codes ilike");
    expect(v3).toContain("security invoker");
    const ui = readFileSync("src/components/technique-tt23-lookup-client.tsx", "utf8");
    expect(ui).toContain("Mã dùng chung / tương đương");
  });
  it("tình trạng duyệt chỉ có 2 giá trị: đã được duyệt / chưa được duyệt", () => {
    expect([...TT23_LOOKUP_STATUSES]).toEqual(["APPROVED", "NOT_APPROVED"]);
    const v4 = readFileSync("supabase/migrations/20261207000007_technique_tt23_lookup_v4_two_statuses.sql", "utf8");
    expect(v4).not.toContain("'PROPOSED' else");
    expect(v4).not.toContain("'NOT_IN_CATALOG'");
    expect(v4).toContain("security invoker");
  });
  it("Đã được duyệt = kỹ thuật nằm trong danh mục viện đang dùng (không phụ thuộc duyệt từng khoa)", () => {
    const v5 = readFileSync("supabase/migrations/20261207000008_technique_tt23_lookup_v5_approved_by_catalog.sql", "utf8");
    expect(v5).toContain("when cat.id is not null and cat.is_active then 'APPROVED'");
    expect(v5).toContain("security invoker");
  });
  it("nút Chi tiết đứng riêng ở mép phải ô tên, không nằm chung nhóm Sửa / Đề xuất khoa", () => {
    const cat = readFileSync("src/components/technique-catalog-client.tsx", "utf8");
    expect(cat).toContain('<td className="tc-name-col"><div className="tc-name-row">');
    expect(cat).not.toContain('<div className="tc-actions"><button type="button" className="tc-expand"');
    const pc = readFileSync("src/components/practitioner-credentials-client.tsx", "utf8");
    expect(pc).toContain('<div className="tc-name-row">');
    expect(pc).not.toContain('<div className="tc-actions"><button type="button" className="tc-expand"');
  });
  it("nút thao tác trong hàng Danh mục kỹ thuật gọn (32px) và nằm chung một hàng", () => {
    const css = readFileSync("src/app/umc-theme.css", "utf8");
    expect(css).toContain(".workspace-app .technique-catalog .tc-actions .button{height:32px!important");
    expect(css).toContain(".workspace-app .technique-catalog .tc-actions{flex-wrap:nowrap");
  });
  it("danh sách mã có nút +n mã bấm được để xem đủ (không chỉ tooltip)", () => {
    const ui = readFileSync("src/components/technique-tt23-lookup-client.tsx", "utf8");
    expect(ui).toContain('className="tc-more-codes"');
    expect(ui).toContain("setOpen((v) => !v)");
    expect(ui).not.toContain("title={codes.join");
  });
  it("nút thao tác trong bảng toàn app gọn 32px, trừ nút bút chì và nút Chi tiết", () => {
    const css = readFileSync("src/app/umc-theme.css", "utf8");
    expect(css).toContain(".workspace-app main td :is(button,a).button:not(.umc-edit):not(.umc-detail-btn){min-height:32px!important");
  });
  it("tab hiển thị trong thanh tab DMKT", () => {
    expect(readFileSync("src/components/technique-tabs.tsx", "utf8")).toContain("/technique-catalog/tra-cuu-tt23");
  });
});

describe("Danh mục kỹ thuật: bố cục cột tên", () => {
  it("giữ tên kỹ thuật đủ rộng và cho nút Chi tiết xuống hàng, riêng bảng danh mục", () => {
    const cat = readFileSync("src/components/technique-catalog-client.tsx", "utf8");
    const css = readFileSync("src/app/umc-theme.css", "utf8");
    expect(cat).toContain('<table className="tc-catalog-table">');
    expect(cat).toContain('<th className="tc-name-col">Tên kỹ thuật theo TT23</th>');
    expect(cat).toContain('<td className="tc-name-col"><div className="tc-name-row">');
    expect(css).toContain('table.tc-catalog-table:not(.umc-cards) :is(th,td).tc-name-col{min-width:260px!important');
    expect(css).toContain('.tc-catalog-table .tc-name-row{flex-wrap:wrap');
    expect(css).toContain('.tc-catalog-table .tc-name-row>div{flex:1 1 220px');
    expect(css).toContain('.table-wrap:has(>table.tc-catalog-table:not(.umc-cards)){min-width:0;max-width:100%;overflow-x:auto');
    expect(css).toContain('table.tc-catalog-table.umc-cards .tc-name-row>div{flex-basis:100%}');
  });
});

describe("Danh mục kỹ thuật: Khoa được duyệt", () => {
  it("cột khoa đủ rộng, nhãn khoa gọn, căn trái, không ảnh hưởng thẻ mobile", () => {
    const cat = readFileSync("src/components/technique-catalog-client.tsx", "utf8");
    const css = readFileSync("src/app/umc-theme.css", "utf8");
    expect(cat).toContain('<th className="tc-dept-col">Khoa được duyệt</th>');
    expect(cat).toContain('<td className="tc-dept-col"><div className="chip-row tc-approved-departments">');
    expect(css).toContain('table.tc-catalog-table:not(.umc-cards) :is(th,td).tc-dept-col{min-width:196px!important');
    expect(css).toContain('.tc-approved-departments{display:flex;flex-direction:column;align-items:flex-start');
    expect(css).toContain('border-radius:8px;padding:4px 8px;text-align:left;line-height:1.35');
  });
});
