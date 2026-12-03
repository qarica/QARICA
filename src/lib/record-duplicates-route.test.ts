import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("/api/records/duplicates (chỉ đọc, theo quyền xem hiện có)", () => {
  const src = readFileSync("src/app/api/records/duplicates/route.ts", "utf8");
  it("yêu cầu đăng nhập và lọc theo quyền xem loại hồ sơ", () => {
    expect(src).toContain("requireApiContext()");
    expect(src).toContain("canViewRecordType(auth.context.user, type)");
  });
  it("dùng client người dùng (RLS), không dùng admin client và không ghi dữ liệu", () => {
    expect(src).not.toContain("createAdminClient");
    expect(src).not.toMatch(/\.(insert|update|upsert|delete|rpc)\(/);
    expect(src).not.toContain("export async function POST");
  });
  it("loại hồ sơ mở rộng (cải tiến, cảnh báo an toàn, chỉ đạo, báo cáo) đều có bảng quyền xem riêng", () => {
    const perms = readFileSync("src/lib/record-view-permissions.ts", "utf8");
    for (const t of ["IMPROVEMENT_PROJECT", "IMPROVEMENT_PROPOSAL", "SAFETY_ALERT", "DIRECTIVE", "REPORT"]) {
      expect(src).toContain(`"${t}"`);
      expect(perms).toContain(`${t}:`);
    }
  });
  it("form tạo Finding từ Audit và form tạo chung đều gắn DuplicateHint, không chặn lưu", () => {
    const audit = readFileSync("src/components/audit-workflow-client.tsx", "utf8");
    expect(audit).toContain('<DuplicateHint type="FINDING"');
    const create = readFileSync("src/components/domain-create-client.tsx", "utf8");
    for (const t of ["IMPROVEMENT_PROJECT", "SAFETY_ALERT", "DIRECTIVE", "REPORT"]) expect(create).toContain(`${t}:"/`);
    expect(readFileSync("src/components/duplicate-hint.tsx", "utf8")).not.toContain("disabled");
  });
});
