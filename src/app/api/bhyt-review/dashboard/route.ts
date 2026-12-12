import { NextResponse } from "next/server";
import { clean } from "@/lib/bhyt-review";
import { buildDashboard, previousYear, sameQuarterLastYear, type DashBatch, type DashRow } from "@/lib/bhyt-dashboard";
import { bhytApiContext } from "@/lib/bhyt-review-server";

// Dashboard tổng hợp tiền theo kỳ/nhóm lỗi/đối tượng/khoa/bác sĩ (kèm so sánh cùng kỳ năm trước). Chỉ đọc; chỉ người xem toàn viện.
export async function GET(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.view");
  if (!ctx.ok) return ctx.response;
  if (!ctx.scope.all) return NextResponse.json({ error: "Chỉ người xem toàn viện được xem tổng hợp theo bác sĩ." }, { status: 403 });
  const sp = new URL(request.url).searchParams;
  const quarter = /^\d{4}-Q[1-4]$/.test(clean(sp.get("quarter"))) ? clean(sp.get("quarter")) : "";
  const year = quarter ? quarter.slice(0, 4) : /^\d{4}$/.test(clean(sp.get("year"))) ? clean(sp.get("year")) : String(new Date().getFullYear());
  const { data: bs, error: be } = await ctx.admin.from("bhyt_import_batches").select("id,kind,period,object_type,rows_checked,created_at").eq("organization_id", ctx.organizationId);
  if (be) return NextResponse.json({ error: be.message }, { status: 400 });
  const batches = new Map(((bs ?? []) as DashBatch[]).map((b) => [b.id, b]));
  const rows: DashRow[] = [];
  for (let from = 0; from < 60000; from += 1000) {
    const { data, error } = await ctx.admin.from("bhyt_review_findings").select("batch_id,case_ref,rule_code,item_code,review_date,result_date,ordering_staff_code,ordering_practitioner_id,department_id,amount_at_risk,status").eq("organization_id", ctx.organizationId).not("batch_id", "is", null).order("id").range(from, from + 999);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    rows.push(...((data ?? []) as DashRow[]));
    if ((data ?? []).length < 1000) break;
  }
  const current = buildDashboard(rows, batches, quarter ? { quarter } : { year });
  const prevKey = quarter ? sameQuarterLastYear(quarter) : previousYear(year);
  const previous = prevKey ? buildDashboard(rows, batches, quarter ? { quarter: prevKey } : { year: prevKey }) : null;
  const ids = [...new Set(current.by_doctor.map((d) => d.practitioner_id).filter(Boolean) as string[])];
  const people: Record<string, string> = {};
  if (ids.length) { const { data } = await ctx.admin.from("practitioner_credentials").select("id,full_name").eq("organization_id", ctx.organizationId).in("id", ids); for (const p of (data ?? []) as any[]) people[p.id] = p.full_name; }
  return NextResponse.json({ ok: true, year, quarter: quarter || null, previous_key: prevKey || null, current, previous, people });
}
