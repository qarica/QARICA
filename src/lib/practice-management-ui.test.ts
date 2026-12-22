import { readFileSync } from "node:fs";
import { describe,expect,it } from "vitest";
const read=(p:string)=>readFileSync(p,"utf8");
describe("Quản lý hành nghề – bố cục chung",()=>{
  it("một trang hành nghề và bảo toàn đường dẫn đăng ký cũ",()=>{
    const s=read("src/app/(app)/practitioner-credentials/page.tsx");
    expect(s).toContain("practice-management-page");
    expect(s).toContain('title="Quản lý hành nghề"');
    expect(s).toContain('icon="badge-check"');
    expect(s.indexOf("<PageHeader")).toBeLessThan(s.indexOf("<NavGroupBar"));
    expect(read("src/app/(app)/physician-license/page.tsx")).toContain('redirect(`/practitioner-credentials?');
    expect(read("src/components/app-shell.tsx")).toContain('!el.parentElement.classList.contains("practice-management-page")');
  });
  it("giữ ranh giới quyền đọc và quản lý, không đọc dữ liệu cá nhân khi chỉ có quyền đăng ký",()=>{
    const page=read("src/app/(app)/practitioner-credentials/page.tsx");
    expect(page).toContain('if (!canViewCredentials && !canViewRegistration) redirect');
    expect(page).toContain('const credentialsQuery = canViewCredentials ?');
    expect(page).toContain('requirePermission(user, "practitioner_credentials.view")');
    expect(page).toContain('if (!canViewRegistration) return { data: [], error: null }');
    expect(page).toContain('canViewCredentials && hasPermission(user, "practitioner_credentials.manage")');
    expect(page).toContain('canViewRegistration && hasPermission(user, "physician_license.manage")');
    expect(page).toContain('directoryClient.from("practitioner_credentials").select("id,full_name")');
  });
  it("hồ sơ nhân sự là trung tâm; theo dõi lịch sử và bản ghi chưa liên kết không tạo trùng",()=>{
    const client=read("src/components/practitioner-credentials-client.tsx");
    expect(client).toContain('title="Danh sách nhân sự và đăng ký hành nghề"');
    expect(client).toContain('registrationByCredential.get(id)');
    expect(client).toContain('openRegistration(c.id)');
    expect(client).toContain('scope={unlinkedRegistration?null:registrationPanel}');
    expect(client).toContain('onChanged={()=>{setRegistrationPanel(null);router.refresh()}}');
    const registration=read("src/components/physician-license-client.tsx");
    expect(registration).toContain('selectedCredential?.id || credentialId || null');
    expect(registration).toContain('registrations.filter(r => r.credential_id === scope)');
    expect(registration).toContain('useState(!embedded)');
    expect(registration).toContain('disabled={!!selectedCredential}');
  });
  it("một sheet dữ liệu hợp nhất, người dùng xác nhận một lần",()=>{
    const panel=read("src/components/practice-import-panel.tsx");
    expect(panel).toContain('downloadXlsxSheets("mau-quan-ly-hanh-nghe"');
    expect(panel).toContain('name:unified?"Nhân sự hành nghề"');
    expect(panel).toContain('rows:[practiceHeaders(kind)]');
    expect(panel).not.toContain('Nhóm dữ liệu cần nhập');
    expect(read("src/app/api/practice-import/route.ts")).toContain('if(kind==="unified"){const regAuth=await requireApiPermission("physician_license.manage")');
    expect(read("src/components/practitioner-credentials-client.tsx")).toContain("payload.registration=registrationDraft");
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
