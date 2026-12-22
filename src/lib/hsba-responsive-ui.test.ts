import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
const read = (path: string) => readFileSync(path, "utf8");
const css = read("src/app/umc-theme.css");
describe("Audit lâm sàng UMC responsive UI", () => {
  it("uses two overview columns and a compact mobile tab layout", () => {
    expect(css).toContain(".hsba-today-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))");
    expect(css).toContain(".hsba-today-grid{grid-template-columns:1fr}");
    expect(css).toContain(".hsba-audit-page>.module-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))");
  });
  it("keeps the clinical meetings mobile search compact after the desktop flex rule", () => {
    const desktop = ".toolbar .search-box{flex:1 1 280px;max-width:420px}";
    const mobile = ".clinical-meetings .toolbar .search-box{flex:0 0 auto;width:100%;max-width:100%;height:44px;min-height:44px;box-sizing:border-box}";
    expect(css).toContain(desktop);
    expect(css).toContain("@media(max-width:760px){\n  .workspace-app " + mobile);
    expect(css.indexOf(mobile)).toBeGreaterThan(css.indexOf(desktop));
    expect(read("src/components/clinical-meetings-client.tsx")).toContain('className="search-box"');
  });
  it("prioritizes workbook import and preserves its visible labels", () => {
    const checklist = read("src/components/hsba-checklist-client.tsx");
    const importer = read("src/components/hsba-checklist-import-client.tsx");
    expect(checklist.indexOf("Import bảng kiểm từ Excel")).toBeLessThan(checklist.indexOf('className="hsba-tpl-grid"'));
    expect(importer).toContain("hsba-excel-label");
    expect(importer).toContain("inline-check hsba-inline-check");
    expect(css).toContain(".hsba-excel-label.umc-xlsx{width:auto!important");
  });
  it("uses checklist list rows and keeps status badges at intrinsic height", () => {
    expect(css).toContain(".hsba-tpl-grid{display:grid;grid-template-columns:minmax(0,1fr);");
    expect(css).toContain(".hsba-tpl-card{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,auto);align-items:center;");
    expect(css).toContain(".hsba-tpl-card{grid-template-columns:minmax(0,1fr);gap:8px;");
    expect(css).toContain(".hsba-tpl-meta{display:flex;align-items:center;");
    expect(css).toContain(".hsba-tpl-meta>.status-badge{align-self:center;align-items:center;flex:0 0 auto;max-width:100%;height:auto;");
    expect(css).toContain(".hsba-tpl-info{display:grid;gap:4px;min-width:0;overflow-wrap:anywhere}");
    expect(read("src/components/hsba-checklist-client.tsx")).toContain('className="hsba-tpl-info"');
  });
  it("uses one scoped typography scale across checklist names, metadata, statuses and controls", () => {
    expect(read("src/components/hsba-checklist-client.tsx")).toContain('className="panel hsba-checklist-manager"');
    expect(css).toContain(".hsba-checklist-manager{--hsba-text-size:14px;--hsba-meta-size:13px;");
    expect(css).toContain(".hsba-checklist-manager .status-badge{font-size:var(--hsba-meta-size)!important;");
    expect(css).toContain(".hsba-checklist-manager :is(.hsba-items-table,.hsba-import-form table) td{font-size:var(--hsba-text-size);");
    expect(css).toContain(".hsba-checklist-manager .hsba-tpl-card{font:inherit}");
  });
  it("uses the shared header, KPI cards and checkbox style on morbidity reports", () => {
    const morbidity = read("src/components/hsba-morbidity-client.tsx");
    expect(morbidity).toContain('<PageHeader title="Mô hình bệnh tật"');
    expect(morbidity).toContain('<KpiCard');
    expect(morbidity).toContain("inline-check hsba-inline-check");
    expect(css).toContain(".hsba-inline-check input[type=checkbox]{width:20px;height:20px");
  });
});
