import { NextResponse } from "next/server";
import { callerOrganizationId, requireApiPermission } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { techniqueKey, type HisRecord } from "@/lib/technique-his-lines";

// Mọi route /api/technique-catalog/**: đọc dùng technique_catalog.view, mọi thao tác ghi dùng technique_catalog.manage.
export async function techniqueApiContext(permission: "technique_catalog.view" | "technique_catalog.manage") {
  const auth = await requireApiPermission(permission);
  if (!auth.ok) return { ok: false as const, response: auth.response };
  const admin = createAdminClient();
  const { organizationId, error } = await callerOrganizationId(admin, auth.user.id);
  if (error) return { ok: false as const, response: NextResponse.json({ error: error.message }, { status: 400 }) };
  if (!organizationId) return { ok: false as const, response: NextResponse.json({ error: "Tài khoản chưa gắn tổ chức." }, { status: 400 }) };
  return { ok: true as const, admin, organizationId, user: auth.user };
}

export async function techniqueAudit(admin: ReturnType<typeof createAdminClient>, actorId: string, table: string, rowId: string, action: string, oldValue: unknown, newValue: unknown, reason: string) {
  await admin.from("audit_logs").insert({
    actor_user_id: actorId,
    table_name: table,
    row_id: rowId,
    action_type: action,
    old_value: oldValue ?? null,
    new_value: newValue ?? null,
    reason,
    request_meta: { source: "qlcl-ui" },
  });
}

type Admin = ReturnType<typeof createAdminClient>;
const PAGE = 1000;

/** Toàn bộ dòng HIS của tổ chức (đọc theo trang vì PostgREST trả tối đa 1000 dòng mỗi lần). */
export async function loadHisRecords(admin: Admin, organizationId: string): Promise<{ rows: HisRecord[]; error: string | null }> {
  const rows: HisRecord[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await admin.from("technique_source_records")
      .select("id,code,name,ref_code,price_bhyt,price_fee,department_name,imported_at,updated_at")
      .eq("organization_id", organizationId).eq("source", "HIS").order("id").range(from, from + PAGE - 1);
    if (error) return { rows, error: error.message };
    rows.push(...((data ?? []) as HisRecord[]).map((r) => ({ ...r, price_bhyt: r.price_bhyt === null ? null : Number(r.price_bhyt), price_fee: r.price_fee === null ? null : Number(r.price_fee) })));
    if (!data || data.length < PAGE) break;
  }
  return { rows, error: null };
}

/** Lần nhập file HIS gần nhất (từ nhật ký) và các mã được giữ nguyên ở lần đó. */
export async function loadHisImportState(admin: Admin, organizationId: string): Promise<{ lastImportAt: string | null; keptCodes: Set<string> }> {
  const { data } = await admin.from("audit_logs").select("created_at,new_value")
    .eq("action_type", "TECHNIQUE_SOURCE_IMPORT").eq("row_id", organizationId).eq("new_value->>target", "HIS")
    .order("created_at", { ascending: false }).limit(1);
  const last = (data ?? [])[0] as { created_at: string; new_value: { kept_codes?: unknown } | null } | undefined;
  const kept = Array.isArray(last?.new_value?.kept_codes) ? (last!.new_value!.kept_codes as unknown[]).map((c) => String(c).trim().toLowerCase()) : [];
  return { lastImportAt: last?.created_at ?? null, keptCodes: new Set(kept) };
}

/** Khóa CC.NNNN của các kỹ thuật BYT đã duyệt (phạm vi mà hàm nhập HIS giữ lại). */
export async function loadApprovedKeys(admin: Admin, organizationId: string): Promise<{ keys: Set<string>; error: string | null }> {
  const keys = new Set<string>();
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await admin.from("technique_source_records").select("id,code")
      .eq("organization_id", organizationId).eq("source", "BYT_APPROVED").order("id").range(from, from + PAGE - 1);
    if (error) return { keys, error: error.message };
    for (const r of (data ?? []) as { code: string }[]) keys.add(techniqueKey(r.code));
    if (!data || data.length < PAGE) break;
  }
  return { keys, error: null };
}
