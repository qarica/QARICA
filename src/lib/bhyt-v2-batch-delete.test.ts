import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// T18 – xóa theo lô: kiểm cấu trúc API (không chạy DB thật).
const src = readFileSync("src/app/api/bhyt-review/batches/route.ts", "utf8");
const del = src.slice(src.indexOf("export async function DELETE"));
describe("T18 – xóa một lô nhập", () => {
  it("cần quyền quản lý + phạm vi toàn viện + gõ đúng tên lô", () => {
    expect(del).toContain('bhytApiContext("bhyt_review.manage")'); expect(del).toContain("ctx.scope.all"); expect(del).toContain("clean(b.confirm) !== String(batch.label)");
  });
  it("mọi truy vấn xóa/đếm đều khóa organization_id và đúng lô; chỉ đụng 2 bảng vận hành", () => {
    const deletes = [...del.matchAll(/from\("([a-z_]+)"\)\.delete\(\)([^;]*);/g)];
    // Xóa nguyên tử: chỉ MỘT câu lệnh xóa dòng lô; phát hiện đi theo ON DELETE CASCADE (không có hai lệnh xóa tách rời).
    expect(deletes.map((m) => m[1]).sort()).toEqual(["bhyt_import_batches"]);
    for (const m of deletes) expect(m[2]).toContain('eq("organization_id", ctx.organizationId)');
    expect(deletes.find((m) => m[1] === "bhyt_import_batches")![2]).toContain('eq("id", id)');
  });
  it("không xóa danh mục dùng chung/cấu hình", () => {
    for (const t of ["bhyt_review_rules", "bhyt_review_rule_settings", "bhyt_department_codes", "bhyt_reference_items", "technique_", "bhyt_vtyt_catalog", "bhyt_review_limits"]) expect(del).not.toContain(t);
  });
  it("ghi nhật ký kiểm toán trước khi xóa", () => { expect(del.indexOf("BHYT_BATCH_DELETE")).toBeLessThan(del.indexOf(".delete()")); });
  it("danh sách lô/nhóm lỗi không còn bị cắt im lặng (limit 300 / 30000)", () => { expect(src).not.toContain(".limit(300)"); expect(src).not.toContain("from < 30000"); });
});

describe("giao diện xóa lô", () => {
  const client = readFileSync("src/components/bhyt-review-client.tsx", "utf8");
  it("nút xóa chỉ hiện khi có quyền quản lý + đã chọn lô, bắt gõ đúng tên lô, gọi DELETE /batches", () => {
    expect(client).toMatch(/!batchFilter \|\| !canManage \? null : <button[^>]*onClick=\{deleteBatch\}/);
    expect(client).toContain('window.prompt(');
    expect(client).toMatch(/call\("\/api\/bhyt-review\/batches", "DELETE", \{ id: b\.id, confirm: typed\.trim\(\) \}\)/);
  });
});
