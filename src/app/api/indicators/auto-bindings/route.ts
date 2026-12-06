import { NextResponse } from "next/server";
import { requireApiPermission } from "@/lib/api-auth";
import { AUTO_SOURCES, autoSourceByKey, sourceCompatible } from "@/lib/indicator-auto-sources";
import { createAdminClient } from "@/lib/supabase/admin";

async function orgOf(admin: ReturnType<typeof createAdminClient>, userId: string) {
  const { data } = await admin.from("profiles").select("organization_id").eq("user_id", userId).eq("is_active", true).maybeSingle();
  return data?.organization_id as string | null;
}
// Phân công chỉ số của tổ chức (kèm khoa, loại tính, nguồn tự tính đang gắn) thuộc năm vận hành.
async function loadAssignments(admin: ReturnType<typeof createAdminClient>, organizationId: string, year: number) {
  const { data: defs } = await admin.from("indicator_definitions").select("id,code,name").eq("organization_id", organizationId).limit(2000);
  const defMap = new Map((defs ?? []).map((d: any) => [d.id, d]));
  const { data: versions } = defMap.size ? await admin.from("indicator_definition_versions").select("id,indicator_definition_id,calculation_type,unit").in("indicator_definition_id", [...defMap.keys()]) : { data: [] };
  const verMap = new Map((versions ?? []).map((v: any) => [v.id, v]));
  const { data: assigns } = verMap.size ? await admin.from("indicator_assignments").select("id,indicator_version_id,department_id,work_year,frequency,status").eq("work_year", year).in("indicator_version_id", [...verMap.keys()]) : { data: [] };
  const ids = (assigns ?? []).map((a: any) => a.id);
  const { data: binds } = ids.length ? await admin.from("indicator_auto_bindings").select("indicator_assignment_id,source_key").in("indicator_assignment_id", ids) : { data: [] };
  const bindMap = new Map((binds ?? []).map((b: any) => [b.indicator_assignment_id, b.source_key]));
  const deptIds = [...new Set((assigns ?? []).map((a: any) => a.department_id).filter(Boolean))];
  const { data: depts } = deptIds.length ? await admin.from("departments").select("id,name").in("id", deptIds) : { data: [] };
  const deptMap = new Map((depts ?? []).map((d: any) => [d.id, d.name]));
  return (assigns ?? []).map((a: any) => {
    const v: any = verMap.get(a.indicator_version_id); const d: any = v ? defMap.get(v.indicator_definition_id) : null;
    return { id: a.id, code: d?.code ?? "", name: d?.name ?? "", department: a.department_id ? deptMap.get(a.department_id) ?? "—" : "Toàn viện", calculation_type: v?.calculation_type ?? null, unit: v?.unit ?? null, frequency: a.frequency, status: a.status, source_key: bindMap.get(a.id) ?? null };
  }).sort((x: any, y: any) => x.code.localeCompare(y.code));
}

export async function GET(request: Request) {
  const auth = await requireApiPermission("indicators.view");
  if (!auth.ok) return auth.response;
  const admin = createAdminClient();
  const org = await orgOf(admin, auth.user.id);
  if (!org) return NextResponse.json({ error: "Tài khoản chưa gắn tổ chức." }, { status: 400 });
  const year = Number(new URL(request.url).searchParams.get("work_year")) || Number(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date()).slice(0, 4));
  return NextResponse.json({ ok: true, work_year: year, sources: AUTO_SOURCES.map(({ key, label, description, kind }) => ({ key, label, description, kind })), assignments: await loadAssignments(admin, org, year) });
}

// Gắn / bỏ gắn nguồn tự tính cho một phân công chỉ số (cần quyền quản lý chỉ số).
export async function PUT(request: Request) {
  const auth = await requireApiPermission("indicators.manage");
  if (!auth.ok) return auth.response;
  const admin = createAdminClient();
  const org = await orgOf(admin, auth.user.id);
  if (!org) return NextResponse.json({ error: "Tài khoản chưa gắn tổ chức." }, { status: 400 });
  const body = await request.json().catch(() => ({}));
  const assignmentId = String(body.assignment_id || "");
  const sourceKey = body.source_key ? String(body.source_key) : null;
  const year = Number(body.work_year) || new Date().getFullYear();
  const row = (await loadAssignments(admin, org, year)).find((a: any) => a.id === assignmentId);
  if (!row) return NextResponse.json({ error: "Không tìm thấy phân công chỉ số trong tổ chức/năm này." }, { status: 404 });
  if (!sourceKey) {
    await admin.from("indicator_auto_bindings").delete().eq("indicator_assignment_id", assignmentId);
  } else {
    const source = autoSourceByKey(sourceKey);
    if (!source) return NextResponse.json({ error: "Nguồn tự tính không tồn tại." }, { status: 400 });
    if (!sourceCompatible(source, row.calculation_type)) return NextResponse.json({ error: `Nguồn này không phù hợp cách tính ${row.calculation_type || "của chỉ số"} (chỉ số tỷ lệ cần nguồn dạng tỷ lệ, chỉ số đếm cần nguồn dạng đếm).` }, { status: 400 });
    const { error } = await admin.from("indicator_auto_bindings").upsert({ indicator_assignment_id: assignmentId, source_key: sourceKey, created_by: auth.user.id, updated_at: new Date().toISOString() }, { onConflict: "indicator_assignment_id" });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }
  await admin.from("audit_logs").insert({ actor_user_id: auth.user.id, table_name: "indicator_auto_bindings", row_id: assignmentId, action_type: sourceKey ? "INDICATOR_AUTO_BIND" : "INDICATOR_AUTO_UNBIND", old_value: { source_key: row.source_key }, new_value: { source_key: sourceKey }, reason: "Cấu hình nguồn tự tính chỉ số.", request_meta: { source: "qlcl-ui" } });
  return NextResponse.json({ ok: true });
}
