import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { NOTE_TEMPLATES, applyFindingFilters, validateStatusChange } from "./bhyt-review";
import { importRouteSource } from "./bhyt-import-route-source";

// Bộ lọc giả ghi lại các lệnh gọi để kiểm tra mà không cần database.
function fakeQb() { const calls: [string, ...unknown[]][] = []; const qb: any = new Proxy({}, { get: (_, name: string) => (...a: unknown[]) => { calls.push([name, ...a]); return qb; } }); return { qb, calls }; }
const run = (qs: string) => { const f = fakeQb(); applyFindingFilters(f.qb, "org1", new URLSearchParams(qs), "2026-12-10"); return f.calls; };

describe("bộ lọc dùng chung cho danh sách, hàng loạt và xuất file", () => {
  it("luôn khóa theo tổ chức; mặc định không lọc trạng thái khác", () => { expect(run("")[0]).toEqual(["eq", "organization_id", "org1"]); });
  it("NOT_CLOSED loại ca đã đóng", () => expect(run("status=NOT_CLOSED")).toContainEqual(["neq", "status", "CLOSED"]));
  it("quá hạn = còn Mới phát hiện, có hạn và hạn < hôm nay", () => {
    const c = run("overdue=1");
    expect(c).toContainEqual(["eq", "status", "OPEN"]); expect(c).toContainEqual(["lt", "due_date", "2026-12-10"]);
  });
  it("đã gửi / chưa gửi khoa", () => { expect(run("sent=1")).toContainEqual(["not", "sent_at", "is", null]); expect(run("sent=0")).toContainEqual(["is", "sent_at", null]); });
  it("BHXH nêu lọc theo mã quy tắc BHXH_", () => expect(run("origin=INSURER")).toContainEqual(["like", "rule_code", "BHXH\\_%"]));
});

describe("gửi khoa và thao tác hàng loạt", () => {
  const bulk = readFileSync("src/app/api/bhyt-review/bulk/route.ts", "utf8");
  it("chỉ quyền quản lý; mặc định xem trước, không ghi", () => {
    expect(bulk).toContain('bhytApiContext("bhyt_review.manage")'); expect(bulk).toContain("body.dry !== false");
  });
  it("không đụng ca đã đóng và có trần số ca một lần", () => {
    expect(bulk).toContain('neq("status", "CLOSED")'); expect(bulk).toContain("MAX_ROWS");
  });
  it("đóng/xuất toán/điều chỉnh hàng loạt vẫn bắt buộc ghi chú như xử lý từng ca", () => { expect(validateStatusChange("OPEN", "CLOSED", null)).not.toBeNull(); expect(bulk).toContain("validateStatusChange"); });
  it("xuất file chỉ quyền xem, trả .xlsx thật (ô ghi dạng chữ/số nên không bị hiểu là công thức)", () => {
    const exp = readFileSync("src/app/api/bhyt-review/export/route.ts", "utf8");
    expect(exp).toContain('bhytApiContext("bhyt_review.view")'); expect(exp).not.toMatch(/\.(insert|update|delete)\(/); expect(exp).toContain("xlsxResponse"); expect(exp).not.toContain("text/csv");
  });
  // Luồng xuất toán 18/12/2026: quản lý không ghi giải trình/trạng thái trên phần mềm nữa; mẫu ghi chú chỉ còn ở hộp trả lời của khoa.
  it("mẫu ghi chú không rỗng và nối vào hộp trả lời của khoa", () => {
    expect(NOTE_TEMPLATES.length).toBeGreaterThan(3);
    const ui = readFileSync("src/components/bhyt-review-client.tsx", "utf8");
    expect(ui.match(/NOTE_TEMPLATES\.map/g)?.length).toBe(1); expect(ui).toContain("/api/bhyt-review/bulk"); expect(ui).not.toContain("Việc hôm nay");
  });
});

describe("nguồn file tải lên", () => {
  it("UI gửi tên file; API ghi vào ca (cả file HIS lẫn file BHXH báo lỗi); bảng, CSV và tìm kiếm có cột nguồn", () => {
    const ui = readFileSync("src/components/bhyt-review-client.tsx", "utf8");
    expect(ui.match(/file_name/g)?.length).toBeGreaterThanOrEqual(1); expect(ui).toContain("Nguồn: ${r.source_file}");
    const api = importRouteSource();
    expect(api.match(/source_file: sourceFile/g)?.length).toBe(2);
    expect(readFileSync("src/app/api/bhyt-review/export/route.ts", "utf8")).toContain("source_file");
    expect(readFileSync("src/lib/bhyt-review.ts", "utf8")).toContain("source_file.ilike");
  });
});

describe("gán khoa cho ca chưa có khoa", () => {
  it("lọc khoa = NONE lấy ca chưa gắn khoa; lọc khoa thường vẫn so bằng", () => {
    expect(run("department_id=NONE")).toContainEqual(["is", "department_id", null]);
    expect(run("department_id=abc")).toContainEqual(["eq", "department_id", "abc"]);
  });
  it("hàng loạt ASSIGN_DEPARTMENT: chỉ ca chưa có khoa, kiểm tra khoa thuộc tổ chức, không ghi đè khi cập nhật, có audit kèm danh sách ca", () => {
    const bulk = readFileSync("src/app/api/bhyt-review/bulk/route.ts", "utf8");
    expect(bulk).toContain('action === "ASSIGN_DEPARTMENT") qb = qb.is("department_id", null)');
    expect(bulk).toContain('.eq("organization_id", ctx.organizationId).eq("is_active", true)');
    const sql = readFileSync("supabase/migrations/20261214000005_bhyt_bulk_apply.sql", "utf8");
    expect(sql).toContain("p_action <> 'ASSIGN_DEPARTMENT' or f.department_id is null");
    expect(sql).toContain("f.organization_id = p_organization_id and f.updated_at = x.updated_at");
    expect(bulk).toContain("BHYT_REVIEW_BULK_ASSIGN_DEPT"); expect(bulk).toContain("finding_ids: ids");
  });
});
