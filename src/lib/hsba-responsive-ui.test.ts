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
  it("prioritizes workbook import and preserves its visible labels", () => {
    const checklist = read("src/components/hsba-checklist-client.tsx");
    const importer = read("src/components/hsba-checklist-import-client.tsx");
    expect(checklist.indexOf("Import bảng kiểm từ Excel")).toBeLessThan(checklist.indexOf('className="hsba-tpl-grid"'));
    expect(importer).toContain("hsba-excel-label");
    expect(importer).toContain("inline-check hsba-inline-check");
    expect(css).toContain(".hsba-excel-label.umc-xlsx{width:auto!important");
  });
  it("uses the shared header, KPI cards and checkbox style on morbidity reports", () => {
    const morbidity = read("src/components/hsba-morbidity-client.tsx");
    expect(morbidity).toContain('<PageHeader title="Mô hình bệnh tật"');
    expect(morbidity).toContain('<KpiCard');
    expect(morbidity).toContain("inline-check hsba-inline-check");
    expect(css).toContain(".hsba-inline-check input[type=checkbox]{width:20px;height:20px");
  });
});
