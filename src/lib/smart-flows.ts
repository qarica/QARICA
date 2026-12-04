import type { SupabaseClient } from "@supabase/supabase-js";
import { userHasPermission } from "./notification-sync";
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
