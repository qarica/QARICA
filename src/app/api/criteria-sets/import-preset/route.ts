import { NextResponse } from "next/server";
import { callerOrganizationId, requireApiPermission } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { chunk, childRow, loadPresetData, parentRow, presetByKey } from "@/lib/criteria-presets";

export const maxDuration = 60;

// Nhập bộ tiêu chí chuẩn đóng gói sẵn vào tổ chức của người gọi. Ghi = criteria.manage.
export async function POST(request: Request) {
  const auth = await requireApiPermission("criteria.manage");
  if (!auth.ok) return auth.response;
  const body = await request.json().catch(() => ({}));
  const preset = presetByKey(body?.preset);
  if (!preset) return NextResponse.json({ error: "Bộ chuẩn không hợp lệ." }, { status: 400 });

  const admin = createAdminClient();
  const { organizationId, error: orgError } = await callerOrganizationId(admin, auth.user.id);
  if (orgError || !organizationId) return NextResponse.json({ error: "Tài khoản chưa gắn tổ chức." }, { status: 400 });

  const { data: existing } = await admin.from("criteria_sets").select("id").eq("organization_id", organizationId).eq("code", preset.code).maybeSingle();
  const data = await loadPresetData(preset.key);
  if (existing && body?.mode === "enrich") {
    // Bổ sung/sửa phương pháp, minh chứng, mức của tiểu mục đã nhập (không tạo mới, không đổi cấu trúc).
    let updated = 0;
    for (const part of chunk(data.children, 300)) {
      const rows = part.map(c => ({ code: c.code, level: c.level, method: c.method, evidence: c.evidence }));
      const { data: n, error } = await admin.rpc("qlcl_enrich_criteria_items_v1", { p_organization_id: organizationId, p_set_code: preset.code, p_rows: rows });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      updated += Number(n ?? 0);
    }
    await admin.from("audit_logs").insert({
      actor_user_id: auth.user.id, table_name: "criteria_sets", row_id: existing.id, action_type: "CRITERIA_PRESET_ENRICH",
      new_value: { preset: preset.key, code: preset.code, updated }, reason: "Bổ sung phương pháp/minh chứng/mức từ bộ chuẩn đóng gói.", request_meta: { source: "qlcl-ui" },
    });
    return NextResponse.json({ ok: true, mode: "enrich", updated });
  }
  if (existing) return NextResponse.json({ error: `Bộ ${preset.code} đã có trong danh mục của tổ chức.` }, { status: 409 });

  if (data.parents.length !== preset.parent_count || data.children.length !== preset.child_count) {
    return NextResponse.json({ error: "Dữ liệu đóng gói không khớp số lượng kỳ vọng." }, { status: 500 });
  }

  let setId: string | null = null;
  const rollback = async () => {
    if (!setId) return;
    const { data: versions } = await admin.from("criteria_set_versions").select("id").eq("criteria_set_id", setId);
    for (const v of versions ?? []) {
      await admin.from("criteria_items").delete().eq("criteria_version_id", v.id).not("parent_criteria_item_id", "is", null);
      await admin.from("criteria_items").delete().eq("criteria_version_id", v.id);
    }
    await admin.from("criteria_set_versions").delete().eq("criteria_set_id", setId);
    await admin.from("criteria_sets").delete().eq("id", setId);
  };
  const fail = async (message: string) => { await rollback(); return NextResponse.json({ error: message }, { status: 500 }); };

  const { data: set, error: setError } = await admin.from("criteria_sets").insert({
    organization_id: organizationId, code: preset.code, name: preset.name, description: preset.description, is_active: true,
    scoring_model: preset.scoring_model, is_reference: preset.is_reference, source_note: preset.source_note,
  }).select("id").single();
  if (setError || !set) return NextResponse.json({ error: setError?.message || "Không tạo được bộ tiêu chí." }, { status: 500 });
  setId = set.id;

  const { data: version, error: versionError } = await admin.from("criteria_set_versions").insert({
    criteria_set_id: set.id, version_no: 1, status: "PUBLISHED", effective_from: preset.effective_from, published_at: new Date().toISOString(),
  }).select("id").single();
  if (versionError || !version) return fail(versionError?.message || "Không tạo được phiên bản.");

  const idByCode = new Map<string, string>();
  for (const part of chunk(data.parents, 200)) {
    const { data: ins, error } = await admin.from("criteria_items").insert(part.map(p => parentRow(version.id, p))).select("id,code");
    if (error) return fail(error.message);
    for (const r of ins ?? []) idByCode.set(r.code, r.id);
  }
  const parentByCode = new Map(data.parents.map(p => [p.code, p]));
  const { data: deptRows } = await admin.from("departments").select("id,name").eq("organization_id", organizationId);
  const deptIdByName = new Map<string, string>((deptRows ?? []).map((d: any) => [d.name, d.id]));
  for (const part of chunk(data.children, 300)) {
    const rows = part.map(c => childRow(version.id, parentByCode.get(c.parent)!, idByCode.get(c.parent)!, c, deptIdByName));
    const { error } = await admin.from("criteria_items").insert(rows);
    if (error) return fail(error.message);
  }

  const { count } = await admin.from("criteria_items").select("id", { count: "exact", head: true }).eq("criteria_version_id", version.id).eq("item_type", "SUBITEM");
  if (count !== preset.child_count) return fail(`Số tiểu mục sau khi nhập (${count}) không khớp ${preset.child_count}.`);

  await admin.from("audit_logs").insert({
    actor_user_id: auth.user.id, table_name: "criteria_sets", row_id: set.id, action_type: "CRITERIA_PRESET_IMPORT",
    new_value: { preset: preset.key, code: preset.code, parents: preset.parent_count, children: preset.child_count },
    reason: "Nhập bộ tiêu chí chuẩn đóng gói sẵn.", request_meta: { source: "qlcl-ui" },
  });
  return NextResponse.json({ ok: true, id: set.id, code: preset.code, parents: preset.parent_count, children: preset.child_count });
}
