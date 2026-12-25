import Link from "next/link";
import { KpiCard } from "@/components/kpi-card";
import { HsbaPie, type PieSegment } from "@/components/hsba-report-pie";
import { hsbaAuditHref } from "@/lib/hsba-audit-routes";
import { INTERNAL_AUDIT_TYPE_LABEL, type InternalAuditType } from "@/lib/internal-audit-types";
import { requireUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { TQM_CHART_CSS } from "@/lib/tqm-chart-css";

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const PRESETS = [
  { key: "thang-nay", label: "Tháng này" },
  { key: "quy-nay", label: "Quý này" },
  { key: "6-thang", label: "6 tháng gần nhất" },
  { key: "nam-nay", label: "Năm nay" },
  { key: "tat-ca", label: "Toàn bộ thời gian" },
] as const;

// Màu theo ý nghĩa: đạt xanh lá, một phần cam, không đạt đỏ, không áp dụng xám (luôn có nhãn + số, không chỉ dựa vào màu).
const RESULT_COLOR = { PASS: "#22a45a", PARTIAL: "#f08a1c", FAIL: "#e5484d", NA: "#93a1a6" };
const DEPT_COLORS = ["#12a07e", "#0b8a7f", "#c9860a", "#7c4dde", "#d03b3b", "#12a07e", "#93a1a6"];

function nowPeriod() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date()).slice(0, 7);
}
function addMonths(period: string, delta: number) {
  const [y, m] = period.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}
// Giai đoạn là khoảng tháng tùy chọn (không bắt buộc đúng một tháng); không chọn gì thì lấy "Năm nay".
function resolveRange(sp: { preset?: string; from?: string; to?: string; period?: string }) {
  const cur = nowPeriod();
  const year = cur.slice(0, 4);
  if (MONTH_RE.test(String(sp.period)) && !sp.from && !sp.to) return { from: String(sp.period), to: String(sp.period), preset: "" };
  if (MONTH_RE.test(String(sp.from)) || MONTH_RE.test(String(sp.to))) {
    let from = MONTH_RE.test(String(sp.from)) ? String(sp.from) : null;
    let to = MONTH_RE.test(String(sp.to)) ? String(sp.to) : null;
    if (from && to && from > to) [from, to] = [to, from];
    return { from, to, preset: "" };
  }
  const preset = PRESETS.some((p) => p.key === sp.preset) ? String(sp.preset) : "nam-nay";
  if (preset === "tat-ca") return { from: null, to: null, preset };
  if (preset === "thang-nay") return { from: cur, to: cur, preset };
  if (preset === "6-thang") return { from: addMonths(cur, -5), to: cur, preset };
  if (preset === "quy-nay") {
    const qStart = Math.floor((Number(cur.slice(5)) - 1) / 3) * 3 + 1;
    const from = `${year}-${String(qStart).padStart(2, "0")}`;
    return { from, to: addMonths(from, 2), preset };
  }
  return { from: `${year}-01`, to: `${year}-12`, preset };
}
const chunk = <T,>(arr: T[], size: number) => Array.from({ length: Math.ceil(arr.length / size) }, (_, i) => arr.slice(i * size, i * size + size));
const FINDING_STATUS_LABEL: Record<string, string> = {
  OPEN: "Chưa gửi khoa",
  SENT_TO_DEPT: "Chờ khoa phản hồi",
  DEPT_ACKNOWLEDGED: "Khoa đã xác nhận",
  DEPT_DISPUTED: "Khoa phản đối",
  HEAD_APPROVED: "Lãnh đạo đã duyệt",
  RESOLVED: "Đã khắc phục",
};

export async function HsbaReportView({ type, searchParams }: { type: InternalAuditType; searchParams: Promise<{ preset?: string; from?: string; to?: string; period?: string }> }) {
  const { user } = await requireUserContext();
  const range = resolveRange(await searchParams);
  const supabase = await createClient();

  let auditQuery = supabase
    .from("hsba_audits")
    .select("id,department_id,overall_result,record_reference")
    .eq("organization_id", user.organizationId)
    .eq("audit_type", type)
    .limit(5000);
  if (range.from) auditQuery = auditQuery.gte("period", range.from);
  if (range.to) auditQuery = auditQuery.lte("period", range.to);
  const [auditsRes, departmentsRes] = await Promise.all([auditQuery, supabase.from("departments").select("id,name")]);
  const audits = (auditsRes.data ?? []) as any[];
  const departmentName = new Map(((departmentsRes.data ?? []) as any[]).map((d) => [d.id, d.name as string]));
  const auditDept = new Map(audits.map((a) => [a.id, a.department_id as string]));
  const auditIds = audits.map((a) => a.id as string);

  // Danh sách id dài nên tách lô để không vượt giới hạn độ dài URL của PostgREST.
  const itemRows: { audit_id: string; result: string }[] = [];
  for (const ids of chunk(auditIds, 100)) {
    const res = await supabase.from("hsba_audit_item_results").select("audit_id,result").in("audit_id", ids).limit(20000);
    itemRows.push(...((res.data ?? []) as any[]));
  }
  const findings: { department_id: string; owner_user_id: string | null; status: string }[] = [];
  if (type === "HSBA") {
    for (const ids of chunk(auditIds, 100)) {
      const res = await supabase.from("hsba_audit_findings").select("department_id,owner_user_id,status").in("audit_id", ids).limit(20000);
      findings.push(...((res.data ?? []) as any[]));
    }
  }
  const ownerIds = Array.from(new Set(findings.map((f) => f.owner_user_id).filter(Boolean))) as string[];
  const ownersRes = ownerIds.length ? await supabase.from("profiles").select("user_id,full_name,email").in("user_id", ownerIds) : { data: [] as any[] };
  const ownerName = new Map((ownersRes.data ?? []).map((p: any) => [p.user_id, p.full_name || p.email || p.user_id]));

  const auditCount = (r: string) => audits.filter((a) => a.overall_result === r).length;
  const passA = auditCount("PASS");
  const partialA = auditCount("PARTIAL");
  const failA = auditCount("FAIL");
  const itemCount = (r: string) => itemRows.filter((i) => i.result === r).length;
  const passI = itemCount("PASS");
  const partialI = itemCount("PARTIAL");
  const failI = itemCount("FAIL");
  const naI = itemCount("NA");
  const gradedI = passI + partialI + failI;
  const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 100)}%` : "-");

  // Theo khoa: số lượt kiểm, tiêu chí chưa đạt (Một phần + Không đạt) và tỷ lệ đạt.
  const byDept = new Map<string, { audits: number; bad: number; pass: number; graded: number }>();
  const dept = (id: string) => {
    if (!byDept.has(id)) byDept.set(id, { audits: 0, bad: 0, pass: 0, graded: 0 });
    return byDept.get(id)!;
  };
  for (const a of audits) dept(a.department_id).audits++;
  for (const i of itemRows) {
    const id = auditDept.get(i.audit_id);
    if (!id || i.result === "NA") continue;
    const row = dept(id);
    row.graded++;
    if (i.result === "PASS") row.pass++;
    else row.bad++;
  }
  const deptRows = Array.from(byDept.entries()).map(([id, v]) => ({ id, name: departmentName.get(id) || "-", ...v })).sort((a, b) => b.bad - a.bad || b.audits - a.audits);
  const deptSegments: PieSegment[] = deptRows.filter((d) => d.bad > 0).slice(0, 6).map((d, i) => ({ label: d.name, value: d.bad, color: DEPT_COLORS[i] }));
  const restBad = deptRows.filter((d) => d.bad > 0).slice(6).reduce((s, d) => s + d.bad, 0);
  if (restBad) deptSegments.push({ label: "Khoa khác", value: restBad, color: DEPT_COLORS[6] });

  const findingStatusSegments: PieSegment[] = Object.keys(FINDING_STATUS_LABEL)
    .map((key, i) => ({ label: FINDING_STATUS_LABEL[key], value: findings.filter((f) => f.status === key).length, color: DEPT_COLORS[i % DEPT_COLORS.length] }));
  const violationsByUser = new Map<string, number>();
  for (const f of findings) if (f.owner_user_id) violationsByUser.set(f.owner_user_id, (violationsByUser.get(f.owner_user_id) || 0) + 1);
  const repeatOffenders = Array.from(violationsByUser.entries()).filter(([, n]) => n >= 2);

  const rangeLabel = range.from || range.to ? `${range.from ? range.from : "..."} → ${range.to ? range.to : "..."}` : "toàn bộ thời gian";
  const base = hsbaAuditHref(type, "report");
  const exportParams = new URLSearchParams({ audit_type: type });
  if (range.from) exportParams.set("from", range.from);
  if (range.to) exportParams.set("to", range.to);
  const scaleNote = type === "QTKT_NOI_TRU" ? "Thang chấm: Có = Đạt, Không = Không đạt, Sai = Một phần." : "";

  return (
    <div className="hsba-report">
      <section className="panel hsba-report-filter">
        <div className="panel-title">
          <div>
            <h2>Giai đoạn báo cáo</h2>
            <p>{INTERNAL_AUDIT_TYPE_LABEL[type]} · {rangeLabel}. Chọn nhanh hoặc nhập khoảng tháng bất kỳ - không bắt buộc theo từng tháng.</p>
          </div>
        </div>
        <div className="hsba-report-presets">
          {PRESETS.map((p) => (
            <Link key={p.key} href={`${base}?preset=${p.key}`} className={`hsba-report-chip${range.preset === p.key ? " active" : ""}`}>{p.label}</Link>
          ))}
        </div>
        <form className="hsba-report-range" action={base}>
          <label>Từ tháng <input className="input" type="month" name="from" defaultValue={range.from || ""} /></label>
          <label>Đến tháng <input className="input" type="month" name="to" defaultValue={range.to || ""} /></label>
          <button type="submit" className="button secondary small">Xem</button>
          <a className="button tertiary small hsba-excel-label" href={`/api/hsba-audit/audits/export?${exportParams.toString()}`}>Xuất Excel</a>
        </form>
      </section>

      <section className="kpi-grid">
        <KpiCard icon="search-check" tone="blue" label="Lượt kiểm tra" value={audits.length} />
        <KpiCard icon="file-text" tone="blue" label="Hồ sơ đã kiểm" value={new Set(audits.map((a) => a.record_reference)).size} />
        <KpiCard icon="badge-check" tone="green" label="Tỷ lệ tiêu chí đạt" value={pct(passI, gradedI)} />
        {type === "HSBA" ? <KpiCard icon="shield-alert" tone="red" label="Lỗi gửi khoa" value={findings.length} /> : <KpiCard icon="circle-alert" tone="red" label="Tiêu chí chưa đạt" value={partialI + failI} />}
      </section>
      {scaleNote ? <p className="subline">{scaleNote}</p> : null}

      <div className="hsba-report-pies">
        <section className="panel">
          <div className="panel-title"><h2>Kết quả lượt kiểm</h2></div>
          <HsbaPie
            centerValue={pct(passA, audits.length)}
            centerLabel="lượt đạt"
            segments={[
              { label: "Đạt", value: passA, color: RESULT_COLOR.PASS },
              ...(type !== "HSBA" ? [{ label: "Đạt một phần", value: partialA, color: RESULT_COLOR.PARTIAL }] : []),
              { label: "Chưa đạt", value: failA + (type === "HSBA" ? partialA : 0), color: RESULT_COLOR.FAIL },
            ]}
          />
        </section>
        <section className="panel">
          <div className="panel-title"><h2>Kết quả từng tiêu chí</h2></div>
          <HsbaPie
            centerValue={pct(passI, gradedI)}
            centerLabel="tiêu chí đạt"
            segments={[
              { label: "Đạt", value: passI, color: RESULT_COLOR.PASS },
              { label: "Đạt một phần", value: partialI, color: RESULT_COLOR.PARTIAL },
              { label: "Không đạt", value: failI, color: RESULT_COLOR.FAIL },
              { label: "Không áp dụng", value: naI, color: RESULT_COLOR.NA },
            ]}
          />
        </section>
        <section className="panel">
          <div className="panel-title"><h2>Tiêu chí chưa đạt theo khoa/phòng</h2></div>
          <HsbaPie centerValue={String(partialI + failI)} centerLabel="tiêu chí" segments={deptSegments} emptyText="Không có tiêu chí chưa đạt trong giai đoạn này." />
        </section>
        {type === "HSBA" ? (
          <section className="panel">
            <div className="panel-title"><h2>Lỗi theo trạng thái xử lý</h2></div>
            <HsbaPie centerValue={String(findings.length)} centerLabel="lỗi" segments={findingStatusSegments} emptyText="Không có lỗi nào trong giai đoạn này." />
          </section>
        ) : null}
      </div>

      <section className="panel">
        <div className="panel-title"><h2>Chi tiết theo khoa/phòng</h2></div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Khoa/Phòng</th>
                <th style={{ width: 110 }}>Lượt kiểm</th>
                <th style={{ width: 130 }}>Tiêu chí chưa đạt</th>
                <th style={{ width: 120 }}>Tỷ lệ đạt</th>
              </tr>
            </thead>
            <tbody>
              {deptRows.map((d) => (
                <tr key={d.id}>
                  <td>{d.name}</td>
                  <td>{d.audits}</td>
                  <td>{d.bad}</td>
                  <td>{pct(d.pass, d.graded)}</td>
                </tr>
              ))}
              {!deptRows.length ? (
                <tr><td colSpan={4} className="empty-state compact">Chưa có lượt kiểm nào trong giai đoạn này.</td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      {type === "HSBA" ? (
        <section className="panel">
          <div className="panel-title"><h2>Nhân viên vi phạm lặp lại (≥2 lần trong giai đoạn) - gửi Phòng Nhân sự</h2></div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nhân viên</th>
                  <th style={{ width: 140 }}>Số lần vi phạm</th>
                </tr>
              </thead>
              <tbody>
                {repeatOffenders.map(([userId, count]) => (
                  <tr key={userId}>
                    <td>{ownerName.get(userId) || userId}</td>
                    <td>{count}</td>
                  </tr>
                ))}
                {!repeatOffenders.length ? (
                  <tr><td colSpan={2} className="empty-state compact">Chưa có dữ liệu - cần gán &quot;nhân viên phụ trách&quot; vào từng lỗi để báo cáo này đầy đủ.</td></tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
      <style>{TQM_CHART_CSS}</style>
    </div>
  );
}
