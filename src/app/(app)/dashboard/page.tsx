import Link from "next/link";
import { Icon } from "@/components/icon";
import { KpiCard, type KpiTrend } from "@/components/kpi-card";
import { TqmDonut, TqmGantt, TqmHorizontalBars, TqmTrend } from "@/components/tqm-charts";
import { TQM_CHART_CSS } from "@/lib/tqm-chart-css";
import { TqmSmartCommandCenter } from "@/components/tqm-smart-command-center";
import { TqmInterventionLoop } from "@/components/tqm-intervention-loop";
import { TqmPriorityBoard, type PriorityItem } from "@/components/tqm-priority-board";
import { CeoDecisionInbox } from "@/components/ceo-decision-inbox";
import { DashboardAttentionCards } from "@/components/dashboard-attention-cards";
import { redirect } from "next/navigation";
import { hasPermission, requireUserContext } from "@/lib/auth";
import { visibleNavGroups } from "@/lib/navigation";
import { buildIndicatorKpi, buildProjectActionKpi } from "@/lib/dashboard-kpi";
import { createClient } from "@/lib/supabase/server";
import { getWorkYear } from "@/lib/work-year";
import { countCapaEffectivenessDue, countOutOfTargetIndicators, countOverdueFindings, countSeriousOpenIncidents, sumOverduePlanActions } from "@/lib/quality-priority-signals";
import { incidentHarmClassification, incidentDomainDistribution } from "@/lib/incident-dashboard";

import { VnDateInput } from "@/components/vn-date-input";
const CLOSED = new Set(["CANCELLED", "ARCHIVED", "INACTIVE", "RETIRED"]);

function todayHcm() { return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date()); }
// Lời chào cá nhân hoá đầu Dashboard, đúng tinh thần "Chào buổi sáng, Emily"
// trong ảnh tham khảo Oryvia - là tiêu đề CHÍNH (h1) của trang, thay cho
// "Trung tâm Điều hành Chất lượng" (chuyển xuống dòng phụ). 2026-11-14:
// người dùng xác nhận đổi hướng so với quyết định cũ (từng xoá hẳn banner
// chào hỏi trước đó vì "không thêm thông tin, chỉ trang trí thừa" -
// xem src/lib/ui-consistency-fixes.test.ts) - lần này lời chào THAY h1,
// không phải banner trang trí thêm bên cạnh h1 cũ, nên không lặp lại đúng
// vấn đề đã bị phản ánh trước đó.
function greetingParts(fullName?: string | null) {
  const now = new Date();
  const hour = Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Ho_Chi_Minh", hour: "numeric", hour12: false }).format(now));
  const greeting = hour < 11 ? "Chào buổi sáng" : hour < 14 ? "Chào buổi trưa" : hour < 18 ? "Chào buổi chiều" : "Chào buổi tối";
  const dateLabel = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", weekday: "long", day: "numeric", month: "long" }).format(now);
  const givenName = (fullName || "").trim().split(/\s+/).filter(Boolean).pop();
  return { heading: `${greeting}${givenName ? `, ${givenName}` : ""}`, dateLabel };
}
function monthKey(value: string | null | undefined) { if (!value) return null; return String(value).slice(0, 7); }
function addMonths(ym: string, delta: number) {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}
function monthsBetween(from: string, to: string) {
  const [fy, fm] = from.split("-").map(Number);
  const [ty, tm] = to.split("-").map(Number);
  const startIdx = fy * 12 + (fm - 1);
  const endIdx = ty * 12 + (tm - 1);
  const count = Math.max(2, Math.min(24, endIdx - startIdx + 1));
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const idx = endIdx - count + 1 + i;
    out.push(`${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, "0")}`);
  }
  return out;
}
function monthLabel(key: string) { return `T${key.slice(5, 7)}`; }
function pctChange(current: number, previous: number): { text: string; tone: "up" | "down" | "flat" } {
  if (!previous) { if (current > 0) return { text: `+${current} so với tháng trước`, tone: "up" }; return { text: "Không thay đổi", tone: "flat" }; }
  const pct = Math.round(((current - previous) / previous) * 100);
  if (pct === 0) return { text: "Không thay đổi", tone: "flat" };
  return { text: `${pct > 0 ? "+" : ""}${pct}% so với tháng trước`, tone: pct > 0 ? "up" : "down" };
}
// Badge ngắn cho KpiCard (chỉ hiện %, không hiện câu đầy đủ của pctChange -
// giữ đúng nội dung hiển thị cũ trước khi có KpiCard, chỉ gom lại 1 hàm
// dùng chung thay vì lặp lại ternary này 4 lần trong JSX).
function trendBadge(current: number, previous: number): KpiTrend {
  const { tone } = pctChange(current, previous);
  const text = tone === "flat" ? "0%" : `${Math.abs(Math.round(((current - previous) / (previous || 1)) * 100))}%`;
  return { tone, text };
}
const RISK_MED = new Set(["MEDIUM", "MODERATE"]);
const RISK_LOW = new Set(["LOW"]);
function riskTier(level: string | null | undefined) { const v = String(level || "").toUpperCase(); if (["VERY_HIGH", "CRITICAL", "EXTREME"].includes(v)) return "RAT_CAO"; if (v === "HIGH") return "CAO"; if (RISK_MED.has(v)) return "TRUNG_BINH"; if (RISK_LOW.has(v)) return "THAP"; return null; }

const RANGE_LABEL: Record<string, string> = { week: "Tuần", month: "Tháng", quarter: "Quý" };
function quarterKey(monthKey_: string) { const [y, m] = monthKey_.split("-").map(Number); return `${y}-Q${Math.ceil(m / 3)}`; }
function quarterLabel(key: string) { return key.split("-")[1]; }
function isoWeekKey(dateStr: string) {
  const d = new Date(`${dateStr.slice(0, 10)}T00:00:00Z`);
  const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day + 3);
  const firstThursday = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  const week = 1 + Math.round(((d.getTime() - firstThursday.getTime()) / 86400000 - 3 + ((firstThursday.getUTCDay() + 6) % 7)) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}
function weekLabel(key: string) { return `T${key.split("-W")[1]}`; }
function last12Weeks(todayStr: string) {
  const base = new Date(`${todayStr}T00:00:00Z`);
  const out: string[] = [];
  for (let i = 11; i >= 0; i--) { const d = new Date(base.getTime() - i * 7 * 86400000); out.push(isoWeekKey(d.toISOString().slice(0, 10))); }
  return Array.from(new Set(out));
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ asOf?: string; from?: string; dept?: string; range?: string }> }) {
  const { user } = await requireUserContext();
  // Trang đích sau đăng nhập, cũng là nơi mọi trang bị từ chối quyền chuyển về (/dashboard?forbidden=1). Người dùng không có
  // quyền xem Tổng quan (vd. thủ kho chỉ có menu Kho) luôn được đưa tới menu đầu tiên họ được phép, không bao giờ thấy số liệu
  // của các module khác. Menu và trang dùng chung một quyền nên trang đích luôn truy cập được (không tạo vòng lặp).
  if (!hasPermission(user, "dashboard.view")) {
    const landing = visibleNavGroups(user).flatMap((g) => g.children)[0]?.href;
    if (landing && landing !== "/dashboard") redirect(landing);
  }
  const greeting = greetingParts(user.fullName);
  const year = await getWorkYear();
  const supabase = await createClient();
  const query = await searchParams;
  const range = ["week", "month", "quarter"].includes(String(query.range || "")) ? String(query.range) : "month";
  const requestedAsOf = String(query.asOf || "").trim();
  const today = /^\d{4}-\d{2}-\d{2}$/.test(requestedAsOf) && requestedAsOf <= todayHcm() ? requestedAsOf : todayHcm();
  const defaultFrom = addMonths(today.slice(0, 7), -8) + "-01";
  const requestedFrom = String(query.from || "").trim();
  const from = /^\d{4}-\d{2}-\d{2}$/.test(requestedFrom) && requestedFrom <= today ? requestedFrom : defaultFrom;
  const isHospitalScope = user.scopeTypes.includes("HOSPITAL");
  const selectedDept = isHospitalScope ? String(query.dept || "").trim() : "";
  const months = monthsBetween(from.slice(0, 7), today.slice(0, 7));

  // Báo cáo thực tế: "Dashboard thiếu văn bản cần xem xét lại" - Kiểm soát
  // tài liệu (document_publications) đã có review_date + badge "Quá hạn rà
  // soát" ngay trong trang riêng, nhưng không hề xuất hiện ở Dashboard tổng
  // (Cảnh báo & công việc cần chú ý) như CAPA quá hạn/chỉ số vượt ngưỡng -
  // không liên quan work_year/records nên truy vấn độc lập, không qua
  // recordIdList.
  const [recordsRes, docPublicationsRes] = await Promise.all([
    supabase.from("records").select("id,record_type,record_code,title,work_year,lifecycle_status,owner_department_id").eq("work_year",year),
    supabase.from("document_publications").select("id,review_date,drafting_department_id").eq("stage","PUBLISHED"),
  ]);
  const records = ((recordsRes.data ?? []) as any[]).filter((r:any)=>!CLOSED.has(r.lifecycle_status)&&(!selectedDept||r.owner_department_id===selectedDept));
  const recordIdList=records.map((r:any)=>r.id).filter(Boolean);
  const incidentRecordIds = new Set(records.filter((r: any) => r.record_type === "INCIDENT").map((r: any) => r.id));
  const docReviewOverdue = ((docPublicationsRes.data ?? []) as any[]).filter((d: any) => d.review_date && d.review_date < today && (!selectedDept || d.drafting_department_id === selectedDept)).length;

  // Tự rà lại sau phản hồi "rà chưa sát" (lỗi KPI "Việc của tôi" bỏ sót note
  // cá nhân): kiểm tra cùng lớp lỗi ở Dashboard - risks và audits là 2 nguồn
  // DUY NHẤT trong Promise.all này không lọc theo recordIdList (năm công
  // tác + khoa/phòng đã chọn), khác hẳn incidents/capas/indicators ngay bên
  // cạnh. Với audits còn nghiêm trọng hơn: dùng admin (service-role, bỏ qua
  // RLS) trong khi bảng audits đã có policy tổ chức riêng
  // (qlcl_authenticated_select ... record_in_current_organization) - không
  // lọc gì thêm nghĩa là KPI "Đánh giá nội bộ đang thực hiện"/"Hoạt động đánh giá nội bộ" gộp
  // cả audit của MỌI bệnh viện khác dùng chung QARICA, không riêng bệnh
  // viện hiện tại. Đổi về supabase (client RLS đúng tổ chức) + lọc
  // recordIdList như mọi nguồn khác trên trang.
  // Các truy vấn độc lập khởi chạy cùng lúc với nhóm bên dưới (trước đây nối đuôi nhau, mỗi vòng chờ mạng riêng).
  const batch2P = Promise.all([
    supabase.from("vw_program_progress").select("program_id,record_id,record_code,title,work_year,required_actions,completed_actions,progress_pct,overdue_actions").eq("work_year", year),
    supabase.from("departments").select("id,name,short_name").eq("is_active", true).order("name"),
    supabase.from("monitoring_rounds").select("id,record_id,scheduled_date,target_department_id,workflow_status").eq("work_year", year).neq("workflow_status", "CANCELLED"),
  ]);
  const batch3P = recordIdList.length ? Promise.all([
    supabase.from("indicator_measurements").select("id,record_id,workflow_status,result_level,period_end").in("record_id",recordIdList),
    supabase.from("improvement_projects").select("id,record_id,workflow_status,start_date,target_end_date,actual_end_date,problem_statement").in("record_id",recordIdList),
    supabase.from("findings").select("id,record_id,workflow_status,due_date,severity").in("record_id",recordIdList),
    supabase.from("record_links").select("source_record_id,target_record_id").eq("relation_type", "HAS_ACTION"),
  ]) : Promise.resolve([{ data: [], error: null }, { data: [], error: null }, { data: [], error: null }, { data: [], error: null }]);
  const domainLinksP = Promise.resolve(incidentRecordIds.size ? supabase.from("record_quality_domain_links").select("record_id,domain_id").in("record_id", Array.from(incidentRecordIds)) : { data: [], error: null });

  const [incidentsAllRes, capasRes, risksRes, auditsRes, indicatorsRes] = recordIdList.length ? await Promise.all([
    supabase.from("incidents").select("id,record_id,workflow_status,serious_event_flag,harm_status,reported_at").in("record_id",recordIdList),
    supabase.from("capas").select("id,record_id,workflow_status,effectiveness_due_date,priority").in("record_id",recordIdList),
    supabase.from("risks").select("id,record_id,workflow_status,next_review_date").in("record_id",recordIdList),
    supabase.from("audits").select("id,record_id,workflow_status,start_date,end_date,closed_at,report_finalized_at").in("record_id",recordIdList),
    supabase.from("indicator_measurements").select("id,record_id,workflow_status,result_level").in("record_id",recordIdList),
  ]) : [{ data: [], error: null }, { data: [], error: null }, { data: [], error: null }, { data: [], error: null }, { data: [], error: null }];

  const incidentsAll = ((incidentsAllRes.data ?? []) as any[]).filter((x: any) => incidentRecordIds.has(x.record_id));
  const openIncidents = incidentsAll.filter((x: any) => !["CLOSED", "CANCELLED", "REJECTED"].includes(String(x.workflow_status)));
  const curMonth = months[months.length - 1];
  const prevMonth = months[months.length - 2];
  const thisMonthNew = incidentsAll.filter((x: any) => monthKey(x.reported_at) === curMonth).length;
  const lastMonthNew = incidentsAll.filter((x: any) => monthKey(x.reported_at) === prevMonth).length;
  const investigating = openIncidents.filter((x: any) => x.workflow_status === "INVESTIGATING").length;
  const investigatingLastMonth = incidentsAll.filter((x: any) => x.workflow_status === "INVESTIGATING" && monthKey(x.reported_at) === prevMonth).length;

  const capas = (capasRes.data ?? []) as any[];
  const capaOverdue = capas.filter((x: any) => !["CLOSED", "CANCELLED", "EFFECTIVE"].includes(String(x.workflow_status)) && x.effectiveness_due_date && x.effectiveness_due_date < today);
  const capaOverdueLastMonth = capas.filter((x: any) => x.effectiveness_due_date && x.effectiveness_due_date < prevMonth + "-28").length;
  const capaByStatus = { DONE: capas.filter((x: any) => x.workflow_status === "EFFECTIVE").length, IN_PROGRESS: capas.filter((x: any) => ["IN_PROGRESS", "EFFECTIVENESS_REVIEW"].includes(String(x.workflow_status))).length, OVERDUE: capaOverdue.length, NOT_STARTED: capas.filter((x: any) => x.workflow_status === "DRAFT").length };

  const risks = (risksRes.data ?? []) as any[];
  const riskIds = risks.map((x: any) => x.id);
  const assessmentsRes = riskIds.length ? await supabase.from("risk_assessments").select("risk_id,calculated_level,assessment_date,created_at").in("risk_id", riskIds).order("assessment_date", { ascending: false }).order("created_at", { ascending: false }) : { data: [], error: null };
  const latestLevelByRisk = new Map<string, string>();
  for (const a of (assessmentsRes.data ?? []) as any[]) { if (!latestLevelByRisk.has(a.risk_id)) latestLevelByRisk.set(a.risk_id, a.calculated_level); }
  const activeRisks = risks.filter((x: any) => x.workflow_status !== "RETIRED");
  const riskTiers = { THAP: 0, TRUNG_BINH: 0, CAO: 0, RAT_CAO: 0 };
  for (const r of activeRisks) { const tier = riskTier(latestLevelByRisk.get(r.id)); if (tier) (riskTiers as any)[tier]++; }
  const highRiskCount = riskTiers.CAO + riskTiers.RAT_CAO;

  const audits = (auditsRes.data ?? []) as any[];
  const auditInProgress = audits.filter((x: any) => ["IN_PROGRESS", "DRAFT_REPORT", "REPORT_REVIEW", "FOLLOW_UP"].includes(String(x.workflow_status))).length;
  const auditInProgressLastMonth = audits.filter((x: any) => ["IN_PROGRESS", "DRAFT_REPORT", "REPORT_REVIEW", "FOLLOW_UP"].includes(String(x.workflow_status)) && monthKey(x.start_date) === prevMonth).length;
  const auditNearDue = audits.filter((x: any) => !["CLOSED", "CANCELLED"].includes(String(x.workflow_status)) && x.end_date && x.end_date >= today && x.end_date <= new Date(new Date(today).getTime() + 7 * 86400000).toISOString().slice(0, 10));
  const auditActive = audits.filter((x: any) => x.workflow_status !== "CANCELLED");
  const auditDone = auditActive.filter((x: any) => x.workflow_status === "CLOSED").length;
  const auditNotStarted = auditActive.length - auditDone - auditInProgress;

  const ownerCoveragePct = records.length ? Math.round((records.filter((r: any) => r.owner_user_id).length / records.length) * 100) : 0;
  const deptCoveragePct = records.length ? Math.round((records.filter((r: any) => r.owner_department_id).length / records.length) * 100) : 0;


  const domainLinksRes = await domainLinksP;
  const domainIds = Array.from(new Set(((domainLinksRes.data ?? []) as any[]).map((x: any) => String(x.domain_id || "")).filter(Boolean)));
  const domainsRes = domainIds.length ? await supabase.from("quality_domains").select("id,name,sort_order,is_active").in("id", domainIds).eq("is_active", true) : { data: [], error: null };
  const domainDistribution = incidentDomainDistribution(Array.from(incidentRecordIds) as string[], (domainLinksRes.data ?? []) as any[], (domainsRes.data ?? []) as any[]);
  const domainSegments = domainDistribution.rows.slice(0, 6).map((r: any, i: number) => ({ label: r.label as string, value: r.value as number, tone: (["brand", "green", "amber", "red", "blue", "slate"] as const)[i % 6] }));

  const trendBuckets = range === "quarter"
    ? Array.from(new Set(months.map((m) => quarterKey(m))))
    : range === "week"
    ? last12Weeks(today)
    : months;
  const bucketOf = (reportedAt: string | null | undefined): string | null => {
    if (!reportedAt) return null;
    if (range === "quarter") { const mk = monthKey(reportedAt); return mk ? quarterKey(mk) : null; }
    if (range === "week") return isoWeekKey(String(reportedAt).slice(0, 10));
    return monthKey(reportedAt);
  };
  const bucketLabel = range === "quarter" ? quarterLabel : range === "week" ? weekLabel : monthLabel;
  const trendRows = trendBuckets.map((bucket) => {
    const inBucket = incidentsAll.filter((x: any) => bucketOf(x.reported_at) === bucket);
    let low = 0, high = 0, veryHigh = 0;
    for (const inc of inBucket) { const h = incidentHarmClassification(inc.harm_status); if (h?.classLabel?.includes("Tử vong")) veryHigh++; else if (h?.serious) high++; else low++; }
    return { month: bucket, low, high, veryHigh, total: inBucket.length };
  });
  const trendMax = Math.max(1, ...trendRows.map((r) => r.total));

  const incidentStatusTotal = incidentsAll.length;
  const incidentStatusDone = incidentsAll.filter((x: any) => x.workflow_status === "CLOSED").length;
  const incidentStatusInProgress = incidentsAll.filter((x: any) => ["TRIAGED", "INVESTIGATION_REQUIRED", "INVESTIGATING", "ACTION_FOLLOW_UP", "AWAITING_CLOSURE"].includes(String(x.workflow_status))).length;
  const incidentStatusNew = incidentsAll.filter((x: any) => ["REPORTED", "RETURNED"].includes(String(x.workflow_status))).length;
  const incidentStatusOverdue = openIncidents.filter((x: any) => { const days = Math.floor((Date.parse(today) - Date.parse(String(x.reported_at).slice(0, 10))) / 86400000); return days > 7; }).length;



  // Legacy TQM operational sections (Plan/Indicator/Monitoring/Finding/Improvement) - kept
  // fully intact per "existing functionality must survive": this is a visual migration for
  // the new command-center sections above, not a rewrite of these modules' business logic.
  const [programProgressRes, departmentsRes, monitoringRes] = await batch2P;
  const recordMap = new Map(records.map((r: any) => [r.id, r]));
  const activeRecordIds = new Set(recordIdList);
  const depMap = new Map(((departmentsRes.data ?? []) as any[]).map((d: any) => [d.id, d.short_name || d.name]));

  const plans = ((programProgressRes.data ?? []) as any[]).filter((x: any) => activeRecordIds.has(x.record_id));
  const planReq = plans.reduce((s: any, x: any) => s + Number(x.required_actions || 0), 0);
  const planDone = plans.reduce((s: any, x: any) => s + Number(x.completed_actions || 0), 0);
  const planOverdue = sumOverduePlanActions(plans);
  const planPct = planReq ? Math.round((planDone / planReq) * 100) : (plans.length ? Math.round(plans.reduce((s: any, x: any) => s + Number(x.progress_pct || 0), 0) / plans.length) : 0);

  const [legacyIndicatorsRes, projectsRes, legacyFindingsRes, evidenceLinksRes] = await batch3P;
  const indicatorKpi = buildIndicatorKpi((legacyIndicatorsRes.data ?? []) as any[]);
  const legacyOutTarget = countOutOfTargetIndicators((legacyIndicatorsRes.data ?? []) as any[]); const indicatorTrend = indicatorKpi.trend;

  const monitoring = ((monitoringRes.data ?? []) as any[]).filter((x: any) => activeRecordIds.has(x.record_id));
  const roundIds = monitoring.map((x: any) => x.id);
  const responsesRes = roundIds.length ? await supabase.from("checklist_responses").select("monitoring_round_id,result_status").in("monitoring_round_id", roundIds) : { data: [] as any[], error: null };
  const responseMap = new Map<string, { pass: number; fail: number }>();
  for (const x of (responsesRes.data ?? []) as any[]) { const a = responseMap.get(x.monitoring_round_id) ?? { pass: 0, fail: 0 }; if (String(x.result_status).toUpperCase() === "PASS") a.pass++; if (String(x.result_status).toUpperCase() === "FAIL") a.fail++; responseMap.set(x.monitoring_round_id, a); }
  const deptAgg = new Map<string, { pass: number; fail: number }>();
  for (const r of monitoring) { const a = responseMap.get(r.id) ?? { pass: 0, fail: 0 }; const key = r.target_department_id || "none"; const d = deptAgg.get(key) ?? { pass: 0, fail: 0 }; d.pass += a.pass; d.fail += a.fail; deptAgg.set(key, d); }
  const deptBars = Array.from(deptAgg.entries()).map(([id, a]) => { const n = a.pass + a.fail; const pct = n ? Math.round((a.pass / n) * 100) : 0; return { label: String(depMap.get(id) || "Chưa xác định"), value: pct, tone: (pct >= 90 ? "green" : pct >= 75 ? "blue" : pct >= 60 ? "amber" : "red") as any, caption: `${n} mục đã chấm` }; }).filter((x) => x.caption !== "0 mục đã chấm").sort((a, b) => a.value - b.value).slice(0, 10);

  const legacyProjects = (projectsRes.data ?? []) as any[];
  const projectRecordIds = legacyProjects.map((x: any) => x.record_id);
  const links = ((evidenceLinksRes.data ?? []) as any[]).filter((l: any) => projectRecordIds.includes(l.source_record_id));
  const projectActionIds = Array.from(new Set(links.map((x: any) => x.target_record_id).filter(Boolean)));
  const projectActionsRes = projectActionIds.length ? await supabase.from("actions").select("record_id,workflow_status,due_date").in("record_id", projectActionIds) : { data: [] as any[], error: null };
  const projectActionMap = new Map(((projectActionsRes.data ?? []) as any[]).map((x: any) => [x.record_id, x]));
  const projectActionsByProject = new Map<string, any[]>();
  for (const l of links) { const a = projectActionMap.get(l.target_record_id); if (!a) continue; const arr = projectActionsByProject.get(l.source_record_id) ?? []; arr.push(a); projectActionsByProject.set(l.source_record_id, arr); }
  const projectRows = legacyProjects.map((p: any) => { const r: any = recordMap.get(p.record_id); const acts = (projectActionsByProject.get(p.record_id) ?? []).filter((a: any) => !["CANCELLED", "NOT_APPLICABLE"].includes(String(a.workflow_status))); const done = acts.filter((a: any) => a.workflow_status === "COMPLETED").length; const progress = acts.length ? Math.round((done / acts.length) * 100) : 0; const overdue = acts.filter((a: any) => a.workflow_status !== "COMPLETED" && a.due_date && a.due_date < today).length; return { ...p, title: r?.title || "Đề án cải tiến", record_code: r?.record_code || "-", actions: acts.length, completed: done, progress, overdue }; });
  const projectKpi = buildProjectActionKpi(projectRows); const projectPct = projectKpi.percentage;
  const ganttRows = projectRows.filter((x: any) => x.start_date && x.target_end_date).map((x: any) => ({ label: x.title, start: x.start_date, end: x.target_end_date, progress: x.progress, tone: (x.overdue ? "red" : x.progress >= 75 ? "green" : "blue") as any }));

  const legacyFindings = ((legacyFindingsRes.data ?? []) as any[]).filter((x: any) => !["CLOSED", "CANCELLED"].includes(String(x.workflow_status)));
  const legacyOverdueFindings = countOverdueFindings(legacyFindings, today);
  const legacyCapaDue = countCapaEffectivenessDue(capas.filter((x: any) => activeRecordIds.has(x.record_id)), today);
  const legacySeriousOpen = countSeriousOpenIncidents(incidentsAll.filter((x: any) => activeRecordIds.has(x.record_id)));

  // Một khối "Ưu tiên điều hành hôm nay" duy nhất: gộp thẻ cảnh báo cũ + bảng điểm nóng cũ (vốn trùng 4/5 mục của
  // Priority Board) + việc chờ Giám đốc phê duyệt. Mục nào đã có ô chỉ số riêng phía trên (CAPA quá hạn, sự cố đang RCA) thì
  // không lặp lại ở đây. Phê duyệt CAPA/đề án dùng đúng quyền của nút Phê duyệt ở trang chi tiết (capa.manage/projects.manage).
  const capaPendingApproval = capas.filter((x: any) => String(x.workflow_status) === "PENDING_APPROVAL").length;
  const projectPendingApproval = legacyProjects.filter((x: any) => String(x.workflow_status) === "PENDING_APPROVAL").length;
  const priorityExtra: PriorityItem[] = [
    ...(hasPermission(user, "capa.manage") ? [{ label: "CAPA chờ phê duyệt", value: capaPendingApproval, href: "/dashboard#viec-cho-quyet-dinh", tone: "risk" as const, statusText: "Chờ duyệt", action: "Phê duyệt CAPA" }] : []),
    ...(hasPermission(user, "projects.manage") ? [{ label: "Đề án chờ phê duyệt", value: projectPendingApproval, href: "/dashboard#viec-cho-quyet-dinh", tone: "risk" as const, statusText: "Chờ duyệt", action: "Phê duyệt đề án" }] : []),
    { label: "Văn bản quá hạn rà soát", value: docReviewOverdue, href: "/document-publications?filter=review_overdue", tone: "watch", statusText: "Cần theo dõi", action: "Rà soát văn bản" },
    { label: "Đánh giá nội bộ sắp đến hạn (7 ngày)", value: auditNearDue.length, href: "/audits?attention=soon", tone: "watch", statusText: "Cần theo dõi", action: "Chuẩn bị đóng đợt đánh giá" },
  ];

  const firstError = [recordsRes, docPublicationsRes, incidentsAllRes, capasRes, risksRes, auditsRes, indicatorsRes, domainLinksRes, domainsRes, programProgressRes, departmentsRes, monitoringRes].find((x: any) => x.error)?.error;

  return <div className="page-stack qcc-dashboard dashboard-page">
    <style>{TQM_CHART_CSS + `
      .qcc-dashboard .page-header-row{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap}
      .qcc-dashboard .page-header-row .scope-controls{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
      .qcc-dashboard .scope-controls .button{white-space:nowrap}
      .qcc-dashboard .scope-controls input,.qcc-dashboard .scope-controls select{width:auto;min-height:38px}
      .qcc-dashboard .dashboard-hero-row{margin-bottom:6px}
      .qcc-dashboard .dashboard-hero-copy h1{margin:0;font-size:32px;font-weight:800;line-height:1.15;color:var(--text)}
      .qcc-dashboard .dashboard-hero-copy p{margin:8px 0 0;color:var(--muted);font-size:13px;line-height:1.5;max-width:760px}
      .qcc-dashboard .kpis{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}
      .qcc-dashboard .quick-links{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;padding:16px}
      .qcc-dashboard .quick-link{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;padding:12px 6px;border-radius:12px;color:#334155;font-size:11px;font-weight:700}
      .qcc-dashboard .quick-link:hover{background:#f8fafc}
      .qcc-dashboard .quick-link-icon{width:38px;height:38px;border-radius:11px;display:flex;align-items:center;justify-content:center}
      @media(max-width:1100px){.qcc-dashboard .quick-links{grid-template-columns:repeat(4,1fr)}}
      @media(max-width:640px){.qcc-dashboard .quick-links{grid-template-columns:repeat(2,1fr)}}
      .qcc-dashboard .grid2b{display:grid;grid-template-columns:1.1fr .9fr;gap:14px}
      .qcc-dashboard .grid3b{display:grid;grid-template-columns:1fr 1fr;gap:14px}
      .qcc-dashboard .capa-stat-row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;padding:14px 18px 18px;align-content:center}
      .qcc-dashboard .capa-stat{display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;padding:14px 6px;border:1px solid #e5eaf2;border-radius:12px;background:#f8fafc}
      .qcc-dashboard .capa-stat-icon{width:34px;height:34px;border-radius:10px;display:flex;align-items:center;justify-content:center}
      .qcc-dashboard .capa-stat strong{font-size:20px;display:block}
      .qcc-dashboard .capa-stat span{font-size:11px;color:#64748b}
      .qcc-dashboard .compliance-rows{display:grid;gap:12px;padding:14px 18px 18px}
      .qcc-dashboard .compliance-row{display:grid;grid-template-columns:16px 1fr auto;align-items:center;gap:8px;font-size:12px;color:#334155}
      .qcc-dashboard .compliance-row .bar-track{grid-column:1/-1;height:6px;background:#eef2f6;border-radius:99px;overflow:hidden}
      .qcc-dashboard .compliance-row .bar-track i{display:block;height:100%;background:#1D4ED8;border-radius:99px}
      @media(max-width:1100px){.qcc-dashboard .grid2b,.qcc-dashboard .grid3b{grid-template-columns:1fr}}
      .qcc-dashboard .chart-toolbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
      .qcc-dashboard .range-toggle{display:flex;gap:2px;background:#f1f5f9;border-radius:9px;padding:2px}
      .qcc-dashboard .range-toggle a{padding:6px 12px;border-radius:7px;font-size:12px;font-weight:700;color:#64748b}
      .qcc-dashboard .range-toggle a.active{background:#1D4ED8;color:#fff}
      .qcc-dashboard .grid2{display:grid;grid-template-columns:1.3fr .9fr;gap:14px}
      .qcc-dashboard .head{padding:16px 18px 4px;display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
      .qcc-dashboard .head h2{margin:0;font-size:15px}
      .qcc-dashboard .head p{margin:4px 0 0;color:#74838a;font-size:11px}
      .qcc-dashboard .stacked-trend{padding:8px 18px 18px;overflow-x:auto}
      .qcc-dashboard .stacked-trend-legend{display:flex;gap:14px;flex-wrap:wrap;padding:12px 18px 0;font-size:11px;color:#475569}
      .qcc-dashboard .stacked-trend-legend span{display:inline-flex;align-items:center;gap:5px}
      .qcc-dashboard .stacked-trend-legend i{width:9px;height:9px;border-radius:3px}
      .qcc-dashboard .stacked-bars{display:flex;align-items:flex-end;gap:14px;height:200px;min-width:480px;padding-top:10px}
      .qcc-dashboard .stacked-bar-col{display:flex;flex-direction:column;align-items:center;gap:8px;flex:1}
      .qcc-dashboard .stacked-bar{width:26px;display:flex;flex-direction:column-reverse;border-radius:4px 4px 0 0;overflow:hidden}
      .qcc-dashboard .stacked-bar-seg{width:100%}
      .qcc-dashboard .stacked-bar-label{font-size:10px;color:#94a3b8}
      @media(max-width:1100px){.qcc-dashboard .kpis{grid-template-columns:repeat(2,1fr)}.qcc-dashboard .grid2{grid-template-columns:1fr}}
    .qcc-dashboard .qcc-legacy-divider{display:flex;align-items:center;gap:14px;margin:8px 0 2px;color:#94a3b8;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase}
      .qcc-dashboard .qcc-legacy-divider:before,.qcc-dashboard .qcc-legacy-divider:after{content:"";flex:1;height:1px;background:#e5eaf2}
      .qcc-dashboard .legacy-grid3{display:grid;grid-template-columns:1.15fr .85fr;gap:14px}
      .qcc-dashboard .ops-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-items:start}
      .qcc-dashboard .ops-row>*:only-child{grid-column:1/-1}
      .qcc-dashboard .ops-row>*{margin:0;min-width:0}
      @media(max-width:1100px){.qcc-dashboard .ops-row{grid-template-columns:1fr}}
      @media(max-width:920px){.qcc-dashboard .legacy-grid3{grid-template-columns:1fr}}
    `}</style>

    <div className="page-header-row dashboard-hero-row">
      <div className="dashboard-hero-copy">
        <h1>{greeting.heading}</h1>
        <p>{greeting.dateLabel} · Tình hình chất lượng toàn bệnh viện</p>
      </div>
      <form className="scope-controls" method="get">
        <VnDateInput name="from" defaultValue={from} max={today} className="button secondary" title="Từ ngày" />
        <VnDateInput name="asOf" defaultValue={today} max={todayHcm()} className="button secondary" title="Đến ngày" />
        {isHospitalScope ? <select name="dept" defaultValue={selectedDept} className="button secondary"><option value="">Toàn bệnh viện</option>{((departmentsRes.data ?? []) as any[]).map((d: any) => <option key={d.id} value={d.id}>{d.short_name || d.name}</option>)}</select> : null}
        <button type="submit" className="button primary">Áp dụng</button>
      </form>
    </div>


    {firstError ? <div className="alert error">Một phần dữ liệu chưa tải được: {firstError.message}</div> : null}



    {(() => {
      // Ba câu hỏi lãnh đạo cần trả lời ngay: cái gì nguy cấp, cái gì đang trễ, cái gì đang xấu đi.
      // Chỉ tổng hợp lại các số đã tính ở trang này (cùng bộ lọc kỳ/khoa), không thêm nguồn dữ liệu mới.
      const urgent = legacySeriousOpen + highRiskCount;
      const late = legacyOverdueFindings + capaOverdue.length + planOverdue;
      const incidentUp = thisMonthNew > lastMonthNew ? thisMonthNew - lastMonthNew : 0;
      const worse = legacyOutTarget + incidentUp;
      const items = [
        { tone: "danger", q: "Cái gì đang nguy cấp?", n: urgent, href: "/incidents?filter=serious", detail: `${legacySeriousOpen} sự cố nghiêm trọng đang mở · ${highRiskCount} rủi ro mức cao` },
        { tone: "warning", q: "Cái gì đang trễ?", n: late, href: "/findings?overdue=1", detail: `${legacyOverdueFindings} điểm chưa đạt quá hạn · ${capaOverdue.length} CAPA quá hạn đánh giá hiệu lực · ${planOverdue} nhiệm vụ kế hoạch quá hạn` },
        { tone: "info", q: "Cái gì đang xấu đi?", n: worse, href: "/indicators", detail: `${legacyOutTarget} chỉ số chưa đạt mục tiêu · sự cố mới ${incidentUp > 0 ? `tăng ${incidentUp} so với tháng trước` : "không tăng so với tháng trước"}` },
      ];
      return <section className="ceo-three" aria-label="Ba câu hỏi lãnh đạo">
        <style>{`.ceo-three{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-bottom:16px}.ceo-three a{display:block;padding:16px 18px;border:1px solid #e2e8f0;border-left-width:4px;border-radius:12px;background:#fff;color:inherit;text-decoration:none}.ceo-three a:hover{box-shadow:0 2px 10px rgba(15,23,42,.08)}.ceo-three .q{font-size:13px;font-weight:800;color:#475569}.ceo-three .n{font-size:22px;font-weight:800;line-height:1.2;margin:4px 0}.ceo-three .d{font-size:12.5px;color:#64748b}.ceo-three .danger{border-left-color:#dc2626}.ceo-three .danger .n{color:#b91c1c}.ceo-three .warning{border-left-color:#d97706}.ceo-three .warning .n{color:#b45309}.ceo-three .info{border-left-color:#2563eb}.ceo-three .info .n{color:#1d4ed8}.ceo-three .ok .n{color:#15803d}@media(max-width:900px){.ceo-three{grid-template-columns:1fr}}`}</style>
        {items.map((it) => <Link key={it.q} href={it.href} className={it.n === 0 ? "ok" : it.tone}><div className="q">{it.q}</div><div className="n">{it.n === 0 ? "Ổn" : it.n}</div><div className="d">{it.detail}</div></Link>)}
      </section>;
    })()}

    <section className="kpis">
      <KpiCard icon="file-text" tone="blue" label="Sự cố mới" value={thisMonthNew} trend={trendBadge(thisMonthNew, lastMonthNew)} />
      <KpiCard icon="search" tone="green" label="Đang phân tích RCA" value={investigating} trend={trendBadge(investigating, investigatingLastMonth)} />
      <KpiCard icon="calendar-days" tone="amber" label="CAPA quá hạn" value={capaOverdue.length} trend={trendBadge(capaOverdue.length, capaOverdueLastMonth)} />
      <KpiCard icon="triangle-alert" tone="red" label="Rủi ro mức cao" value={highRiskCount} trend={{ tone: "flat", text: "0%" }} />
      <KpiCard icon="check-square" tone="purple" label="Đánh giá nội bộ đang thực hiện" value={auditInProgress} trend={trendBadge(auditInProgress, auditInProgressLastMonth)} />
    </section>

    <div className="qcc-legacy-divider"><span>Cần hành động hôm nay</span></div>
    <div className="ops-row">
      <CeoDecisionInbox user={user} />
      <TqmPriorityBoard serious={legacySeriousOpen} overdueFindings={legacyOverdueFindings} capaDue={legacyCapaDue} outTarget={legacyOutTarget} planOverdue={planOverdue} extraItems={priorityExtra} />
    </div>

    <div className="qcc-legacy-divider"><span>Sự cố, CAPA &amp; Audit</span></div>

    <section className="grid2">
      <article className="panel"><div className="head"><div><h2>Xu hướng sự cố y khoa</h2><p>Số lượng sự cố theo {RANGE_LABEL[range].toLowerCase()} và theo mức độ tổn hại (taxonomy thật của hệ thống).</p></div>
        <div className="chart-toolbar"><div className="range-toggle">{(["week","month","quarter"] as const).map((r) => <Link key={r} href={`?${new URLSearchParams({ ...(from?{from}:{}) , asOf: today, ...(selectedDept?{dept:selectedDept}:{}), range: r }).toString()}`} className={range === r ? "active" : ""}>{RANGE_LABEL[r]}</Link>)}</div></div>
        </div>
        <div className="stacked-trend-legend"><span><i style={{ background: "#3b82f6" }} />Không nghiêm trọng</span><span><i style={{ background: "#f59e0b" }} />Nghiêm trọng</span><span><i style={{ background: "#ef4444" }} />Rất nghiêm trọng</span></div>
        <div className="stacked-trend"><div className="stacked-bars">{trendRows.map((r) => <div className="stacked-bar-col" key={r.month}><div className="stacked-bar" style={{ height: `${Math.max(4, (r.total / trendMax) * 160)}px` }}>{r.veryHigh ? <span className="stacked-bar-seg" style={{ background: "#ef4444", height: `${(r.veryHigh / Math.max(1, r.total)) * 100}%` }} /> : null}{r.high ? <span className="stacked-bar-seg" style={{ background: "#f59e0b", height: `${(r.high / Math.max(1, r.total)) * 100}%` }} /> : null}{r.low ? <span className="stacked-bar-seg" style={{ background: "#3b82f6", height: `${(r.low / Math.max(1, r.total)) * 100}%` }} /> : null}</div><span className="stacked-bar-label">{bucketLabel(r.month)}</span></div>)}</div></div>
      </article>
      <article className="panel"><div className="head"><h2>Tình trạng sự cố</h2><p>Phân bố theo trạng thái xử lý hiện tại.</p></div>{incidentStatusTotal ? <TqmDonut value={incidentStatusTotal} label="Tổng số" segments={[{ label: "Đã xử lý", value: incidentStatusDone, tone: "green" as const }, { label: "Đang xử lý", value: incidentStatusInProgress, tone: "blue" as const }, { label: "Mới ghi nhận", value: incidentStatusNew, tone: "amber" as const }, { label: "Quá hạn", value: incidentStatusOverdue, tone: "red" as const }].filter((s) => s.value > 0)} /> : <div className="empty-state">Chưa có sự cố được ghi nhận.</div>}</article>
    </section>
    <section className="grid2b">
      <article className="panel"><div className="head"><h2>Tình trạng CAPA</h2><Link className="button tertiary small" href="/capa">Xem chi tiết →</Link></div>
        <div className="capa-stat-row">
          <div className="capa-stat"><span className="capa-stat-icon" style={{background:"#dbeafe",color:"#1d4ed8"}}><Icon name="folder-check" size={16}/></span><strong>{capaByStatus.NOT_STARTED}</strong><span>Chưa bắt đầu</span></div>
          <div className="capa-stat"><span className="capa-stat-icon" style={{background:"#fef3c7",color:"#b45309"}}><Icon name="workflow" size={16}/></span><strong>{capaByStatus.IN_PROGRESS}</strong><span>Đang triển khai</span></div>
          <div className="capa-stat"><span className="capa-stat-icon" style={{background:"#dcfce7",color:"#16a34a"}}><Icon name="badge-check" size={16}/></span><strong>{capaByStatus.DONE}</strong><span>Đã hiệu lực</span></div>
          <div className="capa-stat"><span className="capa-stat-icon" style={{background:"#fee2e2",color:"#dc2626"}}><Icon name="triangle-alert" size={16}/></span><strong>{capaByStatus.OVERDUE}</strong><span>Quá hạn</span></div>
        </div>
      </article>
      <article className="panel"><div className="head"><h2>Hoạt động Audit</h2><Link className="button tertiary small" href="/audits">Xem chi tiết →</Link></div>{auditActive.length ? <TqmDonut value={auditActive.length ? Math.round((auditDone/auditActive.length)*100) : 0} label={`${auditDone}/${auditActive.length}`} segments={[{ label: "Đã hoàn thành", value: auditDone, tone: "green" as const }, { label: "Đang thực hiện", value: auditInProgress, tone: "blue" as const }, { label: "Chưa bắt đầu", value: auditNotStarted, tone: "slate" as const }].filter((s) => s.value > 0)} /> : <div className="empty-state">Chưa có đánh giá nội bộ trong năm.</div>}</article>
    </section>

    <section className="grid3b">
      <article className="panel"><div className="head"><h2>Tình trạng theo lĩnh vực</h2><p>Theo taxonomy Lĩnh vực chất lượng &amp; an toàn dùng chung.</p></div>{domainSegments.length ? <TqmHorizontalBars rows={domainSegments.map((s) => ({ label: s.label, value: s.value, tone: s.tone }))} /> : <div className="empty-state">Chưa có hồ sơ được gắn lĩnh vực.</div>}</article>
      <article className="panel"><div className="head"><h2>Chỉ số tuân thủ &amp; dữ liệu điều hành</h2><p>Độ phủ metadata phục vụ kiểm soát.</p></div>
        <div className="compliance-rows">
          <div className="compliance-row"><Icon name="users" size={14}/><span>Có người phụ trách</span><b>{ownerCoveragePct}%</b><div className="bar-track"><i style={{width:`${ownerCoveragePct}%`}}/></div></div>
          <div className="compliance-row"><Icon name="building-2" size={14}/><span>Có khoa/phòng</span><b>{deptCoveragePct}%</b><div className="bar-track"><i style={{width:`${deptCoveragePct}%`}}/></div></div>
        </div>
      </article>
    </section>


    <div className="qcc-legacy-divider"><span>Kế hoạch, giám sát &amp; cải tiến chất lượng</span></div>
    <DashboardAttentionCards year={year} recordIds={recordIdList} departmentId={selectedDept || null} />
    <TqmSmartCommandCenter year={year} departmentId={selectedDept || null} />
    <TqmInterventionLoop openFindings={legacyFindings.length} overdueFindings={legacyOverdueFindings} capaDue={legacyCapaDue} projectPct={projectPct} />
    <section className="grid2"><article className="panel"><div className="head"><h2>Xu hướng chỉ số đạt mục tiêu 12 tháng</h2><p>Tỷ lệ đạt mục tiêu trong các kỳ đã xác minh/đã khoá đã có kết luận mục tiêu.</p></div><TqmTrend points={indicatorTrend} /></article><article className="panel"><div className="head"><h2>Giám sát theo khoa/phòng</h2><p>Đơn vị có tỷ lệ mục đạt thấp được đưa lên trước.</p></div>{deptBars.length ? <TqmHorizontalBars rows={deptBars} max={100} /> : <div className="empty-state">Chưa có dữ liệu giám sát đủ để so sánh.</div>}</article></section>

    <section className="legacy-grid3" style={{gridTemplateColumns:".7fr 1.3fr"}}><article className="panel"><div className="head"><h2>Tiến độ kế hoạch chất lượng năm</h2><p>Từ nhiệm vụ thực tế của các kế hoạch.</p></div><TqmDonut value={planPct} label="Hoàn thành" segments={[{ label: "Đã hoàn thành", value: planDone, tone: "brand" }, { label: "Còn lại", value: Math.max(0, planReq - planDone), tone: "blue" }, { label: "Quá hạn", value: planOverdue, tone: "red" }]} /></article><article className="panel"><div className="head"><h2>Gantt đề án cải tiến trọng tâm</h2><p>Thời gian và tiến độ lấy từ dữ liệu đề án/việc khắc phục thật.</p></div>{ganttRows.length ? <TqmGantt year={year} rows={ganttRows} /> : <div className="empty-state">Chưa đủ mốc thời gian đề án để dựng Gantt.</div>}</article></section>


  </div>;
}
