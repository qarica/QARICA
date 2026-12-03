import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(p, "utf8");

describe("EMR: gán nhanh đơn vị phụ trách trên danh sách cảnh báo", () => {
  const ui = read("src/components/emr-command-center.tsx");
  it("chỉ hiện cho người có emr.manage và chỉ ở mục NO_OWNER; dùng PATCH items/[id] với owner_department_id", () => {
    expect(read("src/app/(app)/emr/page.tsx")).toContain('canManage={hasPermission(user, "emr.manage")}');
    expect(ui).toContain('canManage&&x.reasons.includes("NO_OWNER")');
    expect(ui).toContain('method:"PATCH"');
    expect(ui).toContain("body:JSON.stringify({owner_department_id:dep})");
  });
  it("không đụng điều kiện Go-live gate (không gửi status/evidence_url/verified_at)", () => {
    const fn = ui.slice(ui.indexOf("function QuickAssign"), ui.indexOf("export function EmrCommandCenter"));
    expect(fn).not.toMatch(/status|evidence_url|verified_at|is_go_live_gate/);
  });
  it("API PATCH vẫn kiểm emr.manage + đơn vị thuộc tổ chức và đang hoạt động", () => {
    const api = read("src/app/api/emr/items/[id]/route.ts");
    expect(api).toContain('requireApiPermission("emr.manage")');
    expect(api).toContain('.eq("organization_id",organizationId).eq("is_active",true)');
  });
  it("CSS có tiền tố .emr-command (không dùng styled-jsx cho helper)", () => {
    expect(ui).toContain(".emr-command .quick-assign{");
    expect(ui).not.toContain("<style jsx");
  });
});

describe("EMR: dòng cảnh báo có gán nhanh giữ cùng bố cục với dòng thường", () => {
  it("CSS của liên kết trong .action-with-fix dùng chung với .action-list>a", () => {
    const ui = readFileSync("src/components/emr-command-center.tsx", "utf8");
    expect(ui).toContain(".emr-command .action-list>a,.emr-command .action-with-fix>a,.emr-command .zero-action{display:grid");
    expect(ui).toContain(".emr-command .action-list>a>b,.emr-command .action-with-fix>a>b{");
  });
});
