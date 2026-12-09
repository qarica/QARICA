import { invalidateTechniqueAggregates } from "@/lib/technique-cache";
import { NextResponse } from "next/server";
import { TECHNIQUE_APPROVAL_SELECT, clean, cleanOrNull } from "@/lib/technique-catalog";
import { techniqueApiContext, techniqueAudit } from "@/lib/technique-catalog-server";

const PAGE_SIZE = 50;

// Danh sách phê duyệt theo khoa/phòng hoặc theo trạng thái (hàng chờ phê duyệt), kèm mã/tên kỹ thuật.
export async function GET(request: Request) {
  const ctx = await techniqueApiContext("technique_catalog.view");
  if (!ctx.ok) return ctx.response;
  const sp = new URL(request.url).searchParams;
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const status = clean(sp.get("status"));
  const departmentId = clean(sp.get("department_id"));
  const q = clean(sp.get("q"));
  let query = ctx.admin
    .from("technique_department_approvals")
    .select(`${TECHNIQUE_APPROVAL_SELECT},technique:technique_catalog_items!inner(code,name,group_name,is_active)`, { count: "exact" })
    .eq("organization_id", ctx.organizationId);
  if (status) query = query.eq("status", status);
  if (departmentId) query = query.eq("department_id", departmentId);
  if (q) {
    const needle = `%${q.replace(/[%_\\,()]/g, " ").trim()}%`;
    query = query.or(`code.ilike.${needle},name.ilike.${needle}`, { referencedTable: "technique_catalog_items" });
  }
  const { data, error, count } = await query.order("proposed_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, approvals: data ?? [], total: count ?? 0, page, pageSize: PAGE_SIZE });
}

// Đề xuất kỹ thuật cho một hoặc nhiều khoa/phòng (xin phê duyệt bổ sung). Chưa có hiệu lực cho đến khi được phê duyệt (PATCH [id]).
export async function POST(request: Request) {
  const ctx = await techniqueApiContext("technique_catalog.manage");
  if (!ctx.ok) return ctx.response;
  const body = await request.json().catch(() => ({}));
  const techniqueId = clean(body.technique_id);
  const departmentIds = Array.from(new Set((Array.isArray(body.department_ids) ? body.department_ids : [body.department_id]).map(clean).filter(Boolean)));
  if (!techniqueId || !departmentIds.length) return NextResponse.json({ error: "Chọn kỹ thuật và ít nhất một khoa/phòng." }, { status: 400 });

  const { data: technique } = await ctx.admin.from("technique_catalog_items").select("id,is_active").eq("id", techniqueId).eq("organization_id", ctx.organizationId).maybeSingle();
  if (!technique) return NextResponse.json({ error: "Không tìm thấy kỹ thuật." }, { status: 404 });
  if (!technique.is_active) return NextResponse.json({ error: "Kỹ thuật đã ngừng sử dụng, không thể đề xuất." }, { status: 400 });
  const { data: departments } = await ctx.admin.from("departments").select("id").in("id", departmentIds).eq("organization_id", ctx.organizationId).eq("is_active", true);
  if ((departments ?? []).length !== departmentIds.length) return NextResponse.json({ error: "Có khoa/phòng không hợp lệ." }, { status: 400 });

  const { data: existing } = await ctx.admin.from("technique_department_approvals").select(TECHNIQUE_APPROVAL_SELECT).eq("technique_id", techniqueId).in("department_id", departmentIds);
  const existingByDept = new Map((existing ?? []).map((a: any) => [a.department_id, a]));
  const note = cleanOrNull(body.note);
  const results: unknown[] = [];
  for (const departmentId of departmentIds) {
    const current = existingByDept.get(departmentId) as { id: string; status: string } | undefined;
    // Đã được duyệt hoặc đang chờ duyệt thì giữ nguyên (không đề xuất lặp, không hạ trạng thái đã duyệt).
    if (current && (current.status === "APPROVED" || current.status === "PROPOSED")) { results.push(current); continue; }
    const payload = { status: "PROPOSED", proposed_by: ctx.user.id, proposed_at: new Date().toISOString(), decided_by: null, decided_at: null, approval_ref: null, effective_date: null, note, updated_at: new Date().toISOString() };
    const query = current
      ? ctx.admin.from("technique_department_approvals").update(payload).eq("id", current.id).eq("organization_id", ctx.organizationId)
      : ctx.admin.from("technique_department_approvals").insert({ ...payload, organization_id: ctx.organizationId, technique_id: techniqueId, department_id: departmentId });
    const { data, error } = await query.select(TECHNIQUE_APPROVAL_SELECT).single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    await techniqueAudit(ctx.admin, ctx.user.id, "technique_department_approvals", data.id, "TECHNIQUE_APPROVAL_PROPOSE", current ?? null, data, "Đề xuất kỹ thuật cho khoa/phòng.");
    results.push(data);
  }
  invalidateTechniqueAggregates(ctx.organizationId);
  return NextResponse.json({ ok: true, approvals: results });
}
