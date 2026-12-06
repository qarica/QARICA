import { NextResponse } from "next/server";
import { techniqueApiContext } from "@/lib/technique-catalog-server";

const PAGE_SIZE = 20;

// Độ phủ QTKT/phác đồ: kỹ thuật đã duyệt cho khoa và số đã có văn bản hiệu lực (PUBLISHED) trong Kiểm soát tài liệu; kèm danh sách còn thiếu.
export async function GET(request: Request) {
  const ctx = await techniqueApiContext("technique_catalog.view");
  if (!ctx.ok) return ctx.response;
  const page = Math.max(1, Number(new URL(request.url).searchParams.get("page")) || 1);
  const [summary, gaps] = await Promise.all([
    ctx.admin.rpc("qlcl_technique_qtkt_summary_v1", { p_organization_id: ctx.organizationId }),
    ctx.admin.rpc("qlcl_technique_qtkt_gaps_v1", { p_organization_id: ctx.organizationId, p_limit: PAGE_SIZE, p_offset: (page - 1) * PAGE_SIZE }),
  ]);
  if (summary.error) return NextResponse.json({ error: summary.error.message }, { status: 400 });
  if (gaps.error) return NextResponse.json({ error: gaps.error.message }, { status: 400 });
  const s = summary.data as { approved: number; covered: number };
  const g = gaps.data as { total: number; rows: unknown[] };
  return NextResponse.json({ ok: true, approved: s.approved, covered: s.covered, gaps: g.rows, total: g.total, page, pageSize: PAGE_SIZE });
}
