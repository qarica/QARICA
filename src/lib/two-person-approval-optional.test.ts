import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Anh 25/12/2026: "Cho tự duyệt" (phần mềm hiện chỉ 1 người dùng). Quy tắc hai người thành tùy chọn, mặc định tắt.
describe("quy tắc hai người là tùy chọn theo tổ chức, mặc định tắt", () => {
  const mig = readFileSync("supabase/migrations/20261225140000_two_person_approval_optional_v1.sql", "utf8");
  it("thêm cột mặc định false và hàm đọc cờ theo hồ sơ", () => {
    expect(mig).toContain("add column if not exists require_two_person_approval boolean not null default false");
    expect(mig).toContain("create or replace function public.qlcl_two_person_required_for_record(p_record_id uuid)");
    expect(mig).toContain("revoke all on function public.qlcl_two_person_required_for_record(uuid) from public, anon, authenticated");
  });
  it("xác minh việc khắc phục và phần việc khoa chỉ chặn tự xác minh khi cờ bật", () => {
    expect(mig).toContain("and public.qlcl_two_person_required_for_record(v_action.record_id) then");
    expect(mig).toContain("and public.qlcl_two_person_required_for_record((select a.record_id from public.actions a where a.id = v_action_id)) then");
  });
  it("phê duyệt CAPA và giao diện đọc cùng cờ", () => {
    expect(readFileSync("src/app/api/capa/[id]/workflow/route.ts", "utf8")).toContain("&& await twoPersonApprovalRequiredForRecord(recordId)");
    expect(readFileSync("src/components/domain-workflow-panel.tsx", "utf8")).toContain("capaRecord.created_by === user.id && await twoPersonApprovalRequiredForRecord(recordId)");
    expect(readFileSync("src/app/(app)/tasks/[id]/page.tsx", "utf8")).toContain("action.assignee_user_id === user.id && await twoPersonApprovalRequiredForRecord(recordId)");
    expect(readFileSync("src/lib/two-person-approval.ts", "utf8")).toContain('org?.require_two_person_approval === true');
  });
});
