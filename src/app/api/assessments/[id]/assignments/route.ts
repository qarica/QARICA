import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { rpcErrorMessage } from "@/lib/rpc-compat";

const ASSIGN_RPC = "qlcl_assign_round_departments_v1";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Phân công khoa/phòng theo đợt (bộ tiêu chí chỉ là mẫu). Body: { assignments:[{key, lead_department_id, support_department_ids}], reason }.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  const { data: manage } = await supabase.rpc("has_permission", { p_permission_code: "criteria.manage" });
  if (!manage) return NextResponse.json({ error: "Bạn chưa có quyền phân công khoa/phòng cho đợt đánh giá." }, { status: 403 });

  const { id: recordId } = await params;
  const body: any = await request.json().catch(() => ({}));
  const list = Array.isArray(body.assignments) ? body.assignments : [];
  const reason = String(body.reason || "").trim();
  if (!list.length || list.length > 500) return NextResponse.json({ error: "Danh sách phân công không hợp lệ." }, { status: 400 });
  const assignments: any[] = [];
  for (const a of list) {
    const key = String(a?.key || "").trim();
    const lead = a?.lead_department_id ? String(a.lead_department_id) : "";
    const support = Array.isArray(a?.support_department_ids) ? a.support_department_ids.map(String) : [];
    if (!key || (lead && !UUID_RE.test(lead)) || support.some((s: string) => !UUID_RE.test(s))) {
      return NextResponse.json({ error: "Dòng phân công không hợp lệ." }, { status: 400 });
    }
    assignments.push({ key, lead_department_id: lead || null, support_department_ids: support });
  }

  const admin: any = createAdminClient();
  const { data: round } = await admin.from("assessment_rounds").select("id").eq("record_id", recordId).maybeSingle();
  if (!round) return NextResponse.json({ error: "Không tìm thấy dữ liệu đợt đánh giá." }, { status: 404 });

  const { data, error } = await admin.rpc(ASSIGN_RPC, {
    p_actor_user_id: auth.user.id, p_assessment_round_id: round.id, p_assignments: assignments, p_reason: reason || null,
  });
  if (error) return NextResponse.json({ error: rpcErrorMessage(error, "Không thể lưu phân công khoa/phòng.") }, { status: 409 });
  return NextResponse.json({ ok: true, updated_count: Number(data?.updated_count ?? 0) });
}
