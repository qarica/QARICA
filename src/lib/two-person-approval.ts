import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Quy tắc "hai người" (người duyệt/xác minh phải khác người tạo/được giao).
 * Anh Vinh 25/12/2026: "Cho tự duyệt" vì phần mềm hiện chỉ có 1 người dùng.
 * Tắt mặc định; bật lại bằng cột organizations.require_two_person_approval = true
 * khi có thêm người dùng. Áp cho: phê duyệt CAPA, xác minh việc khắc phục.
 */
export async function twoPersonApprovalRequiredForRecord(recordId: string): Promise<boolean> {
  const admin: any = createAdminClient();
  const { data: rec } = await admin.from("records").select("organization_id").eq("id", recordId).maybeSingle();
  if (!rec?.organization_id) return false;
  const { data: org, error } = await admin.from("organizations").select("require_two_person_approval").eq("id", rec.organization_id).maybeSingle();
  if (error) return false;
  return org?.require_two_person_approval === true;
}
