import type { SupabaseClient } from "@supabase/supabase-js";
import { userHasPermission } from "./notification-sync";
import { docReminderMilestone } from "./incoming-doc-suggestions";
import { digestSummary, healthSummary } from "./digest-text";
import { SERIOUS_INCIDENT_RCA_HOURS, seriousIncidentPhase } from "./serious-incident-phase";

type AdminClient = SupabaseClient<any, any, any>;

/**
 * Chuỗi sự cố nghiêm trọng: báo người có quyền điều phối sự cố (incident.triage) ngay khi có sự cố
 * nghiêm trọng đang mở, và nhắc lại khi quá 72 giờ chưa đóng (cần RCA + CAPA).
 */
export async function syncSeriousIncidentChainForUser(admin: AdminClient, userId: string) {
  if (!(await userHasPermission(admin, userId, "incident.triage"))) return { created: 0, candidates: 0 };
  const { data: profile } = await admin.from("profiles").select("organization_id").eq("user_id", userId).maybeSingle();
  if (!profile?.organization_id) return { created: 0, candidates: 0 };

  const { data: rows, error } = await admin
    .from("incidents")
    .select("id,record_id,summary,workflow_status,serious_event_flag,reported_at,occurred_at,records!inner(organization_id,record_code)")
    .eq("serious_event_flag", true)
    .eq("records.organization_id", profile.organization_id)
    .limit(200);
  if (error) return { error: error.message };

  const now = Date.now();
  const payload: any[] = [];
  for (const row of (rows ?? []) as any[]) {
    const phase = seriousIncidentPhase(row, now);
    if (!phase) continue;
    const code = row.records?.record_code || "Sự cố";
    const overdue = phase === "RCA_OVERDUE";
    payload.push({
      recipient_user_id: userId,
      notification_type: overdue ? "SERIOUS_INCIDENT_RCA_OVERDUE" : "SERIOUS_INCIDENT_NEW",
      priority: "HIGH",
      title: overdue ? "Sự cố nghiêm trọng quá 72 giờ chưa đóng" : "Sự cố nghiêm trọng cần xử lý",
      message: overdue
        ? `${code}: đã quá ${SERIOUS_INCIDENT_RCA_HOURS} giờ. Hoàn tất phân tích nguyên nhân gốc (RCA) và tạo CAPA trước khi đóng.`
        : `${code}: ${String(row.summary || "").slice(0, 120)} — cần điều tra, RCA và báo Ban Giám đốc.`,
      target_record_id: row.record_id,
      target_route: `/incidents/${row.record_id}`,
      notification_event_key: `${overdue ? "serious_incident_rca_overdue" : "serious_incident_new"}:${row.id}`,
      is_read: false,
    });
  }
  if (!payload.length) return { created: 0, candidates: 0 };
  const { data: inserted, error: insertError } = await admin.from("notifications").upsert(payload, { onConflict: "recipient_user_id,notification_event_key", ignoreDuplicates: true }).select("id");
  if (insertError) return { error: insertError.message };
  return { created: inserted?.length || 0, candidates: payload.length };
}

function todayKey() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
}
function mondayOf(key: string) {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
async function pushOne(admin: AdminClient, row: any) {
  const { data, error } = await admin.from("notifications").upsert([row], { onConflict: "recipient_user_id,notification_event_key", ignoreDuplicates: true }).select("id");
  if (error) return { error: error.message };
  return { created: data?.length || 0, candidates: 1 };
}

/** #6: tóm tắt sức khỏe dữ liệu hằng ngày cho quản trị hệ thống. */
export async function syncDataHealthForUser(admin: AdminClient, userId: string) {
  if (!(await userHasPermission(admin, userId, "system.manage"))) return { created: 0, candidates: 0 };
  const { data: me } = await admin.from("profiles").select("organization_id").eq("user_id", userId).maybeSingle();
  const org = me?.organization_id;
  if (!org) return { created: 0, candidates: 0 };
  const today = todayKey();
  const [profiles, depts, docs] = await Promise.all([
    admin.from("profiles").select("primary_department_id").eq("organization_id", org).eq("is_active", true),
    admin.from("departments").select("id").eq("organization_id", org).eq("is_active", true),
    admin.from("incoming_documents").select("id", { count: "exact", head: true }).eq("organization_id", org).is("completed_at", null).lt("due_date", today),
  ]);
  if (profiles.error) return { error: profiles.error.message };
  if (depts.error) return { error: depts.error.message };
  const staffed = new Set((profiles.data ?? []).map((p: any) => p.primary_department_id).filter(Boolean));
  const text = healthSummary({
    usersNoDepartment: (profiles.data ?? []).filter((p: any) => !p.primary_department_id).length,
    departmentsNoStaff: (depts.data ?? []).filter((d: any) => !staffed.has(d.id)).length,
    docsOverdue: docs.count ?? 0,
  });
  if (!text) return { created: 0, candidates: 0 };
  return pushOne(admin, {
    recipient_user_id: userId,
    notification_type: "DATA_HEALTH",
    priority: "NORMAL",
    title: "Sức khỏe dữ liệu hệ thống",
    message: text,
    target_record_id: null,
    target_route: "/admin/users",
    notification_event_key: `data_health:${userId}:${today}`,
    is_read: false,
  });
}

/** #7: bản tin tuần cho lãnh đạo chất lượng (mỗi thứ Hai một thông báo). */
export async function syncLeadershipDigestForUser(admin: AdminClient, userId: string) {
  if (!(await userHasPermission(admin, userId, "quality.manage"))) return { created: 0, candidates: 0 };
  const { data: me } = await admin.from("profiles").select("organization_id").eq("user_id", userId).maybeSingle();
  const org = me?.organization_id;
  if (!org) return { created: 0, candidates: 0 };
  const today = todayKey();
  const [inc, capa, docs, emr] = await Promise.all([
    admin.from("incidents").select("workflow_status,records!inner(organization_id)").eq("serious_event_flag", true).eq("records.organization_id", org).limit(500),
    admin.from("capas").select("workflow_status,implementation_due_date,records!inner(organization_id)").eq("records.organization_id", org).lt("implementation_due_date", today).limit(500),
    admin.from("incoming_documents").select("id", { count: "exact", head: true }).eq("organization_id", org).is("completed_at", null).lt("due_date", today),
    admin.from("emr_rollout_items").select("status,evidence_url,verified_at").eq("organization_id", org).eq("is_go_live_gate", true).limit(1000),
  ]);
  const err = inc.error || capa.error || docs.error || emr.error;
  if (err) return { error: err.message };
  const closed = new Set(["CLOSED", "CANCELLED", "REJECTED", "COMPLETED"]);
  const text = digestSummary({
    openSerious: (inc.data ?? []).filter((r: any) => !closed.has(String(r.workflow_status).toUpperCase())).length,
    capaOverdue: (capa.data ?? []).filter((r: any) => !closed.has(String(r.workflow_status).toUpperCase())).length,
    docsOverdue: docs.count ?? 0,
    emrGateOpen: (emr.data ?? []).filter((r: any) => !(r.status === "DONE" && r.evidence_url && r.verified_at)).length,
  });
  return pushOne(admin, {
    recipient_user_id: userId,
    notification_type: "LEADERSHIP_DIGEST",
    priority: "NORMAL",
    title: "Bản tin chất lượng tuần",
    message: text,
    target_record_id: null,
    target_route: "/dashboard",
    notification_event_key: `leadership_digest:${userId}:${mondayOf(today)}`,
    is_read: false,
  });
}

/** #4: nhắc 3 mốc (7 ngày, 3 ngày, đến hạn) cho công văn đến chưa hoàn thành. */
export async function syncIncomingDocMilestonesForUser(admin: AdminClient, userId: string) {
  if (!(await userHasPermission(admin, userId, "incoming_documents.manage"))) return { created: 0, candidates: 0 };
  const { data: me } = await admin.from("profiles").select("organization_id").eq("user_id", userId).maybeSingle();
  if (!me?.organization_id) return { created: 0, candidates: 0 };
  const today = todayKey();
  const { data, error } = await admin.from("incoming_documents").select("id,summary,document_no,due_date").eq("organization_id", me.organization_id).is("completed_at", null).not("due_date", "is", null).gte("due_date", today).limit(500);
  if (error) return { error: error.message };
  const payload: any[] = [];
  for (const d of (data ?? []) as any[]) {
    const days = Math.round((Date.parse(`${d.due_date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
    const m = docReminderMilestone(days);
    if (m === null) continue;
    payload.push({
      recipient_user_id: userId,
      notification_type: "INCOMING_DOC_MILESTONE",
      priority: m === 0 ? "HIGH" : "NORMAL",
      title: m === 0 ? "Công văn đến hạn hôm nay" : `Công văn còn ${m} ngày đến hạn`,
      message: `${d.document_no || "Công văn"}: ${String(d.summary || "").slice(0, 120)}`,
      target_record_id: null,
      target_route: "/incoming-documents",
      notification_event_key: `incoming_doc_milestone:${d.id}:${m}`,
      is_read: false,
    });
  }
  if (!payload.length) return { created: 0, candidates: 0 };
  const { data: inserted, error: e2 } = await admin.from("notifications").upsert(payload, { onConflict: "recipient_user_id,notification_event_key", ignoreDuplicates: true }).select("id");
  if (e2) return { error: e2.message };
  return { created: inserted?.length || 0, candidates: payload.length };
}
