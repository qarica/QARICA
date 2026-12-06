import { NextResponse } from "next/server";
import { requireApiPermission } from "@/lib/api-auth";
import { autoSourceByKey } from "@/lib/indicator-auto-sources";
import { createAdminClient } from "@/lib/supabase/admin";

const WORKFLOW_RPC = "qlcl_indicator_measurement_transition_v1";

// Tự điền tử số/mẫu số cho các kỳ đo NHÁP/TRẢ LẠI của chỉ số đã gắn nguồn tự tính. Chỉ lưu nháp qua RPC hiện có: không tự gửi, không tự xác minh.
export async function POST(request: Request) {
  const auth = await requireApiPermission("indicators.enter");
  if (!auth.ok) return auth.response;
  const admin = createAdminClient();
  const { data: caller } = await admin.from("profiles").select("organization_id").eq("user_id", auth.user.id).eq("is_active", true).maybeSingle();
  const org = caller?.organization_id as string | undefined;
  if (!org) return NextResponse.json({ error: "Tài khoản chưa gắn tổ chức." }, { status: 400 });
  const body = await request.json().catch(() => ({}));
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
  const year = Number(body.work_year) || Number(today.slice(0, 4));

  const { data: defs } = await admin.from("indicator_definitions").select("id,code,name").eq("organization_id", org).limit(2000);
  const defMap = new Map((defs ?? []).map((d: any) => [d.id, d]));
  const { data: versions } = defMap.size ? await admin.from("indicator_definition_versions").select("id,indicator_definition_id").in("indicator_definition_id", [...defMap.keys()]) : { data: [] };
  const verMap = new Map((versions ?? []).map((v: any) => [v.id, v]));
  const { data: assigns } = verMap.size ? await admin.from("indicator_assignments").select("id,indicator_version_id,department_id").eq("work_year", year).eq("status", "ACTIVE").in("indicator_version_id", [...verMap.keys()]) : { data: [] };
  const assignMap = new Map((assigns ?? []).map((a: any) => [a.id, a]));
  const { data: binds } = assignMap.size ? await admin.from("indicator_auto_bindings").select("indicator_assignment_id,source_key").in("indicator_assignment_id", [...assignMap.keys()]) : { data: [] };
  if (!binds?.length) return NextResponse.json({ ok: true, computed: 0, skipped: 0, errors: 0, items: [], message: "Chưa có chỉ số nào gắn nguồn tự tính." });
  const bindMap = new Map(binds.map((b: any) => [b.indicator_assignment_id, b.source_key]));
  const { data: ms } = await admin.from("indicator_measurements").select("id,record_id,indicator_assignment_id,period_start,period_end,workflow_status").in("indicator_assignment_id", [...bindMap.keys()]).in("workflow_status", ["DRAFT", "RETURNED"]).lte("period_start", today).limit(1000);

  const items: { code: string; period: string; status: "computed" | "skipped" | "error"; detail: string }[] = [];
  for (const m of (ms ?? []) as any[]) {
    const a: any = assignMap.get(m.indicator_assignment_id);
    const d: any = defMap.get((verMap.get(a.indicator_version_id) as any).indicator_definition_id);
    const label = { code: d.code || d.name, period: `${m.period_start} → ${m.period_end}` };
    const source = autoSourceByKey(String(bindMap.get(m.indicator_assignment_id)));
    if (!source) { items.push({ ...label, status: "error", detail: "Nguồn tự tính không còn tồn tại." }); continue; }
    try {
      const r = await source.compute({ admin, organizationId: org, departmentId: a.department_id ?? null, period: { start: m.period_start, end: m.period_end } });
      if ("skip" in r) { items.push({ ...label, status: "skipped", detail: r.skip }); continue; }
      const { error } = await admin.rpc(WORKFLOW_RPC, { p_record_id: m.record_id, p_actor_user_id: auth.user.id, p_action: "SAVE", p_numerator: r.numerator, p_denominator: r.denominator, p_raw: null, p_comment: `Tự tính từ dữ liệu QARICA: ${source.label}`, p_at: new Date().toISOString() });
      if (error) { items.push({ ...label, status: "error", detail: error.message }); continue; }
      await admin.from("indicator_measurements").update({ source_mode: "QARICA_AUTO" }).eq("id", m.id);
      await admin.from("audit_logs").insert({ actor_user_id: auth.user.id, record_id: m.record_id, table_name: "indicator_measurements", row_id: m.id, action_type: "INDICATOR_AUTO_COMPUTE", new_value: { source_key: source.key, numerator: r.numerator, denominator: r.denominator }, request_meta: { source: "qlcl-ui", automation: "indicator-auto-v1" } });
      items.push({ ...label, status: "computed", detail: r.denominator === null ? String(r.numerator) : `${r.numerator}/${r.denominator}` });
    } catch (e: any) { items.push({ ...label, status: "error", detail: e.message }); }
  }
  const count = (s: string) => items.filter((i) => i.status === s).length;
  return NextResponse.json({ ok: true, computed: count("computed"), skipped: count("skipped"), errors: count("error"), items });
}
