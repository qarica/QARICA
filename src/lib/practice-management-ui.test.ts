import { readFileSync } from "node:fs";
import { describe,expect,it } from "vitest";
const read=(p:string)=>readFileSync(p,"utf8");
describe("Quản lý hành nghề – bố cục chung",()=>{
  it("cùng tiêu đề và vùng đặt tab sau tiêu đề, kể cả trang chỉ có 2 phần tử",()=>{
    for(const page of ["physician-license","practitioner-credentials"]){
      const s=read(`src/app/(app)/${page}/page.tsx`);
      expect(s).toContain("practice-management-page");
      expect(s).toContain('title="Quản lý hành nghề"');
      expect(s).toContain('icon="badge-check"');
      expect(s.indexOf("<PageHeader")).toBeLessThan(s.indexOf("<NavGroupBar"));
    }
    expect(read("src/components/app-shell.tsx")).toContain('!el.parentElement.classList.contains("practice-management-page")');
  });
  it("cùng KPI, import, toolbar và form modal; giữ nút nghiệp vụ",()=>{
    for(const name of ["physician-license-client","practitioner-credentials-client"]){
      const s=read(`src/components/${name}.tsx`);
      expect(s).toContain("<PracticeManagementStyles");
      expect(s).toContain("<PracticeKpis");
      expect(s).toContain("<PracticeImportPanel");
      expect(s).toContain("<PracticeListToolbar");
      expect(s).toContain('className="modal-head"');
      expect(s).toContain('label: "Thao tác"');
      expect(s).toContain('className="practice-row-actions"');
    }
  });
  it("mobile không để hàng chi tiết và trạng thái rỗng bị ép vào cột nhãn",()=>{
    const s=read("src/components/practice-management-ui.tsx");
    expect(s).toContain("grid-template-columns:minmax(0,1fr)");
    expect(s).toContain("td[data-stt-span]{display:block!important");
    expect(s).toContain(".practice-search input{font-size:16px;height:42px");
    expect(s).toContain(".modal-body .form-grid{grid-template-columns:minmax(0,1fr)!important}");
    expect(s).toContain('td[data-label="Thao tác"]{display:block!important}');
  });
});
