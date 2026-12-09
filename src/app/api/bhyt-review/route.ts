import { NextResponse } from "next/server";
import { FINDING_SELECT, ISSUE_TYPES, RISK_LEVELS, clean, cleanOrNull, isDate } from "@/lib/bhyt-review";
import { bhytApiContext, bhytAudit } from "@/lib/bhyt-review-server";

const PAGE_SIZE = 25; // số nhóm (người bệnh) mỗi trang
const MAX_ROWS = 5000; // số ca tối đa đem đi gộp theo người bệnh (đủ cho một đợt giám định)

// Danh sách ca nghi sai lệch BHYT + tổng quan (chưa xử lý, nguy cơ cao, tiền nguy cơ, theo loại và theo khoa).
export async function GET(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.view");
  if (!ctx.ok) return ctx.response;
  const sp = new URL(request.url).searchParams;
  const page = Math.max(1, Number(sp.get("page")) || 1);
  let query = ctx.admin.from("bhyt_review_findings").select(FINDING_SELECT + ",source,rule_code,item_code,item_name", { count: "exact" }).eq("organization_id", ctx.organizationId);
  for (const [param, col] of [["status", "status"], ["issue_type", "issue_type"], ["risk_level", "risk_level"], ["department_id", "department_id"], ["ordering_practitioner_id", "ordering_practitioner_id"]] as const) { const v = clean(sp.get(param)); if (v) query = query.eq(col, v); }
  const staff = clean(sp.get("staff"));
  if (staff) query = query.ilike("ordering_staff_code", staff.replace(/[%_\\,()]/g, " ").trim());
  const q = clean(sp.get("q"));
  if (q) { const needle = `%${q.replace(/[%_\\,()]/g, " ").trim()}%`; query = query.or(`case_ref.ilike.${needle},patient_code.ilike.${needle},item_code.ilike.${needle},ordering_staff_code.ilike.${needle},description.ilike.${needle}`); }
  const { data, error, count } = await query.order("review_date", { ascending: false }).order("created_at", { ascending: false }).limit(MAX_ROWS);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  // Gộp theo mã người bệnh (mã nội bộ HIS): mỗi người một nhóm; ca không có mã người bệnh tự thành một nhóm riêng. Bản ghi từng ca giữ nguyên để còn xử lý/đóng riêng từng ca.
  const groupMap = new Map<string, any[]>();
  for (const f of (data ?? []) as any[]) { const key = f.patient_code ? `p:${String(f.patient_code).toLowerCase()}` : `c:${String(f.case_ref).toLowerCase()}:${f.id}`; groupMap.set(key, [...(groupMap.get(key) ?? []), f]); }
  const allGroups = [...groupMap.entries()].map(([key, rows]) => ({ key, patient_code: rows[0].patient_code ?? null, case_count: new Set(rows.map((r) => String(r.case_ref).toLowerCase())).size, finding_count: rows.length, high: rows.filter((r) => r.risk_level === "HIGH" && r.status !== "CLOSED").length, open: rows.filter((r) => r.status === "OPEN").length, amount: rows.reduce((n, r) => n + (r.amount_at_risk ?? 0), 0), rows }));
  const groups = allGroups.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const pageRows = groups.flatMap((g) => g.rows);
  const summary = await ctx.admin.rpc("qlcl_bhyt_review_summary_v1", { p_organization_id: ctx.organizationId });
  if (summary.error) return NextResponse.json({ error: summary.error.message }, { status: 400 });
  // Truy người chỉ định: tên theo hồ sơ hành nghề (khi khớp số CCHN) và thống kê theo người chỉ định.
  const byStaff = await ctx.admin.rpc("qlcl_bhyt_review_by_staff_v1", { p_organization_id: ctx.organizationId, p_limit: 15 });
  const ids = new Set<string>();
  for (const f of pageRows) { if (f.ordering_practitioner_id) ids.add(f.ordering_practitioner_id); if (f.performing_practitioner_id) ids.add(f.performing_practitioner_id); }
  for (const r of ((byStaff.data ?? []) as any[])) if (r.practitioner_id) ids.add(r.practitioner_id);
  const people: Record<string, { full_name: string; department_id: string | null }> = {};
  if (ids.size) {
    const { data: pcs } = await ctx.admin.from("practitioner_credentials").select("id,full_name,department_id").eq("organization_id", ctx.organizationId).in("id", [...ids]);
    for (const p of (pcs ?? []) as any[]) people[p.id] = { full_name: p.full_name, department_id: p.department_id };
  }
  return NextResponse.json({ ok: true, findings: pageRows, groups, total: allGroups.length, total_findings: count ?? 0, capped: (count ?? 0) > MAX_ROWS, page, pageSize: PAGE_SIZE, summary: summary.data, by_staff: byStaff.data ?? [], people });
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
