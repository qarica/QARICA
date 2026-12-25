import { riskTotals } from "@/lib/bhyt-report";
import { groupByLine, sortLineGroups } from "@/lib/bhyt-line-groups";
import { NextResponse } from "next/server";
import { FINDING_SELECT, applyFindingFilters, vnToday, ISSUE_TYPES, RISK_LEVELS, clean, cleanOrNull, isDate, statusSourceOf } from "@/lib/bhyt-review";
import { bhytApiContext, bhytAudit } from "@/lib/bhyt-review-server";
import { matchTender, summarizeTender } from "@/lib/bhyt-vtyt-tender";
import { CATALOG_SELECT, catalogToTenderItem } from "@/lib/bhyt-vtyt-catalog";

const PAGE_SIZE = 50;

// Danh sách ca nghi sai lệch BHYT + tổng quan (chưa xử lý, nguy cơ cao, tiền nguy cơ, theo loại và theo khoa).
export async function GET(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.view");
  if (!ctx.ok) return ctx.response;
  const sp = new URL(request.url).searchParams;
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const todayStr = vnToday();
  const applyFilters = (qb: any) => applyFindingFilters(qb, ctx.organizationId, sp, todayStr, ctx.scope);
  // Lựa chọn xuất toán của dòng và tiền của dòng (refund_decision, line_amount) chỉ có sau migration 20261218000001; chưa có → bỏ hai cột.
  const hasRefundCols = !(await ctx.admin.from("bhyt_review_findings").select("refund_decision,line_amount").limit(1)).error;
  const ROW_SELECT = FINDING_SELECT + ",source,rule_code,item_code,item_name,cost_type,line_id,created_at" + (hasRefundCols ? ",refund_decision,line_amount" : "");
  if (!hasRefundCols && sp.get("refund")) return NextResponse.json({ error: "Cần cập nhật cơ sở dữ liệu cho luồng xuất toán trước khi lọc theo lựa chọn xuất toán." }, { status: 400 });
  // Xem theo một lô (file): đúng thứ tự dòng như file gốc; các trường hợp khác: mới nhất trước.
  const inBatch = /^[0-9a-f-]{36}$/i.test((sp.get("batch_id") ?? "").trim());
  // view=line (mặc định): mỗi dòng file gốc là MỘT dòng trên sổ, gom mọi phát hiện của dòng đó; view=finding: mỗi phát hiện một dòng như trước.
  const lineView = sp.get("view") !== "finding";
  let data: any[] | null = null, count: number | null = null;
  if (!lineView) {
    const query = applyFilters(ctx.admin.from("bhyt_review_findings").select(ROW_SELECT, { count: "exact" }));
    const ordered = inBatch ? query.order("source_row_no", { ascending: true, nullsFirst: false }).order("created_at", { ascending: true }) : query.order("review_date", { ascending: false }).order("created_at", { ascending: false });
    const res = await ordered.order("id").range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
    if (res.error) return NextResponse.json({ error: res.error.message }, { status: 400 });
    data = res.data; count = res.count;
  }
  // Tổng số ca/tiền nguy cơ theo đúng bộ lọc hiện tại và theo khoa (đọc đủ các trang).
  const byDept = new Map<string, { count: number; amount: number }>();
  let totalAmount = 0, totalCount = 0; const allRows: { case_ref: string | null; rule_code: string | null; amount_at_risk: number | null }[] = [];
  const keyRows: any[] = [];
  for (let from = 0; ; from += 1000) {
    const { data: part, error: e2 } = await applyFilters(ctx.admin.from("bhyt_review_findings").select("department_id,amount_at_risk,case_ref,rule_code,id,batch_id,line_id,item_code,review_date,source_row_no,created_at")).order("id").range(from, from + 999);
    if (e2) return NextResponse.json({ error: e2.message }, { status: 400 });
    for (const r of (part ?? []) as any[]) { const k = r.department_id ?? ""; const e = byDept.get(k) ?? { count: 0, amount: 0 }; e.count++; e.amount += r.amount_at_risk ?? 0; byDept.set(k, e); allRows.push({ case_ref: r.case_ref ?? null, rule_code: r.rule_code ?? null, amount_at_risk: r.amount_at_risk ?? null }); totalAmount += r.amount_at_risk ?? 0; totalCount++; keyRows.push(r); }
    if ((part ?? []).length < 1000) break;
  }
  // Theo dòng: gom toàn bộ tập đang lọc theo dòng file gốc, xếp thứ tự, cắt trang theo DÒNG rồi mới đọc đủ nội dung các phát hiện của trang.
  const lineGroups = sortLineGroups(groupByLine(keyRows), inBatch);
  if (lineView) {
    const pageGroups = lineGroups.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    const pageIds = pageGroups.flatMap((g) => g.rows.map((r) => r.id as string));
    const full = new Map<string, any>();
    for (let i = 0; i < pageIds.length; i += 200) {
      const { data: part, error: e4 } = await ctx.admin.from("bhyt_review_findings").select(ROW_SELECT).eq("organization_id", ctx.organizationId).in("id", pageIds.slice(i, i + 200));
      if (e4) return NextResponse.json({ error: e4.message }, { status: 400 });
      for (const r of (part ?? []) as any[]) full.set(r.id, r);
    }
    data = pageIds.map((id) => full.get(id)).filter(Boolean);
    count = lineGroups.length;
  }
  const filteredTotals = { count: totalCount, lines: lineGroups.length, amount: totalAmount, ...(() => { const t = riskTotals(allRows); return { overlap_amount: t.overlap_amount, amount_distinct: t.amount_distinct, overlap_cases: t.overlap_cases }; })(), by_department: [...byDept.entries()].map(([department_id, v]) => ({ department_id: department_id || null, ...v })).sort((x, y) => y.amount - x.amount) };
  // "Việc hôm nay": đếm nhanh các nhóm việc cần người xử lý (mỗi nhóm bấm vào là lọc đúng nhóm đó).
  const countWhere = async (build: (qb: any) => any) => { const { count: c } = await build(applyFindingFilters(ctx.admin.from("bhyt_review_findings").select("id", { count: "exact", head: true }), ctx.organizationId, new URLSearchParams(), todayStr, ctx.scope)); return c ?? 0; };
  const [tInsurer, tHigh, tExplained, tNew, tOverdue] = await Promise.all([
    countWhere((qb: any) => qb.eq("status", "OPEN").like("rule_code", "BHXH\\_%")),
    countWhere((qb: any) => qb.eq("status", "OPEN").eq("risk_level", "HIGH")),
    countWhere((qb: any) => qb.eq("status", "EXPLAINED")),
    countWhere((qb: any) => qb.neq("status", "CLOSED").gte("created_at", new Date(Date.now() - 7 * 86400_000).toISOString())),
    countWhere((qb: any) => qb.eq("status", "OPEN").not("due_date", "is", null).lt("due_date", todayStr)),
  ]);
  const today = { insurer_open: tInsurer, high_open: tHigh, explained: tExplained, new_7d: tNew, overdue: tOverdue };
  // Toàn viện dùng RPC tổng hợp; người xem theo khoa chỉ được số của ca đã gửi về khoa mình (tính tại đây, không dùng số toàn viện).
  let summary: { data: any; error: { message: string } | null };
  if (ctx.scope.all) summary = await ctx.admin.rpc("qlcl_bhyt_review_summary_v1", { p_organization_id: ctx.organizationId });
  else {
    let open = 0, highOpen = 0, amountOpen = 0, amountRejected = 0;
    // Giống RPC toàn viện: lô "Bệnh viện tự kiểm tra" và "BHXH gửi trước" không cộng vào tiền.
    const rowsForSummary: any[] = [];
    for (let from = 0; ; from += 1000) {
      const { data: part, error: e3 } = await applyFindingFilters(ctx.admin.from("bhyt_review_findings").select("status,risk_level,amount_at_risk,batch_id"), ctx.organizationId, new URLSearchParams(), todayStr, ctx.scope).order("id").range(from, from + 999);
      if (e3) return NextResponse.json({ error: e3.message }, { status: 400 });
      rowsForSummary.push(...((part ?? []) as any[]));
      if ((part ?? []).length < 1000) break;
    }
    const noMoneyBatch = new Set<string>();
    const batchIds = [...new Set(rowsForSummary.map((r) => r.batch_id).filter(Boolean))] as string[];
    for (let i = 0; i < batchIds.length; i += 200) {
      const { data: bs, error: eb } = await ctx.admin.from("bhyt_import_batches").select("id,kind").eq("organization_id", ctx.organizationId).in("id", batchIds.slice(i, i + 200));
      if (eb) return NextResponse.json({ error: eb.message }, { status: 400 });
      for (const b of (bs ?? []) as any[]) if (b.kind === "SELF_CHECK" || b.kind === "PRE_NOTICE") noMoneyBatch.add(b.id);
    }
    for (const r of rowsForSummary) {
      if (r.status === "OPEN") { open++; if (r.risk_level === "HIGH") highOpen++; }
      const countsMoney = !(r.batch_id && noMoneyBatch.has(r.batch_id));
      if (countsMoney && (r.status === "OPEN" || r.status === "EXPLAINED")) amountOpen += r.amount_at_risk ?? 0;
      if (countsMoney && r.status === "REJECTED") amountRejected += r.amount_at_risk ?? 0;
    }
    summary = { data: { open, high_open: highOpen, amount_open: amountOpen, amount_rejected: amountRejected, by_issue: null, by_department: null }, error: null };
  }
  if (summary.error) return NextResponse.json({ error: summary.error.message }, { status: 400 });
  // Truy người chỉ định: tên theo hồ sơ hành nghề (khi khớp số CCHN) và thống kê theo người chỉ định.
  const byStaff = ctx.scope.all ? await ctx.admin.rpc("qlcl_bhyt_review_by_staff_v1", { p_organization_id: ctx.organizationId, p_limit: 15 }) : { data: [] as any[] };
  const ids = new Set<string>();
  for (const f of (data ?? []) as any[]) { if (f.ordering_practitioner_id) ids.add(f.ordering_practitioner_id); if (f.performing_practitioner_id) ids.add(f.performing_practitioner_id); }
  for (const r of ((byStaff.data ?? []) as any[])) if (r.practitioner_id) ids.add(r.practitioner_id);
  const people: Record<string, { full_name: string; department_id: string | null }> = {};
  if (ids.size) {
    const { data: pcs } = await ctx.admin.from("practitioner_credentials").select("id,full_name,department_id").eq("organization_id", ctx.organizationId).in("id", [...ids]);
    for (const p of (pcs ?? []) as any[]) people[p.id] = { full_name: p.full_name, department_id: p.department_id };
  }
  // Thông tin thầu của vật tư (chỉ người xem toàn viện): đối chiếu theo mã + ngày y lệnh của ca; không tự kết luận sai sót.
  let findings: any[] = (data ?? []) as any[];
  if (!ctx.scope.all) {
    // Chỉ trả loại trạng thái cần cho giao diện, không trả tên tệp nguồn cho khoa.
    const batchIds = [...new Set(findings.map(f => f.batch_id).filter(Boolean))];
    const kinds = new Map<string, string>();
    if (batchIds.length) {
      const { data: batches, error: batchError } = await ctx.admin.from("bhyt_import_batches")
        .select("id,kind").eq("organization_id", ctx.organizationId).in("id", batchIds);
      if (batchError) return NextResponse.json({ error: "Không tải được nguồn ca." }, { status: 503 });
      for (const b of batches ?? []) kinds.set(b.id, b.kind);
      if (batchIds.some(id => !kinds.get(id))) return NextResponse.json({ error: "Chưa xác minh được nguồn ca." }, { status: 503 });
    }
    findings = findings.map(f => ({ ...f, source_file: null, status_source: statusSourceOf(kinds.get(f.batch_id)) }));
  }
  if (ctx.scope.all) {
    const codes = [...new Set(findings.map((f) => String(f.item_code ?? "").trim()).filter(Boolean))];
    if (codes.length) {
      const { data: tRows } = await ctx.admin.from("bhyt_vtyt_catalog").select(CATALOG_SELECT).eq("organization_id", ctx.organizationId).in("ma_vat_tu", codes);
      if ((tRows ?? []).length) {
        findings = findings.map((f) => {
          const m = f.item_code ? matchTender(((tRows ?? []) as any[]).map(catalogToTenderItem), String(f.item_code), f.review_date ?? null) : null;
          if (!m?.found) return f;
          return { ...f, tender: { ...summarizeTender(m.matches[0], f.review_date ?? todayStr), outside_validity: m.outside_validity, multiple_prices: m.multiple_prices, match_count: m.matches.length } };
        });
      }
    }
  }
  return NextResponse.json({ ok: true, findings, total: count ?? 0, view: lineView ? "line" : "finding", filtered: filteredTotals, page, pageSize: PAGE_SIZE, summary: summary.data, scope: { all: ctx.scope.all }, today, by_staff: byStaff.data ?? [], people });
}

// Ghi nhận tay một ca nghi sai lệch (khi rà soát trực tiếp trên HIS).
export async function POST(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.manage");
  if (!ctx.ok) return ctx.response;
  const body = await request.json().catch(() => ({}));
  const caseRef = clean(body.case_ref);
  const description = clean(body.description);
  if (!caseRef) return NextResponse.json({ error: "Nhập mã ca/mã HSBA (không ghi họ tên người bệnh)." }, { status: 400 });
  if (!description) return NextResponse.json({ error: "Mô tả sai lệch." }, { status: 400 });
  if (!(ISSUE_TYPES as readonly string[]).includes(body.issue_type)) return NextResponse.json({ error: "Loại sai lệch không hợp lệ." }, { status: 400 });
  const risk = body.risk_level ?? "MEDIUM";
  if (!(RISK_LEVELS as readonly string[]).includes(risk)) return NextResponse.json({ error: "Mức nguy cơ không hợp lệ." }, { status: 400 });
  if (!isDate(body.review_date)) return NextResponse.json({ error: "Chọn ngày rà soát." }, { status: 400 });
  const amount = body.amount_at_risk === null || body.amount_at_risk === undefined || body.amount_at_risk === "" ? null : Number(body.amount_at_risk);
  if (amount !== null && (!Number.isFinite(amount) || amount < 0)) return NextResponse.json({ error: "Số tiền không hợp lệ." }, { status: 400 });
  const staffCode = cleanOrNull(body.ordering_staff_code);
  let practitionerId: string | null = cleanOrNull(body.ordering_practitioner_id);
  if (practitionerId) { const { data: pc } = await ctx.admin.from("practitioner_credentials").select("id").eq("id", practitionerId).eq("organization_id", ctx.organizationId).maybeSingle(); if (!pc) return NextResponse.json({ error: "Người chỉ định không hợp lệ." }, { status: 400 }); }
  if (!practitionerId && staffCode) { const { data: pcs } = await ctx.admin.from("practitioner_credentials").select("id").eq("organization_id", ctx.organizationId).ilike("license_number", staffCode).limit(2); if (pcs?.length === 1) practitionerId = pcs[0].id; }
  const departmentId = cleanOrNull(body.department_id);
  if (departmentId) { const { data: d } = await ctx.admin.from("departments").select("id").eq("id", departmentId).eq("organization_id", ctx.organizationId).maybeSingle(); if (!d) return NextResponse.json({ error: "Khoa/phòng không hợp lệ." }, { status: 400 }); }
  const { data, error } = await ctx.admin.from("bhyt_review_findings").insert({ organization_id: ctx.organizationId, review_date: body.review_date, department_id: departmentId, case_ref: caseRef, issue_type: body.issue_type, risk_level: risk, amount_at_risk: amount === null ? null : Math.round(amount), description, item_code: cleanOrNull(body.item_code), ordering_staff_code: staffCode, ordering_practitioner_id: practitionerId, created_by: ctx.user.id, updated_by: ctx.user.id }).select(FINDING_SELECT).single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await bhytAudit(ctx.admin, ctx.user.id, data.id, "BHYT_REVIEW_CREATE", null, data, "Ghi nhận ca nghi sai lệch BHYT.");
  return NextResponse.json({ ok: true, finding: data });
}
