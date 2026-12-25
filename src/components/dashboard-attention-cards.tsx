import Link from "next/link";
import { detectControlChartSignals } from "@/lib/indicator-anomaly";
import { detectDecliningTrend } from "@/lib/indicator-trend-warning";
import { summarizeDataGaps, totalDataGaps } from "@/lib/data-completeness";
import { createClient } from "@/lib/supabase/server";

// Hai thẻ gợi ý chỉ-đọc trên Dashboard: "Dữ liệu còn thiếu" và "Xu hướng chỉ số xấu dần".
// Không đổi gate/quyền; dữ liệu đi qua RLS của người dùng như các khối khác.
const MAX_IN = 400;

export async function DashboardAttentionCards({ year, recordIds, departmentId }: { year: number; recordIds: string[]; departmentId?: string | null }) {
  const supabase = await createClient();
  const ids = recordIds.slice(0, MAX_IN);

  const dept = (q: any, col: string) => (departmentId ? q.eq(col, departmentId) : q);
  const [actionsRes, findingsRes, capasRes, assignmentsRes] = await Promise.all([
    ids.length ? dept(supabase.from("actions").select("workflow_status,assignee_user_id,assignee_group_id,due_date,lead_department_id").in("record_id", ids), "lead_department_id") : Promise.resolve({ data: [] as any[] }),
    ids.length ? dept(supabase.from("findings").select("workflow_status,owner_user_id,due_date,lead_department_id").in("record_id", ids), "lead_department_id") : Promise.resolve({ data: [] as any[] }),
    ids.length ? dept(supabase.from("capas").select("workflow_status,owner_user_id,implementation_due_date,lead_department_id").in("record_id", ids), "lead_department_id") : Promise.resolve({ data: [] as any[] }),
    dept(supabase.from("indicator_assignments").select("id,indicator_version_id,department_id").eq("work_year", year), "department_id"),
  ]);

  const sources = summarizeDataGaps({ actions: (actionsRes.data ?? []) as any[], findings: (findingsRes.data ?? []) as any[], capas: (capasRes.data ?? []) as any[] });
  const gapTotal = totalDataGaps(sources);

  const assignments = (assignmentsRes.data ?? []) as any[];
  const assignmentIds = assignments.map((a) => a.id);
  const versionIds = Array.from(new Set(assignments.map((a) => a.indicator_version_id).filter(Boolean)));
  const [measRes, versionsRes] = await Promise.all([
    assignmentIds.length ? supabase.from("indicator_measurements").select("indicator_assignment_id,period_end,workflow_status,calculated_value").in("indicator_assignment_id", assignmentIds) : Promise.resolve({ data: [] as any[] }),
    versionIds.length ? supabase.from("indicator_definition_versions").select("id,indicator_definition_id,desired_direction").in("id", versionIds) : Promise.resolve({ data: [] as any[] }),
  ]);
  const versions = (versionsRes.data ?? []) as any[];
  const defIds = Array.from(new Set(versions.map((v) => v.indicator_definition_id).filter(Boolean)));
  const defsRes = defIds.length ? await supabase.from("indicator_definitions").select("id,code,name").in("id", defIds) : { data: [] as any[] };
  const versionMap = new Map(versions.map((v) => [v.id, v]));
  const defMap = new Map(((defsRes.data ?? []) as any[]).map((d) => [d.id, d]));
  const byAssignment = new Map<string, any[]>();
  for (const m of (measRes.data ?? []) as any[]) {
    const list = byAssignment.get(m.indicator_assignment_id) ?? [];
    list.push(m);
    byAssignment.set(m.indicator_assignment_id, list);
  }
  const warnings = assignments
    .map((a) => {
      const v = versionMap.get(a.indicator_version_id);
      const d = v ? defMap.get(v.indicator_definition_id) : null;
      const t = detectDecliningTrend(byAssignment.get(a.id) ?? [], v?.desired_direction);
      return t.declining && d ? { id: a.id, name: d.name || d.code, periods: t.periods } : null;
    })
    .filter(Boolean) as { id: string; name: string; periods: { period_end: string; value: number }[] }[];

  const anomalies = assignments
    .map((a) => {
      const v = versionMap.get(a.indicator_version_id);
      const d = v ? defMap.get(v.indicator_definition_id) : null;
      const r = detectControlChartSignals(byAssignment.get(a.id) ?? [], v?.desired_direction);
      return r.signals.length && d ? { id: a.id, name: d.name || d.code, signals: r.signals } : null;
    })
    .filter(Boolean) as { id: string; name: string; signals: { kind: string; message: string }[] }[];

  if (!gapTotal && !warnings.length && !anomalies.length) return null;

  return (
    <section className="dac-grid" aria-label="Gợi ý cần chú ý">
      <style>{`
        .dac-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px}
        .dac-card{background:#fff;border:1px solid #e1e9ec;border-radius:14px;padding:16px 18px;min-width:0}
        .dac-card h2{font-size:15px;margin:0 0 4px}
        .dac-card p{margin:0 0 10px;font-size:12px;color:#64748b}
        .dac-list{list-style:none;margin:0;padding:0;display:grid;gap:8px}
        .dac-list li{display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px 12px;font-size:13px;align-items:center}
        .dac-list a{color:#1d4ed8;text-decoration:none}
        .dac-chip{display:inline-block;border:1px solid #fde68a;background:#fffbeb;color:#92400e;border-radius:999px;padding:1px 8px;font-size:11px;margin-left:4px}
        .dac-trend{font-size:12px;color:#64748b;font-variant-numeric:tabular-nums}
      `}</style>
      {gapTotal ? (
        <article className="dac-card">
          <h2>Dữ liệu còn thiếu</h2>
          <p>Hồ sơ đang mở thiếu người phụ trách, hạn hoặc khoa/phòng. Bổ sung để cảnh báo quá hạn và độ phủ chính xác.</p>
          <ul className="dac-list">
            {sources.filter((s) => s.gaps.owner + s.gaps.due + s.gaps.department > 0).map((s) => (
              <li key={s.key}>
                <Link href={s.href}>{s.label} ({s.total} đang mở)</Link>
                <span>
                  {s.gaps.owner ? <span className="dac-chip">Thiếu người phụ trách {s.gaps.owner}</span> : null}
                  {s.gaps.due ? <span className="dac-chip">Thiếu hạn {s.gaps.due}</span> : null}
                  {s.gaps.department ? <span className="dac-chip">Thiếu khoa/phòng {s.gaps.department}</span> : null}
                </span>
              </li>
            ))}
          </ul>
        </article>
      ) : null}
      {warnings.length ? (
        <article className="dac-card">
          <h2>Chỉ số có xu hướng xấu dần</h2>
          <p>3 kỳ đã xác minh liên tiếp đi theo chiều xấu hơn, kể cả khi kỳ mới nhất còn đạt mục tiêu.</p>
          <ul className="dac-list">
            {warnings.slice(0, 5).map((w) => (
              <li key={w.id}>
                <Link href="/indicators">{w.name}</Link>
                <span className="dac-trend">{w.periods.map((p) => p.value).join(" → ")}</span>
              </li>
            ))}
          </ul>
          {warnings.length > 5 ? <p style={{ marginTop: 8 }}>và {warnings.length - 5} chỉ số khác tại <Link href="/indicators">Chỉ số chất lượng</Link>.</p> : null}
        </article>
      ) : null}
      {anomalies.length ? (
        <article className="dac-card">
          <h2>Chỉ số lệch bất thường</h2>
          <p>Phát hiện bằng biểu đồ kiểm soát trên các kỳ đã xác minh (cần từ 8 kỳ): kỳ mới nhất lệch quá 3 độ lệch chuẩn, hoặc 7 kỳ liền nằm phía xấu của đường trung bình.</p>
          <ul className="dac-list">
            {anomalies.slice(0, 5).map((w) => (
              <li key={w.id}>
                <Link href="/indicators">{w.name}</Link>
                <span className="dac-trend">{w.signals.map((x) => x.message).join("; ")}</span>
              </li>
            ))}
          </ul>
          {anomalies.length > 5 ? <p style={{ marginTop: 8 }}>và {anomalies.length - 5} chỉ số khác tại <Link href="/indicators">Chỉ số chất lượng</Link>.</p> : null}
        </article>
      ) : null}
    </section>
  );
}
