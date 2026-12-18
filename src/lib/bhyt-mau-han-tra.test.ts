import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const ui = readFileSync("src/components/bhyt-review-client.tsx", "utf8");
const api = readFileSync("src/app/api/bhyt-review/explain-templates/route.ts", "utf8");
const batches = readFileSync("src/app/api/bhyt-review/batches/route.ts", "utf8");
const mig = readFileSync("supabase/migrations/20261217000003_bhyt_explain_templates_due_v1.sql", "utf8");

describe("câu mẫu trên máy chủ và hạn trả BHXH theo lô", () => {
  it("migration chỉ thêm bảng/cột mới, bảng mẫu chỉ truy cập qua API", () => {
    expect(mig).toContain("add column if not exists response_due_date date");
    expect(mig).toContain("create table if not exists public.bhyt_explain_templates");
    expect(mig).toContain("create policy bhyt_api_only on public.bhyt_explain_templates as restrictive");
    expect(mig).not.toMatch(/\b(drop table|delete from|truncate|update public\.)/i);
  });

  it("API câu mẫu: theo tổ chức, quyền quản lý mới được ghi/xóa; chưa có bảng thì báo để dùng tạm trình duyệt", () => {
    expect(api).toContain('.eq("organization_id", ctx.organizationId)');
    expect(api).toContain('bhytApiContext("bhyt_review.manage")');
    expect(api).toContain("available: false");
    // Từ 18/12/2026 màn rà soát không dùng câu mẫu nữa (giải trình ở Excel bên ngoài); API giữ nguyên cho dữ liệu đã lưu.
    expect(ui).not.toContain("explain-templates");
  });

  it("hạn trả: không tự đặt ngày; bảng lô xuất toán xếp lô chưa duyệt, hạn gần nhất trước", () => {
    expect(batches).toContain('b.response_due_date === null || b.response_due_date === "" ? null');
    expect(batches).toContain('open_line_count');
    expect(ui).toContain("Lô xuất toán");
    expect(ui).toContain("Chưa đặt hạn");
    expect(ui).toContain("batchHasRefund(b.kind) && b.finding_count > 0");
  });
});
