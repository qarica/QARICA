import { invalidateTechniqueAggregates } from "@/lib/technique-cache";
import { NextResponse } from "next/server";
import { TECHNIQUE_APPROVAL_SELECT, TECHNIQUE_CLASSES, TECHNIQUE_CLASS_NONE, TECHNIQUE_ITEM_SELECT, TT23_STATUSES, clean, cleanOrNull } from "@/lib/technique-catalog";
import { techniqueApiContext, techniqueAudit } from "@/lib/technique-catalog-server";
import { loadTechniqueIcd } from "@/lib/technique-icd-server";
import { matchDvktPayConditions } from "@/lib/bhyt-pay-conditions";
import { toDvktPayView } from "@/lib/bhyt-pay-conditions-meta";
import { loadCompanionVtyt } from "@/lib/bhyt-vtyt-companions-server";
import { icdHintsForTech } from "@/lib/bhyt-icd-guidance";
import { vnToday } from "@/lib/bhyt-review";

const PAGE_SIZE = 50;
const like = (value: string) => `%${value.replace(/[%_\\,()]/g, " ").trim()}%`;

// Danh mục có thể hàng nghìn kỹ thuật: lọc và phân trang ở máy chủ (q, group, tt23_status, class, active, page).
export async function GET(request: Request) {
  const ctx = await techniqueApiContext("technique_catalog.view");
  if (!ctx.ok) return ctx.response;
  const sp = new URL(request.url).searchParams;
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const q = clean(sp.get("q"));
  const group = clean(sp.get("group"));
  const tt23 = clean(sp.get("tt23_status"));
  const cls = clean(sp.get("class"));
  let query = ctx.admin.from("technique_catalog_items").select(TECHNIQUE_ITEM_SELECT, { count: "exact" }).eq("organization_id", ctx.organizationId);
  if (q) query = query.or(`code.ilike.${like(q)},name.ilike.${like(q)},tt23_code.ilike.${like(q)}`);
  if (group) query = query.eq("group_name", group);
  if (tt23 && (TT23_STATUSES as readonly string[]).includes(tt23)) query = query.eq("tt23_status", tt23);
  if (cls === TECHNIQUE_CLASS_NONE) query = query.is("technique_class", null);
  else if ((TECHNIQUE_CLASSES as readonly string[]).includes(cls)) query = query.eq("technique_class", cls);
  if (sp.get("active") !== "all") query = query.eq("is_active", true);
  const { data, error, count } = await query.order("code", { ascending: true }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  const ids = (data ?? []).map((i: any) => i.id);
  const approvalsRes = ids.length ? await ctx.admin.from("technique_department_approvals").select(TECHNIQUE_APPROVAL_SELECT).in("technique_id", ids) : { data: [] as any[] };
  // Mã tương đương + giá BHYT/viện phí cho đúng các dòng của trang hiện tại (một lần gọi cho cả lô).
  const lookupRes = (data ?? []).length ? await ctx.admin.rpc("qlcl_technique_lookup_v1", { p_organization_id: ctx.organizationId, p_codes: (data ?? []).map((i: any) => i.code) }) : { data: [] as any[], error: null };
  const lookup = new Map(((lookupRes.data ?? []) as any[]).map((l) => [String(l.code).toLowerCase(), l]));
  // ICD chỉ định / chống chỉ định theo quy tắc BHYT (cùng nguồn với Tra cứu nhanh của Rà soát chi phí BHYT).
  const icdMap = await loadTechniqueIcd(ctx.admin, ctx.organizationId, (data ?? []).map((i: any) => { const l = lookup.get(String(i.code).toLowerCase()); return { key: i.id, codes: [l?.equiv_code, l?.his_code].filter(Boolean).map(String), names: [i.name, l?.pl1_name].filter(Boolean).map(String) }; }), new Map((data ?? []).map((i: any) => [i.id, String(i.code)] as [string, string])));
  // VTYT thanh toán riêng đi kèm (danh mục thầu ghi mã kỹ thuật), cho phiếu điều kiện thanh toán ở phần Chi tiết.
  const companionsOf = await loadCompanionVtyt(ctx.admin, ctx.organizationId, (data ?? []).map((i: any) => { const l = lookup.get(String(i.code).toLowerCase()); return { key: i.id, codes: [i.code, l?.equiv_code, l?.his_code].filter(Boolean).map(String) }; }), vnToday()).catch(() => new Map());
  // Mã tương đương bắt buộc ghi mã máy trên XML3 (cùng danh sách với Tra cứu của Rà soát chi phí BHYT).
  const eqCodes = [...new Set([...lookup.values()].map((l: any) => l?.equiv_code).filter(Boolean).map(String))];
  const reqRes = eqCodes.length ? await ctx.admin.from("bhyt_reference_items").select("code").eq("organization_id", ctx.organizationId).eq("kind", "EQUIP_REQUIRED").in("code", eqCodes) : { data: [] as any[] };
  const deviceSet = new Set(((reqRes.data ?? []) as any[]).map((r) => String(r.code)));
  const items = (data ?? []).map((i: any) => {
    const l = lookup.get(String(i.code).toLowerCase());
    return { ...i, icd: icdMap.get(i.id) ?? null, companions: companionsOf.get(i.id) ?? [], ...(() => { const pc = toDvktPayView(matchDvktPayConditions([i.name, l?.pl1_name, l?.pl2_name, l?.his_name], i.code)); return { pay_conditions: pc, icd_hints: icdHintsForTech([i.name, l?.pl1_name, l?.pl2_name, l?.his_name], pc) }; })(), equiv_code: l?.equiv_code ?? null, needs_device: !!(l?.equiv_code && deviceSet.has(String(l.equiv_code))), equiv_count: l?.equiv_count ?? 0, price_bhyt: l?.price_bhyt ?? null, nq_price_min: l?.nq_price_min ?? null, nq_price_max: l?.nq_price_max ?? null, nq_price_count: l?.nq_price_count ?? 0, his_code: l?.his_code ?? null, his_name: l?.his_name ?? null, pl1_name: l?.pl1_name ?? null, pl2_code: l?.pl2_code ?? null, pl2_name: l?.pl2_name ?? null, pl2_count: l?.pl2_count ?? 0 };
  });
  return NextResponse.json({ ok: true, items, approvals: approvalsRes.data ?? [], total: count ?? 0, page, pageSize: PAGE_SIZE });
}

export async function POST(request: Request) {
  const ctx = await techniqueApiContext("technique_catalog.manage");
  if (!ctx.ok) return ctx.response;
  const body = await request.json().catch(() => ({}));
  const code = clean(body.code);
  const name = clean(body.name);
  if (!code || !name) return NextResponse.json({ error: "Mã và tên kỹ thuật là bắt buộc." }, { status: 400 });
  if (code.length > 60 || name.length > 500) return NextResponse.json({ error: "Mã tối đa 60 ký tự, tên tối đa 500 ký tự." }, { status: 400 });

  const { data: dup } = await ctx.admin.from("technique_catalog_items").select("id").eq("organization_id", ctx.organizationId).ilike("code", code.replace(/[%_]/g, "\\$&")).limit(1).maybeSingle();
  if (dup) return NextResponse.json({ error: `Mã kỹ thuật "${code}" đã có trong danh mục.` }, { status: 409 });

  const tt23Code = cleanOrNull(body.tt23_code);
  const { data, error } = await ctx.admin
    .from("technique_catalog_items")
    .insert({
      organization_id: ctx.organizationId,
      code,
      name,
      group_name: cleanOrNull(body.group_name),
      technique_class: cleanOrNull(body.technique_class),
      tt23_code: tt23Code,
      // Có mã Phụ lục 2 nghĩa là đã được chuyển đổi.
      tt23_status: tt23Code ? "CONVERTED" : "NOT_CONVERTED",
      note: cleanOrNull(body.note),
      created_by: ctx.user.id,
      updated_by: ctx.user.id,
    })
    .select(TECHNIQUE_ITEM_SELECT)
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await techniqueAudit(ctx.admin, ctx.user.id, "technique_catalog_items", data.id, "TECHNIQUE_CREATE", null, data, "Thêm kỹ thuật vào danh mục.");
  invalidateTechniqueAggregates(ctx.organizationId);
  return NextResponse.json({ ok: true, item: data });
}
