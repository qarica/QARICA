import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { departmentScopeOf } from "./bhyt-scope";

const u = (permissions: string[], scopeTypes: string[] = ["DEPARTMENT"], primaryDepartmentId: string | null = "d1") => ({ permissions, scopeTypes, primaryDepartmentId });

describe("departmentScopeOf", () => {
  it("manage → toàn viện", () => expect(departmentScopeOf(u(["bhyt_review.manage"]), []).all).toBe(true));
  it("scope HOSPITAL → toàn viện", () => expect(departmentScopeOf(u(["bhyt_review.view"], ["HOSPITAL"]), []).all).toBe(true));
  it("khoa → chỉ khoa chính + khoa được gán, không trùng", () => {
    const s = departmentScopeOf(u(["bhyt_review.respond"]), ["d2", "d1"]);
    expect(s.all).toBe(false);
    expect([...s.departmentIds].sort()).toEqual(["d1", "d2"]);
  });
  it("không có khoa → rỗng", () => expect(departmentScopeOf(u(["bhyt_review.respond"], ["DEPARTMENT"], null), []).departmentIds).toEqual([]));
});

describe("route respond", () => {
  const src = readFileSync("src/app/api/bhyt-review/[id]/respond/route.ts", "utf8");
  it("dùng quyền respond, kiểm tra phạm vi khoa + đã gửi, chỉ EXPLAINED/CORRECTED", () => {
    expect(src).toContain('bhytApiContext("bhyt_review.respond")');
    expect(src).toContain("scope.departmentIds.includes");
    expect(src).toContain("sent_at");
    expect(src).toContain('["EXPLAINED", "CORRECTED"]');
    expect(src).not.toContain('"CLOSED"]');
  });
  it("ghi dấu người trả lời và audit", () => {
    expect(src).toContain("responded_by");
    expect(src).toContain("BHYT_REVIEW_RESPOND");
  });
});

describe("giao diện tài khoản khoa", () => {
  const ui = readFileSync("src/components/bhyt-review-client.tsx", "utf8");
  it("chỉ thấy việc của khoa: ẩn tab tra cứu/báo cáo, thư viện chuyên đề, lọc khoa, cột nguồn file, tiền xuất toán", () => {
    expect(ui).toContain("const deptView = !canManage && canRespond");
    // Tài khoản khoa chỉ có hai tab (ca gửi về khoa, số liệu của khoa); không có tab Tra cứu/Báo cáo/Quy tắc của toàn viện.
    expect(ui).toContain("{deptView ? <nav className=\"module-tabs\"");
    expect(ui).toContain("Ca gửi về khoa");
    expect(ui).toContain("Số liệu của khoa");
    expect(ui).not.toContain("<BhytTopicsPanel />"); // chỉ hiện trong tab quản lý, có điều kiện !deptView
    expect(ui).toContain("{tab === \"topics\" && !deptView ? <BhytTopicsPanel defaultOpen /> : null}"); // thư viện chuyên đề là tab riêng, tài khoản khoa không thấy
    expect(ui).toContain("r.source_file && !deptView");
    expect(ui).not.toContain("Việc của khoa");
    // Cấu hình dùng chung (mã khoa, chuẩn XML, lương cơ sở…) là tab Cấu hình riêng, chỉ người quản lý thấy nút và nội dung.
    expect(ui).toContain("{canManage && tab === \"config\" ? (");
    expect(ui).toContain("{canManage ? <button type=\"button\" role=\"tab\" aria-selected={tab === \"config\"}");
    expect(ui).not.toContain("{canManage && tab === \"rules\" ? (");
    expect(ui).toContain("<BhytRulesPanel canManage={canManage} editable />");
  });
});
