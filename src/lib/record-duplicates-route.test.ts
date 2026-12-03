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
});
