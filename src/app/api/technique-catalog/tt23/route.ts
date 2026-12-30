import { NextResponse } from "next/server";
import { clean } from "@/lib/technique-catalog";
import { techniqueApiContext } from "@/lib/technique-catalog-server";
import { TT23_LOOKUP_STATUSES } from "@/lib/technique-tt23-lookup";
import { loadTechniqueIcd } from "@/lib/technique-icd-server";
import { matchDvktPayConditions } from "@/lib/bhyt-pay-conditions";
import { toDvktPayView } from "@/lib/bhyt-pay-conditions-meta";
import { splitCodes } from "@/lib/technique-icd";

const PAGE_SIZE = 50;

// Tra cứu bộ DMKT đầy đủ theo TT23 (Phụ lục 1): chỉ đọc → technique_catalog.view.
export async function GET(request: Request) {
  const ctx = await techniqueApiContext("technique_catalog.view");
  if (!ctx.ok) return ctx.response;
  const sp = new URL(request.url).searchParams;
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const status = clean(sp.get("status"));
  const appendix = sp.get("appendix") === "2" ? 2 : 1;
  const { data, error } = await ctx.admin.rpc("qlcl_technique_tt23_lookup_v1", {
    p_organization_id: ctx.organizationId,
    p_appendix: appendix,
    p_q: clean(sp.get("q")) || null,
    p_chapter: clean(sp.get("chapter")) || null,
    p_status: (TT23_LOOKUP_STATUSES as readonly string[]).includes(status) ? status : null,
    p_limit: PAGE_SIZE,
    p_offset: (page - 1) * PAGE_SIZE,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  const rows = (data ?? []) as any[];
  if (appendix === 1 && rows.length) {
    const reverse = await ctx.admin.rpc("qarica_tt23_reverse_codes_v1", { ids: rows.map(r => r.ref_id) });
    if (reverse.error) return NextResponse.json({error: "Không đọc được ánh xạ PL2."}, {status: 400});
    const codes = new Map<string,string>();
    for (const entry of reverse.data ?? []) codes.set(entry.ref_id,entry.pl2_codes);
    for (const row of rows) row.pl2_codes = codes.get(row.ref_id) ?? null;
  }
  // ICD chỉ định / chống chỉ định theo quy tắc BHYT của bệnh viện cho các mã trên trang này.
  if (rows.length) {
    const icd = await loadTechniqueIcd(ctx.admin, ctx.organizationId, rows.map((r) => ({ key: String(r.ref_id), codes: [...splitCodes(r.equiv_codes), ...splitCodes(r.shared_codes)], names: [String(r.name ?? "")] })), new Map(rows.map((r) => [String(r.ref_id), String(appendix === 1 ? r.code : (splitCodes(r.pl1_codes)[0] ?? ""))] as [string, string])));
    for (const row of rows) row.icd = icd.get(String(row.ref_id)) ?? null;
    // Điều kiện thanh toán Danh mục 1, 2 TT 35/2016 (sửa bởi TT 39/2024), ghép theo tên; chương lấy từ mã PL1.
    for (const row of rows) row.pay_conditions = toDvktPayView(matchDvktPayConditions([String(row.name ?? "")], appendix === 1 ? String(row.code ?? "") : (splitCodes(row.pl1_codes)[0] ?? "")));
  }
  let stats: Record<string, number> | undefined;
  if (sp.get("stats") === "1") {
    const s = await ctx.admin.rpc("qlcl_technique_tt23_stats_v1", { p_organization_id: ctx.organizationId, p_appendix: appendix });
    if (s.error) return NextResponse.json({ error: s.error.message }, { status: 400 });
    stats = Object.fromEntries(((s.data ?? []) as any[]).map((r) => [r.lookup_status, Number(r.total)]));
  }
  return NextResponse.json({ ok: true, items: rows.map(({ total_count, ...r }) => r), total: Number(rows[0]?.total_count ?? 0), appendix, page, pageSize: PAGE_SIZE, stats });
}
