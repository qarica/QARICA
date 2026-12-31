import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { importRouteSource } from "./bhyt-import-route-source";

const route = readFileSync("src/app/api/bhyt-review/refund/route.ts", "utf8");
const mig = readFileSync("supabase/migrations/20261218000001_bhyt_refund_decision_v1.sql", "utf8");
const imp = importRouteSource();

describe("luồng duyệt xuất toán cả lô (18/12/2026)", () => {
  it("migration chỉ thêm cột mới, không sửa hay xóa dữ liệu có sẵn", () => {
    expect(mig).toContain("add column if not exists refund_decision text check (refund_decision in ('AGREE', 'DISAGREE'))");
    expect(mig).toContain("add column if not exists refund_approved_at timestamptz");
    expect(mig).not.toMatch(/\b(drop|delete from|truncate|update public\.)/i);
  });
  it("API: quyền quản lý toàn viện, lô của tổ chức, khóa khi đã duyệt, chống duyệt trùng, ghi nhật ký", () => {
    expect(route).toContain('bhytApiContext("bhyt_review.manage")');
    expect(route).toContain("ctx.scope.all");
    expect(route).toContain('.eq("organization_id", ctx.organizationId)');
    expect(route).toContain("decideBlocker(");
    expect(route).toContain("approveBlocker(");
    expect(route).toContain('.is("refund_approved_at", null)');
    for (const a of ["BHYT_REFUND_DECIDE", "BHYT_REFUND_DECIDE_REST", "BHYT_REFUND_APPROVE", "BHYT_REFUND_REOPEN"]) expect(route).toContain(a);
  });
  it("tiền dòng: cột xuất toán của file BHXH trước, không có thì tiền BHYT của dòng", () => {
    expect(imp).toContain("function lineRefundBase");
    expect(imp).toMatch(/refused_amount[\s\S]{0,200}amount_basis/);
  });
  it("dòng file chốt trùng dòng chỉ có cảnh báo dữ liệu (DQ_*) được ghi rõ, không lẫn vào 'không khớp' chung", () => {
    expect(route).toContain("dq_only: true");
    expect(route).toContain("dq_only_count");
    expect(readFileSync("src/components/bhyt-review-client.tsx", "utf8")).toContain("Chỉ có cảnh báo dữ liệu");
  });
});
