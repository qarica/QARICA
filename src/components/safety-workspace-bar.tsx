import Link from "next/link";
import { WorkspaceFlowBar, type FlowChip, type FlowTab } from "@/components/workspace-flow-bar";
import { hasAnyPermission, requireUserContext } from "@/lib/auth";
import { incidentHarmClassification } from "@/lib/incident-dashboard";
import { isOperationallyHiddenStatus } from "@/lib/operational-record";
import { countSeriousOpenIncidents, INCIDENT_CLOSED, isPastDue } from "@/lib/quality-priority-signals";
import { createClient } from "@/lib/supabase/server";

// SỰ CỐ & PHẢN ÁNH - cùng khuôn Kho hóa chất / Khắc phục & CAPA: tab theo luồng việc + thanh "Cần xử lý".
//   Tiếp nhận & xử lý (Sự cố / Phản ánh - cùng một cửa vào, chọn loại ở hàng chuyển bên dưới) → Điều tra / RCA → Bài học / Cảnh báo → Phân tích.
// Sự cố và phản ánh là 2 nguồn đầu vào cùng đổ về điểm chưa đạt/Action/CAPA nhưng quy trình khác nhau (cổng RCA/mức tổn hại vs phản hồi người
// phản ánh) nên giữ 2 loại hồ sơ; chỉ gộp phần menu. "Đã đóng" là một lựa chọn trong hàng chuyển, không còn là tab riêng.
// Không xóa trang nào: /incidents, /feedback, /safety-alerts vẫn là 3 trang thật; tab nào chỉ hiện khi người dùng có quyền
// xem trang đó (đúng quyền mà chính trang kiểm tra). Số sự cố nghiêm trọng dùng chung quality-priority-signals với Dashboard.

export type SafetyTab = "open" | "investigating" | "closed" | "feedback" | "lessons" | "analytics";

export const INCIDENT_PERMISSIONS = ["incident.report", "incident.view_summary", "incident.view_case", "incident.triage"];
export const FEEDBACK_PERMISSIONS = ["feedback.view", "feedback.manage"];
export const SAFETY_ALERT_PERMISSIONS = ["safety_alert.view", "safety_alert.edit", "safety_alert.publish"];
export const INCIDENT_INVESTIGATION = new Set(["INVESTIGATION_REQUIRED", "INVESTIGATING", "ACTION_FOLLOW_UP", "AWAITING_CLOSURE"]);
export const INCIDENT_TRIAGE = new Set(["REPORTED", "RETURNED"]);

export type IntakeKind = "all" | "incident" | "feedback";

export async function SafetyWorkspaceBar({ active, year, kind = "all" }: { active: SafetyTab; year: number; kind?: IntakeKind }) {
  const { user } = await requireUserContext();
  const canIncident = hasAnyPermission(user, INCIDENT_PERMISSIONS);
  const canFeedback = hasAnyPermission(user, FEEDBACK_PERMISSIONS);
  const canLessons = hasAnyPermission(user, SAFETY_ALERT_PERMISSIONS);
  const supabase = await createClient();
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());

  const types = [canIncident ? "INCIDENT" : null, canFeedback ? "FEEDBACK" : null].filter(Boolean) as string[];
  const recordsRes = types.length ? await supabase.from("records").select("id,record_type,lifecycle_status").in("record_type", types).eq("work_year", year) : { data: [] as any[] };
  const records = ((recordsRes.data ?? []) as any[]).filter((r) => !isOperationallyHiddenStatus(r.lifecycle_status));
  const incidentIds = records.filter((r) => r.record_type === "INCIDENT").map((r) => r.id);
  const feedbackIds = records.filter((r) => r.record_type === "FEEDBACK").map((r) => r.id);
  const [incRes, fbRes] = await Promise.all([
    incidentIds.length ? supabase.from("incidents").select("id,record_id,workflow_status,serious_event_flag,harm_status").in("record_id", incidentIds) : Promise.resolve({ data: [] as any[] }),
    feedbackIds.length ? supabase.from("feedback_records").select("id,record_id,workflow_status,response_due_at").in("record_id", feedbackIds) : Promise.resolve({ data: [] as any[] }),
  ]);
  const incidents = (incRes.data ?? []) as any[];
  const feedback = (fbRes.data ?? []) as any[];

  const status = (x: any) => String(x.workflow_status ?? "").toUpperCase();
  const openIncidents = incidents.filter((x) => !INCIDENT_CLOSED.has(status(x)));
  const investigating = openIncidents.filter((x) => INCIDENT_INVESTIGATION.has(status(x))).length;
  const triage = openIncidents.filter((x) => INCIDENT_TRIAGE.has(status(x))).length;
  const unclassified = openIncidents.filter((x) => !incidentHarmClassification(x.harm_status)).length;
  const seriousOpen = countSeriousOpenIncidents(incidents);
  const feedbackOpen = feedback.filter((x) => !["CLOSED", "CANCELLED"].includes(status(x)));
  const feedbackOverdue = feedbackOpen.filter((x) => isPastDue(x.response_due_at, today)).length;

  const chips: FlowChip[] = [
    ...(canIncident ? [
      { n: seriousOpen, tone: "danger" as const, text: `${seriousOpen} sự cố nghiêm trọng đang mở - ưu tiên điều tra/RCA`, href: "/incidents?filter=serious" },
      { n: triage, tone: "warning" as const, text: `${triage} sự cố chờ xác minh & phân loại`, href: "/incidents?filter=triage" },
      { n: unclassified, tone: "warning" as const, text: `${unclassified} hồ sơ chưa phân loại mức tổn hại`, href: "/incidents?filter=unclassified" },
    ] : []),
    ...(canFeedback ? [{ n: feedbackOverdue, tone: "danger" as const, text: `${feedbackOverdue} phản ánh quá hạn phản hồi`, href: "/incidents?kind=feedback&filter=feedback_overdue" }] : []),
  ];

  const intakeCount = (canIncident ? openIncidents.length : 0) + (canFeedback ? feedbackOpen.length : 0);
  const tabs: FlowTab[] = [
    ...(canIncident || canFeedback ? [{ key: "open", label: "Tiếp nhận & xử lý", href: canIncident ? "/incidents" : "/feedback", count: intakeCount }] : []),
    ...(canIncident ? [{ key: "investigating", label: "Điều tra / RCA", href: "/incidents?tab=investigating", count: investigating }] : []),
    ...(canLessons ? [{ key: "lessons", label: "Bài học / Cảnh báo", href: "/safety-alerts", count: null }] : []),
    ...(canIncident ? [{ key: "analytics", label: "Phân tích", href: "/incidents?tab=analytics", count: null }] : []),
  ];
  const tabActive = active === "closed" || active === "feedback" ? "open" : active;
  // Một danh sách chung: chọn loại (Tất cả / Sự cố / Phản ánh) và trạng thái (đang xử lý / đã đóng) ngay trên cùng một màn.
  const closedIncidents = incidents.length - openIncidents.length;
  const closedFeedback = feedback.length - feedbackOpen.length;
  const bothKinds = canIncident && canFeedback;
  const intakeHref = (k: IntakeKind, closed: boolean) => { const q = [k === "all" ? "" : `kind=${k}`, closed ? "tab=closed" : ""].filter(Boolean).join("&"); return `/incidents${q ? `?${q}` : ""}`; };
  const kindChips: { key: IntakeKind; label: string; count: number }[] = [
    { key: "all", label: "Tất cả", count: active === "closed" ? closedIncidents + closedFeedback : openIncidents.length + feedbackOpen.length },
    { key: "incident", label: "Sự cố", count: active === "closed" ? closedIncidents : openIncidents.length },
    { key: "feedback", label: "Phản ánh / Góp ý", count: active === "closed" ? closedFeedback : feedbackOpen.length },
  ];
  const showSwitch = (active === "open" || active === "closed") && bothKinds;

  return <>
    <WorkspaceFlowBar ariaLabel="Luồng việc Sự cố & Phản ánh" tabs={tabs} active={tabActive} chips={chips} emptyText="Không có sự cố hay phản ánh nào cần xử lý gấp." />
    {showSwitch ? <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", margin: "4px 0" }}>
      <div role="tablist" aria-label="Loại hồ sơ tiếp nhận" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {kindChips.map((item) => <Link key={item.key} role="tab" aria-selected={item.key === kind} className={`button ${item.key === kind ? "" : "secondary"}`} href={intakeHref(item.key, active === "closed")}>{item.label} ({item.count})</Link>)}
      </div>
      <span className="muted" aria-hidden="true">|</span>
      <div role="tablist" aria-label="Trạng thái xử lý" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Link role="tab" aria-selected={active === "open"} className={`button ${active === "open" ? "" : "secondary"}`} href={intakeHref(kind, false)}>Đang xử lý</Link>
        <Link role="tab" aria-selected={active === "closed"} className={`button ${active === "closed" ? "" : "secondary"}`} href={intakeHref(kind, true)}>Đã đóng</Link>
      </div>
    </div> : null}
  </>;
}
