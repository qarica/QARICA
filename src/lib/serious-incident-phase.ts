const CLOSED = new Set(["CLOSED", "CANCELLED", "REJECTED"]);
export const SERIOUS_INCIDENT_RCA_HOURS = 72;

/** Thuần: phân loại một sự cố nghiêm trọng đang mở theo thời gian đã trôi qua. */
export function seriousIncidentPhase(row: { workflow_status?: string | null; serious_event_flag?: boolean | null; reported_at?: string | null; occurred_at?: string | null }, nowMs: number) {
  if (!row.serious_event_flag) return null;
  if (CLOSED.has(String(row.workflow_status || "").toUpperCase())) return null;
  const base = Date.parse(String(row.reported_at || row.occurred_at || ""));
  if (!Number.isFinite(base)) return "NEW" as const;
  const hours = (nowMs - base) / 3_600_000;
  return hours >= SERIOUS_INCIDENT_RCA_HOURS ? ("RCA_OVERDUE" as const) : ("NEW" as const);
}

