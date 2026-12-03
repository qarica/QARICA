import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { requirePermission, requireUserContext } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { buildClassOptions } from "@/lib/procedure-training-detail-nav";
import { buildTopicCompletion, topicKeyFor, type TopicAttendee } from "@/lib/procedure-training-topic-rollup";
import { createClient } from "@/lib/supabase/server";

const SELECT = "id,procedure_code,procedure_name,effective_date,session_1_time,status,created_at,document_publication_id,pass_threshold";
const STATUS_LABEL = { pass: "Đạt", fail: "Chưa đạt", none: "Chưa có kết quả" } as const;
const STATUS_TONE = { pass: "success", fail: "danger", none: "muted" } as const;

// Tổng hợp MỌI lớp cùng chủ đề/mã gốc vào 1 màn: số liệu từng lớp + danh sách nhân sự gộp (không trùng người).
export default async function ProcedureTrainingSummaryPage({ params }: { params: Promise<{ id: string }> }) {
  const { user } = await requireUserContext();
  requirePermission(user, "procedure_training.view");
  const { id } = await params;
  const supabase = await createClient();

  const { data: current } = await supabase.from("procedure_trainings").select(SELECT).eq("id", id).eq("organization_id", user.organizationId).maybeSingle();
  if (!current) notFound();
  const { data: candidates } = await supabase.from("procedure_trainings").select(SELECT).eq("organization_id", user.organizationId).order("created_at", { ascending: true }).limit(300);
  const key = topicKeyFor(current);
  const classes = (candidates ?? []).filter((t) => topicKeyFor(t) === key);
  if (!classes.some((c) => c.id === current.id)) classes.push(current);
  const options = buildClassOptions(current, classes);
  const labelById = new Map(options.map((o) => [o.id, o.label]));
  const classIds = classes.map((c) => c.id);

  const [attRes, roundRes] = await Promise.all([
    supabase.from("procedure_training_attendees").select("id,training_id,employee_code,employee_name,department,job_title,attended").in("training_id", classIds),
    supabase.from("procedure_training_rounds").select("id,training_id,sort_order,round_date").in("training_id", classIds),
  ]);
  const attendees = (attRes.data ?? []) as TopicAttendee[];
  const attendeeIds = attendees.map((a) => a.id);
  const { data: resultRows } = attendeeIds.length ? await supabase.from("procedure_training_results").select("attendee_id,round_id,score").in("attendee_id", attendeeIds) : { data: [] as { attendee_id: string; round_id: string; score: number | null }[] };
  const roundsByTraining = new Map<string, { id: string; sort_order: number; round_date: string | null }[]>();
  for (const r of roundRes.data ?? []) roundsByTraining.set(r.training_id, [...(roundsByTraining.get(r.training_id) || []), { id: r.id, sort_order: r.sort_order, round_date: r.round_date }]);
  const resultsByAttendeeId = new Map<string, { round_id: string; score: number | null }[]>();
  for (const r of resultRows ?? []) resultsByAttendeeId.set(r.attendee_id, [...(resultsByAttendeeId.get(r.attendee_id) || []), { round_id: r.round_id, score: r.score }]);

  const rollup = buildTopicCompletion(classes, attendees, roundsByTraining, resultsByAttendeeId);
  const pass = rollup.filter((r) => r.status === "pass").length;
  const fail = rollup.filter((r) => r.status === "fail").length;
  const none = rollup.length - pass - fail;
  const totalRegistrations = attendees.length;
  const totalAttended = attendees.filter((a) => a.attended).length;
  const pct = rollup.length ? Math.round((pass / rollup.length) * 100) : 0;

  const perClass = classes.map((c) => {
    const rows = attendees.filter((a) => a.training_id === c.id);
    const r = buildTopicCompletion([c], rows, roundsByTraining, resultsByAttendeeId);
    return { c, total: rows.length, attended: rows.filter((a) => a.attended).length, pass: r.filter((x) => x.status === "pass").length, fail: r.filter((x) => x.status === "fail").length };
  });
  const byDept = new Map<string, { total: number; pass: number }>();
  for (const r of rollup) {
    const k = r.department?.trim() || "Chưa rõ đơn vị";
    const d = byDept.get(k) ?? { total: 0, pass: 0 };
    d.total += 1;
    if (r.status === "pass") d.pass += 1;
    byDept.set(k, d);
  }
  const deptRows = Array.from(byDept.entries()).sort((a, b) => b[1].total - a[1].total);

  return (
    <div className="page-stack">
      <PageHeader eyebrow="PHỔ BIẾN & ĐÀO TẠO" title={`Tổng hợp: ${current.procedure_name}`} description={`Gộp ${classes.length} lớp cùng chủ đề${current.procedure_code ? ` (mã ${current.procedure_code.replace(/\.\d+$/, "")})` : ""} - số liệu từng lớp và danh sách nhân sự không trùng người.`} icon="book-open" />
      <p><Link className="table-link" href={`/procedure-trainings/${current.id}`}>← Về chi tiết lớp</Link></p>
      <section className="panel">
        <div className="panel-title"><h2>Số liệu tổng</h2></div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Số lớp</th><th>Lượt đăng ký (cộng các lớp)</th><th>Lượt có mặt</th><th>Nhân sự không trùng</th><th>Đạt</th><th>Chưa đạt</th><th>Chưa có kết quả</th><th>Tỷ lệ đạt</th></tr></thead>
            <tbody><tr><td>{classes.length}</td><td>{totalRegistrations}</td><td>{totalAttended}</td><td>{rollup.length}</td><td>{pass}</td><td>{fail}</td><td>{none}</td><td>{pct}%</td></tr></tbody>
          </table>
        </div>
      </section>
      <section className="panel">
        <div className="panel-title"><h2>Theo từng lớp</h2></div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Lớp</th><th>Mã</th><th>Ngày hiệu lực</th><th>Nhân sự</th><th>Có mặt</th><th>Đạt</th><th>Chưa đạt</th></tr></thead>
            <tbody>
              {perClass.map(({ c, total, attended, pass: p, fail: f }) => (
                <tr key={c.id}>
                  <td><Link className="table-link" href={`/procedure-trainings/${c.id}`}>{labelById.get(c.id) ?? c.procedure_name}</Link></td>
                  <td>{c.procedure_code || "-"}</td><td>{formatDate(c.effective_date)}</td><td>{total}</td><td>{attended}</td><td>{p}</td><td>{f}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="panel">
        <div className="panel-title"><h2>Theo khoa/phòng (gộp các lớp)</h2></div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Khoa/phòng</th><th>Nhân sự</th><th>Đạt</th><th>Tỷ lệ đạt</th></tr></thead>
            <tbody>{deptRows.map(([name, d]) => <tr key={name}><td>{name}</td><td>{d.total}</td><td>{d.pass}</td><td>{d.total ? Math.round((d.pass / d.total) * 100) : 0}%</td></tr>)}</tbody>
          </table>
        </div>
      </section>
      <section className="panel">
        <div className="panel-title"><h2>Danh sách nhân sự gộp ({rollup.length})</h2></div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>STT</th><th>Họ tên</th><th>Mã NV</th><th>Đơn vị</th><th>Chức danh</th><th>Kết quả</th><th>Đạt ở lớp</th><th>Số lần tham gia</th></tr></thead>
            <tbody>
              {rollup.map((r, i) => (
                <tr key={r.key}>
                  <td>{i + 1}</td><td>{r.employeeName}</td><td>{r.employeeCode || "-"}</td><td>{r.department || "-"}</td><td>{r.jobTitle || "-"}</td>
                  <td><span className={`status-badge ${STATUS_TONE[r.status]}`}>{STATUS_LABEL[r.status]}</span></td>
                  <td>{r.passedTraining ? `${labelById.get(r.passedTraining.trainingId) ?? r.passedTraining.procedureName}${r.passedTraining.effectiveDate ? ` · ${formatDate(r.passedTraining.effectiveDate)}` : ""}` : "-"}</td>
                  <td>{r.attemptCount}</td>
                </tr>
              ))}
              {!rollup.length ? <tr><td colSpan={8} className="empty-state compact">Chưa có nhân sự nào.</td></tr> : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
