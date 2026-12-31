import { NextResponse } from "next/server";
import { applyFindingFilters, clean, vnToday } from "@/lib/bhyt-review";
import { buildReport, insurerCoverage, riskTotals, previousQuarter, type ReportRow } from "@/lib/bhyt-report";
import { bhytApiContext } from "@/lib/bhyt-review-server";

// Báo cáo kết quả rà soát theo quý/khoa. Chỉ đọc (quyền xem), tính từ trạng thái các ca đã ghi trong sổ.
export async function GET(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.view");
  if (!ctx.ok) return ctx.response;
  const src = new URL(request.url).searchParams;
  const read = async (quarter: string) => {
    const sp = new URLSearchParams();
    if (quarter) sp.set("quarter", quarter);
    const dept = clean(src.get("department_id")); if (dept) sp.set("department_id", dept);
    const rows: ReportRow[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await applyFindingFilters(ctx.admin.from("bhyt_review_findings").select("case_ref,status,resolution_note,outcome_status,amount_at_risk,rule_code,department_id,batch_id,refund_decision"), ctx.organizationId, sp, vnToday(), ctx.scope).order("id").range(from, from + 999);
      if (error) throw new Error(error.message);
      rows.push(...((data ?? []) as ReportRow[]));
      if ((data ?? []).length < 1000) break;
    }
    // Lô đã duyệt xuất toán: kết cục lấy theo lựa chọn Đồng ý / Không đồng ý của từng dòng.
    const batchIds = [...new Set(rows.map((r) => (r as ReportRow & { batch_id?: string | null }).batch_id).filter(Boolean))] as string[];
    const approved = new Set<string>();
    for (let i = 0; i < batchIds.length; i += 200) {
      const { data: bs, error: eb } = await ctx.admin.from("bhyt_import_batches").select("id,refund_approved_at").eq("organization_id", ctx.organizationId).in("id", batchIds.slice(i, i + 200));
      if (eb) throw new Error(eb.message);
      for (const b of (bs ?? []) as { id: string; refund_approved_at: string | null }[]) if (b.refund_approved_at) approved.add(b.id);
    }
    for (const r of rows as (ReportRow & { batch_id?: string | null })[]) r.batch_approved = !!r.batch_id && approved.has(r.batch_id);
    return { ...buildReport(rows), risk_totals: riskTotals(rows.map((r) => ({ case_ref: r.case_ref, rule_code: r.rule_code, amount_at_risk: r.amount_at_risk }))), coverage: insurerCoverage(rows.map((r) => ({ case_ref: r.case_ref, rule_code: r.rule_code, amount_at_risk: r.amount_at_risk }))) };
  };
  try {
    const quarter = clean(src.get("quarter"));
    const prev = previousQuarter(quarter);
    const [current, previous] = await Promise.all([read(quarter), prev ? read(prev) : Promise.resolve(null)]);
    return NextResponse.json({ ok: true, quarter: quarter || null, previous_quarter: prev, report: current, previous: previous?.overall ?? null, coverage: current.coverage });
  } catch (e: any) { return NextResponse.json({ error: e.message }, { status: 400 }); }
}
