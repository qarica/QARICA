import { fetchAllRows } from "@/lib/bhyt-async";
import { NextResponse } from "next/server";
import { clean } from "@/lib/bhyt-review";
import { buildDashboard, deadlineSummary, previousYear, sourceGroupOf, type SourceGroup, sameQuarterLastYear, type DashBatch, type DashRow } from "@/lib/bhyt-dashboard";
import { bhytApiContext } from "@/lib/bhyt-review-server";

// Dashboard tổng hợp tiền theo kỳ/nhóm lỗi/đối tượng/khoa/bác sĩ (kèm so sánh cùng kỳ năm trước). Chỉ đọc theo phạm vi được cấp.
export async function GET(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.view");
  if (!ctx.ok) return ctx.response;
  // Tài khoản khoa: chỉ số liệu chính thức của khoa mình, chỉ các ca đã gửi về khoa; không có tự kiểm tra, BHXH gửi trước, theo bác sĩ hay khoa khác.
  const restricted = !ctx.scope.all;
  if (restricted && !ctx.scope.departmentIds.length) return NextResponse.json({ error: "Tài khoản chưa gắn khoa nên chưa có số liệu để xem." }, { status: 403 });
  const sp = new URL(request.url).searchParams;
  const quarter = /^\d{4}-Q[1-4]$/.test(clean(sp.get("quarter"))) ? clean(sp.get("quarter")) : "";
  const year = quarter ? quarter.slice(0, 4) : /^\d{4}$/.test(clean(sp.get("year"))) ? clean(sp.get("year")) : String(new Date().getFullYear());
  const SOURCES: SourceGroup[] = ["self_audit", "pre_notice", "post_audit", "thematic_inspection"];
  const sources: SourceGroup[] = restricted ? ["post_audit", "thematic_inspection"] : clean(sp.get("source")).split(",").filter((x): x is SourceGroup => (SOURCES as string[]).includes(x));
  const department = restricted ? "" : /^[0-9a-f-]{36}$/i.test(clean(sp.get("department"))) ? clean(sp.get("department")) : "";
  const soonDays = Math.min(30, Math.max(1, Math.floor(Number(sp.get("soon_days"))) || 3));
  let batches: Map<string, DashBatch>;
  let scoped: DashRow[];
  try {
    const metadata = await fetchAllRows<DashBatch>("lô nhập", (from, to) =>
      ctx.admin.from("bhyt_import_batches").select("id,kind,period,object_type,rows_checked,created_at,refund_approved_at")
        .eq("organization_id", ctx.organizationId).order("id").range(from, to));
    batches = new Map(metadata.map((b) => [b.id, b]));
    scoped = await fetchAllRows<DashRow>("phát hiện BHYT", (from, to) => {
      const query = ctx.admin.from("bhyt_review_findings").select("cost_type,batch_id,case_ref,rule_code,item_code,review_date,result_date,ordering_staff_code,ordering_practitioner_id,department_id,amount_at_risk,status,resolution_note,outcome_status,sent_at,due_date,id,line_id,line_amount,refund_decision")
        .eq("organization_id", ctx.organizationId).not("batch_id", "is", null);
      if (restricted) query.in("department_id", ctx.scope.departmentIds).not("sent_at", "is", null);
      else if (department) query.eq("department_id", department);
      return query.order("id").range(from, to);
    });
  } catch {
    return NextResponse.json({ error: "Không tải được đầy đủ dữ liệu thống kê BHYT." }, { status: 503 });
  }
  // Kiểm tra lại phạm vi trước khi tổng hợp, kể cả khi nguồn trả thừa dòng.
  if (restricted) scoped = scoped.filter((r) => !!r.sent_at && !!r.department_id && ctx.scope.departmentIds.includes(r.department_id));
  const srcOpt = sources.length ? { sources } : {};
  const current = buildDashboard(scoped, batches, { ...(quarter ? { quarter } : { year }), ...srcOpt });
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
  const deadlines = deadlineSummary(scoped.filter((r) => { const b = r.batch_id ? batches.get(r.batch_id) : undefined; return !!b && b.kind !== "SELF_CHECK" && b.kind !== "PRE_NOTICE" && (!sources.length || sources.includes(sourceGroupOf(b.kind))); }), today, soonDays);
  // Xu hướng theo quý của năm đang xem: tiền chính thức tách sau giám định / chuyên đề-thanh tra, kèm tỷ lệ lỗi tự kiểm tra.
  const trend = quarter ? [] : ["Q1", "Q2", "Q3", "Q4"].map((q) => { const d = buildDashboard(scoped, batches, { quarter: `${year}-${q}`, ...srcOpt }); return { key: q, post_audit: d.official.post_audit.amount, thematic_inspection: d.official.thematic_inspection.amount, self_rate: d.self_audit.rate }; });
  const prevKey = quarter ? sameQuarterLastYear(quarter) : previousYear(year);
  const previous = prevKey ? buildDashboard(scoped, batches, { ...(quarter ? { quarter: prevKey } : { year: prevKey }), ...srcOpt }) : null;
  if (restricted) {
    current.by_doctor = [];
    if (previous) previous.by_doctor = [];
  }
  const ids = [...new Set(current.by_doctor.map((d) => d.practitioner_id).filter(Boolean) as string[])];
  const people: Record<string, string> = {};
  if (ids.length) { const { data } = await ctx.admin.from("practitioner_credentials").select("id,full_name").eq("organization_id", ctx.organizationId).in("id", ids); for (const p of (data ?? []) as any[]) people[p.id] = p.full_name; }
  return NextResponse.json({ ok: true, year, quarter: quarter || null, previous_key: prevKey || null, current, previous, people, trend, deadlines, restricted, filters: { sources, department: department || null } });
}
