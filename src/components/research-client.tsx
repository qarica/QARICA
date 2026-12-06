"use client";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { NumberedPager as Pager } from "@/components/numbered-pager";
import { VnDateInput } from "@/components/vn-date-input";
import { LEVEL_LABEL, RESEARCH_LEVELS, RESEARCH_STATUSES, RESEARCH_STATUS_LABEL, type Research, type ResearchStatus } from "@/lib/research";

type Dept = { id: string; name: string };
type Summary = { ongoing: number; ethics_review: number; completed: number; published: number };
const STATUS_TONE: Record<string, string> = { PROPOSED: "muted", ETHICS_REVIEW: "warning", APPROVED: "info", ONGOING: "info", COMPLETED: "success", PUBLISHED: "success", CANCELLED: "muted" };
const NEXT: Record<ResearchStatus, { to: ResearchStatus; label: string }[]> = {
  PROPOSED: [{ to: "ETHICS_REVIEW", label: "Gửi hội đồng đạo đức" }, { to: "APPROVED", label: "Duyệt" }],
  ETHICS_REVIEW: [{ to: "APPROVED", label: "Duyệt" }],
  APPROVED: [{ to: "ONGOING", label: "Bắt đầu thực hiện" }],
  ONGOING: [{ to: "COMPLETED", label: "Nghiệm thu" }],
  COMPLETED: [{ to: "PUBLISHED", label: "Ghi nhận công bố" }],
  PUBLISHED: [], CANCELLED: [],
};
const dmy = (v: string | null | undefined) => (v ? v.split("-").reverse().join("/") : "—");
async function call(url: string, method: string, body?: unknown) {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Thao tác không thành công.");
  return json;
}
function useDebounced<T>(value: T, ms = 300) { const [v, setV] = useState(value); useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]); return v; }

export function ResearchClient({ departments, canManage }: { departments: Dept[]; canManage: boolean }) {
  const [rows, setRows] = useState<Research[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [level, setLevel] = useState("");
  const [q, setQ] = useState("");
  const dq = useDebounced(q);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [form, setForm] = useState<Partial<Research> | null>(null);
  const [step, setStep] = useState<{ row: Research; to: ResearchStatus; extra: Record<string, any> } | null>(null);
  const [openId, setOpenId] = useState("");
  const deptName = useMemo(() => new Map(departments.map((d) => [d.id, d.name])), [departments]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams({ page: String(page) });
      for (const [k, v] of [["status", status], ["level", level], ["q", dq]]) if (v) sp.set(k, v);
      const j = await call(`/api/research?${sp}`, "GET");
      setRows(j.items); setTotal(j.total); setSummary(j.summary);
    } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setLoading(false);
  }, [page, status, level, dq]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [status, level, dq]);

  async function save() {
    if (!form) return;
    setBusy(true); setMsg(null);
    try {
      const body = { title: form.title, level: form.level, lead_name: form.lead_name, department_id: form.department_id || null, members: form.members || null, involves_human_subjects: form.involves_human_subjects !== false, start_date: form.start_date || null, end_date: form.end_date || null, funding_source: form.funding_source || null, notes: form.notes || null };
      if (form.id) await call(`/api/research/${form.id}`, "PATCH", body); else await call("/api/research", "POST", body);
      setForm(null); setMsg({ tone: "success", text: "Đã lưu đề tài." }); await load();
    } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
  }
  async function applyStep() {
    if (!step) return;
    setBusy(true); setMsg(null);
    try { await call(`/api/research/${step.row.id}`, "PATCH", { ...step.extra, status: step.to }); setStep(null); setMsg({ tone: "success", text: "Đã cập nhật." }); await load(); } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
  }
  async function cancel(r: Research) {
    if (!window.confirm("Hủy đề tài này? Không hoàn tác được.")) return;
    setBusy(true); setMsg(null);
    try { await call(`/api/research/${r.id}`, "PATCH", { status: "CANCELLED" }); setMsg({ tone: "success", text: "Đã hủy đề tài." }); await load(); } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
  }
  const needsForm = (to: ResearchStatus, r: Research) => (to === "APPROVED" || to === "ONGOING") ? r.involves_human_subjects && (!r.ethics_decision_no || !r.ethics_approved_at) : to === "COMPLETED" || to === "PUBLISHED";
  const kpis = summary ? [{ label: "Đang thực hiện", value: summary.ongoing }, { label: "Chờ hội đồng đạo đức", value: summary.ethics_review }, { label: "Đã nghiệm thu", value: summary.completed }, { label: "Đã công bố", value: summary.published }] : [];

  return (
    <>
      <div className="tc-kpis">{kpis.map((k) => <div className="tc-kpi" key={k.label}><span>{k.label}</span><strong>{k.value}</strong></div>)}</div>
      {msg ? <div className={`alert ${msg.tone}`}>{msg.text}</div> : null}
      <section className="panel">
        <div className="toolbar">
          <div className="toolbar-left">
            <label className="search-box"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tên đề tài, chủ nhiệm..." aria-label="Tìm đề tài" /></label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Trạng thái" className="tc-select"><option value="">Mọi trạng thái</option>{RESEARCH_STATUSES.map((s) => <option key={s} value={s}>{RESEARCH_STATUS_LABEL[s]}</option>)}</select>
            <select value={level} onChange={(e) => setLevel(e.target.value)} aria-label="Cấp đề tài" className="tc-select"><option value="">Mọi cấp</option>{RESEARCH_LEVELS.map((s) => <option key={s} value={s}>{LEVEL_LABEL[s]}</option>)}</select>
          </div>
          {canManage ? <button type="button" className="button primary" onClick={() => { setForm({ level: "CO_SO", involves_human_subjects: true }); setMsg(null); }}>Đăng ký đề tài</button> : null}
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Đề tài</th><th>Cấp</th><th>Chủ nhiệm</th><th>Thời gian</th><th>Trạng thái</th>{canManage ? <th>Thao tác</th> : null}</tr></thead>
            <tbody>
              {rows.map((r) => (
                <Fragment key={r.id}>
                  <tr>
                    <td>{r.title}<button type="button" className="tc-expand" aria-expanded={openId === r.id} onClick={() => setOpenId(openId === r.id ? "" : r.id)}>{openId === r.id ? "▾ Thu gọn" : "▸ Chi tiết"}</button></td>
                    <td>{LEVEL_LABEL[r.level]}</td>
                    <td>{r.lead_name}{r.department_id ? <span className="subline">{deptName.get(r.department_id) || ""}</span> : null}</td>
                    <td>{dmy(r.start_date)} – {dmy(r.end_date)}</td>
                    <td><span className={`status-badge ${STATUS_TONE[r.status]}`}>{RESEARCH_STATUS_LABEL[r.status]}</span></td>
                    {canManage ? <td><div className="tc-actions">
                      {r.status !== "PUBLISHED" && r.status !== "CANCELLED" ? <button type="button" className="button small secondary" onClick={() => { setForm({ ...r }); setMsg(null); }}>Sửa</button> : null}
                      {NEXT[r.status].map((n) => <button key={n.to} type="button" className="button small primary" disabled={busy} onClick={() => (needsForm(n.to, r) ? setStep({ row: r, to: n.to, extra: {} }) : call(`/api/research/${r.id}`, "PATCH", { status: n.to }).then(() => { setMsg({ tone: "success", text: "Đã cập nhật." }); return load(); }).catch((e) => setMsg({ tone: "error", text: e.message })))}>{n.label}</button>)}
                      {r.status !== "PUBLISHED" && r.status !== "CANCELLED" && r.status !== "COMPLETED" ? <button type="button" className="button small danger" disabled={busy} onClick={() => cancel(r)}>Hủy</button> : null}
                    </div></td> : null}
                  </tr>
                  {openId === r.id ? <tr className="tc-variants"><td colSpan={canManage ? 6 : 5}><dl className="tc-detail">
                    <div><dt>Thành viên</dt><dd>{r.members || "—"}</dd></div>
                    <div><dt>Nghiên cứu trên người</dt><dd>{r.involves_human_subjects ? `Có — QĐ đạo đức: ${r.ethics_decision_no || "chưa có"}${r.ethics_approved_at ? ` (${dmy(r.ethics_approved_at)})` : ""}` : "Không"}</dd></div>
                    <div><dt>Kinh phí</dt><dd>{r.funding_source || "—"}</dd></div>
                    <div><dt>Kết quả</dt><dd>{r.result_summary || "—"}</dd></div>
                    <div><dt>Công bố</dt><dd>{r.publication_ref || "—"}</dd></div>
                    <div><dt>Ghi chú</dt><dd>{r.notes || "—"}</dd></div>
                  </dl></td></tr> : null}
                </Fragment>
              ))}
            </tbody>
          </table>
          {!loading && !rows.length ? <div className="empty-state">Chưa có đề tài nào.{canManage ? " Bấm Đăng ký đề tài để bắt đầu." : ""}</div> : null}
          {loading ? <div className="empty-state compact">Đang tải...</div> : null}
        </div>
        <Pager page={page} total={total} pageSize={50} onPage={setPage} />
      </section>

      {form ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true"><div className="modal-card">
          <div className="modal-head"><h2>{form.id ? "Sửa đề tài" : "Đăng ký đề tài"}</h2></div>
          <div className="modal-body">
            <p className="scope-note">Không ghi thông tin định danh người bệnh vào đề tài.</p>
            <div className="form-grid two">
              <label className="span-2"><span>Tên đề tài *</span><input value={form.title || ""} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
              <label><span>Chủ nhiệm *</span><input value={form.lead_name || ""} onChange={(e) => setForm({ ...form, lead_name: e.target.value })} /></label>
              <label><span>Cấp đề tài</span><select value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value as Research["level"] })}>{RESEARCH_LEVELS.map((t) => <option key={t} value={t}>{LEVEL_LABEL[t]}</option>)}</select></label>
              <label><span>Khoa/phòng</span><select value={form.department_id || ""} onChange={(e) => setForm({ ...form, department_id: e.target.value || null })}><option value="">—</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
              <label><span>Kinh phí/nguồn</span><input value={form.funding_source || ""} onChange={(e) => setForm({ ...form, funding_source: e.target.value })} /></label>
              <label><span>Bắt đầu</span><VnDateInput aria-label="Bắt đầu" value={form.start_date || ""} onChange={(e) => setForm({ ...form, start_date: e.target.value })} /></label>
              <label><span>Kết thúc dự kiến</span><VnDateInput aria-label="Kết thúc" value={form.end_date || ""} onChange={(e) => setForm({ ...form, end_date: e.target.value })} /></label>
              <label className="span-2"><span>Thành viên</span><input value={form.members || ""} onChange={(e) => setForm({ ...form, members: e.target.value })} /></label>
              <label className="inline-check span-2"><input type="checkbox" checked={form.involves_human_subjects !== false} onChange={(e) => setForm({ ...form, involves_human_subjects: e.target.checked })} /> Nghiên cứu trên người (cần hội đồng đạo đức)</label>
              <label className="span-2"><span>Ghi chú</span><textarea rows={2} value={form.notes || ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></label>
            </div>
          </div>
          <div className="modal-footer"><button type="button" className="button secondary" onClick={() => setForm(null)}>Hủy</button><button type="button" className="button primary" disabled={busy || !(form.title || "").trim() || !(form.lead_name || "").trim()} onClick={save}>Lưu</button></div>
        </div></div>
      ) : null}
      {step ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true"><div className="modal-card">
          <div className="modal-head"><h2>{RESEARCH_STATUS_LABEL[step.to]}: {step.row.title}</h2></div>
          <div className="modal-body"><div className="form-grid">
            {(step.to === "APPROVED" || step.to === "ONGOING") ? <>
              <label><span>Số quyết định hội đồng đạo đức *</span><input value={step.extra.ethics_decision_no ?? step.row.ethics_decision_no ?? ""} onChange={(e) => setStep({ ...step, extra: { ...step.extra, ethics_decision_no: e.target.value } })} /></label>
              <label><span>Ngày phê duyệt *</span><VnDateInput aria-label="Ngày phê duyệt" value={step.extra.ethics_approved_at ?? step.row.ethics_approved_at ?? ""} onChange={(e) => setStep({ ...step, extra: { ...step.extra, ethics_approved_at: e.target.value } })} /></label>
            </> : null}
            {step.to === "COMPLETED" ? <label><span>Tóm tắt kết quả *</span><textarea rows={4} value={step.extra.result_summary ?? ""} onChange={(e) => setStep({ ...step, extra: { ...step.extra, result_summary: e.target.value } })} /></label> : null}
            {step.to === "PUBLISHED" ? <label><span>Nơi công bố (tạp chí/hội nghị/sáng kiến) *</span><input value={step.extra.publication_ref ?? ""} onChange={(e) => setStep({ ...step, extra: { ...step.extra, publication_ref: e.target.value } })} /></label> : null}
          </div></div>
          <div className="modal-footer"><button type="button" className="button secondary" onClick={() => setStep(null)}>Hủy</button><button type="button" className="button primary" disabled={busy} onClick={applyStep}>Xác nhận</button></div>
        </div></div>
      ) : null}
    </>
  );
}
