import { NextResponse } from "next/server";
import { clean } from "@/lib/technique-catalog";
import { techniqueApiContext } from "@/lib/technique-catalog-server";
import { TT23_LOOKUP_STATUSES } from "@/lib/technique-tt23-lookup";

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
  let stats: Record<string, number> | undefined;
  if (sp.get("stats") === "1") {
    const s = await ctx.admin.rpc("qlcl_technique_tt23_stats_v1", { p_organization_id: ctx.organizationId, p_appendix: appendix });
    if (s.error) return NextResponse.json({ error: s.error.message }, { status: 400 });
    stats = Object.fromEntries(((s.data ?? []) as any[]).map((r) => [r.lookup_status, Number(r.total)]));
  }
  return NextResponse.json({ ok: true, items: rows.map(({ total_count, ...r }) => r), total: Number(rows[0]?.total_count ?? 0), appendix, page, pageSize: PAGE_SIZE, stats });
}
