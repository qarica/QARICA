import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

// Đặt phạm vi áp dụng theo tiêu chuẩn cho một đợt (bộ tiêu chí chỉ là mẫu, phạm vi thuộc về đợt).
// Body: { standards: [{ code: "8.6.1" | prefix: "8.6.", applicable: false, reason: "..." }], reason?: string }.
// Chỉ người có criteria.manage; chỉ khi đợt ở Chuẩn bị hoặc Đang thực hiện; Không áp dụng bắt buộc có lý do.
const CODE_RE = /^[A-Za-z0-9][A-Za-z0-9.\-]{0,30}$/;

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  const { data: manage } = await supabase.rpc("has_permission", { p_permission_code: "criteria.manage" });
  if (!manage) return NextResponse.json({ error: "Bạn chưa có quyền đặt phạm vi áp dụng cho đợt đánh giá." }, { status: 403 });

  const { id: recordId } = await params;
  const body: any = await request.json().catch(() => ({}));
  const list = Array.isArray(body.standards) ? body.standards : [];
  if (!list.length || list.length > 300) return NextResponse.json({ error: "Danh sách tiêu chuẩn không hợp lệ." }, { status: 400 });
  const changes: { code: string; prefix: boolean; applicable: boolean; reason: string }[] = [];
  for (const s of list) {
    const prefix = !s?.code && !!s?.prefix;
    const code = String(s?.code || s?.prefix || "").trim();
    const applicable = s?.applicable !== false;
    const reason = String(s?.reason || "").trim().slice(0, 500);
    if (!CODE_RE.test(code)) return NextResponse.json({ error: "Mã tiêu chuẩn không hợp lệ." }, { status: 400 });
    if (!applicable && reason.length < 3) return NextResponse.json({ error: `Tiêu chuẩn ${code}: cần ghi lý do Không áp dụng.` }, { status: 400 });
    changes.push({ code, prefix, applicable, reason });
  }

  const admin: any = createAdminClient();
  const [{ data: profile }, { data: rec }, { data: round }] = await Promise.all([
    admin.from("profiles").select("organization_id").eq("user_id", auth.user.id).eq("is_active", true).maybeSingle(),
    admin.from("records").select("id,organization_id,record_type,lifecycle_status").eq("id", recordId).maybeSingle(),
    admin.from("assessment_rounds").select("id,workflow_status").eq("record_id", recordId).maybeSingle(),
  ]);
  if (!rec || !round || rec.record_type !== "ASSESSMENT" || !profile || rec.organization_id !== profile.organization_id) {
    return NextResponse.json({ error: "Không tìm thấy đợt đánh giá trong phạm vi tổ chức." }, { status: 404 });
  }
  if (rec.lifecycle_status !== "ACTIVE" || !["DRAFT", "IN_PROGRESS"].includes(String(round.workflow_status))) {
    return NextResponse.json({ error: "Chỉ đổi phạm vi khi đợt đang Chuẩn bị hoặc Đang chấm." }, { status: 409 });
  }

  const { data: scope, error: scopeErr } = await admin.from("assessment_round_criteria")
    .select("id,criteria_item_id,criterion_id,applicability_status").eq("assessment_round_id", round.id).limit(10000);
  if (scopeErr) return NextResponse.json({ error: "Không đọc được phạm vi đợt." }, { status: 500 });
  const itemIds = Array.from(new Set((scope ?? []).map((r: any) => r.criteria_item_id || r.criterion_id).filter(Boolean)));
  const stdOf = new Map<string, string>();
  for (let i = 0; i < itemIds.length; i += 500) {
    const { data: items } = await admin.from("criteria_items").select("id,code,standard_code").in("id", itemIds.slice(i, i + 500));
    for (const it of items ?? []) stdOf.set(it.id, String(it.standard_code || it.code || ""));
  }

  let updated = 0;
  const summary: any[] = [];
  for (const c of changes) {
    const rows = (scope ?? []).filter((r: any) => { const sc = stdOf.get(r.criteria_item_id || r.criterion_id) || ""; return c.prefix ? sc.startsWith(c.code) : sc === c.code; });
    const ids = rows.filter((r: any) => (c.applicable ? r.applicability_status === "NOT_APPLICABLE" : true)).map((r: any) => r.id);
    if (!ids.length) continue;
    const patch = c.applicable ? { applicability_status: "APPLICABLE", not_applicable_reason: null } : { applicability_status: "NOT_APPLICABLE", not_applicable_reason: c.reason };
    const { error } = await admin.from("assessment_round_criteria").update(patch).in("id", ids);
    if (error) return NextResponse.json({ error: `Không lưu được phạm vi tiêu chuẩn ${c.code}.` }, { status: 409 });
    updated += ids.length;
    summary.push({ code: c.code, applicable: c.applicable, rows: ids.length, reason: c.applicable ? null : c.reason });
  }
  if (updated) {
    await admin.from("audit_logs").insert({
      actor_user_id: auth.user.id, record_id: recordId, table_name: "assessment_round_criteria", row_id: round.id, action_type: "UPDATE",
      old_value: null, new_value: { applicability: summary }, reason: String(body.reason || "Đặt phạm vi áp dụng theo tiêu chuẩn").slice(0, 500),
      request_meta: { source: "tccs-workspace" },
    });
  }
  return NextResponse.json({ ok: true, updated_count: updated });
}
