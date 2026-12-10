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
