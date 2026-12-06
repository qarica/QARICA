"use client";
import { Fragment, useCallback, useEffect, useState } from "react";
import { NumberedPager as Pager } from "@/components/numbered-pager";
import { VnDateInput } from "@/components/vn-date-input";
import { ADVISORY_STATUSES, ADVISORY_TOPICS, PRIORITIES, PRIORITY_LABEL, STATUS_LABEL, TOPIC_LABEL, type Advisory, type AdvisoryStatus } from "@/lib/advisory";

type Summary = { awaiting: number; overdue: number; to_implement: number; implemented: number };
const STATUS_TONE: Record<string, string> = { DRAFT: "muted", SENT: "warning", ACCEPTED: "success", PARTIALLY_ACCEPTED: "info", DECLINED: "danger", IMPLEMENTED: "success", WITHDRAWN: "muted" };
const dmy = (v: string | null | undefined) => (v ? v.split("-").reverse().join("/") : "—");
const todayVn = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
async function call(url: string, method: string, body?: unknown) {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Thao tác không thành công.");
  return json;
}
function useDebounced<T>(value: T, ms = 300) { const [v, setV] = useState(value); useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]); return v; }

export function AdvisoryClient({ canManage }: { canManage: boolean }) {
  const [rows, setRows] = useState<Advisory[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [topic, setTopic] = useState("");
  const [q, setQ] = useState("");
  const dq = useDebounced(q);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [form, setForm] = useState<Record<string, any> | null>(null);
  const [step, setStep] = useState<{ row: Advisory; to: AdvisoryStatus; note: string } | null>(null);
  const [openId, setOpenId] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams({ page: String(page) });
      for (const [k, v] of [["status", status], ["topic", topic], ["q", dq]]) if (v) sp.set(k, v);
      const j = await call(`/api/advisory?${sp}`, "GET");
      setRows(j.items); setTotal(j.total); setSummary(j.summary);
    } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setLoading(false);
  }, [page, status, topic, dq]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [status, topic, dq]);

  async function save() {
    if (!form) return;
    setBusy(true); setMsg(null);
    try {
      const body = { title: form.title, content: form.content, addressed_to: form.addressed_to, topic: form.topic, priority: form.priority, recommendation_date: form.recommendation_date, response_due_date: form.response_due_date || null };
      if (form.id) await call(`/api/advisory/${form.id}`, "PATCH", body); else await call("/api/advisory", "POST", body);
      setForm(null); setMsg({ tone: "success", text: "Đã lưu kiến nghị." }); await load();
    } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
  }
  async function applyStep() {
    if (!step) return;
    if (step.to === "WITHDRAWN" && !window.confirm("Rút kiến nghị này? Không hoàn tác được.")) return;
    setBusy(true); setMsg(null);
    try { await call(`/api/advisory/${step.row.id}`, "PATCH", { status: step.to, note: step.note }); setStep(null); setMsg({ tone: "success", text: "Đã cập nhật." }); await load(); } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
  }
  const today = todayVn();
  const actions = (r: Advisory): { to: AdvisoryStatus; label: string; needsNote: boolean }[] => ({
    DRAFT: [{ to: "SENT" as const, label: "Trình lãnh đạo", needsNote: false }, { to: "WITHDRAWN" as const, label: "Rút", needsNote: false }],
    SENT: [{ to: "ACCEPTED" as const, label: "Chấp thuận", needsNote: true }, { to: "PARTIALLY_ACCEPTED" as const, label: "Chấp thuận một phần", needsNote: true }, { to: "DECLINED" as const, label: "Không chấp thuận", needsNote: true }, { to: "WITHDRAWN" as const, label: "Rút", needsNote: false }],
    ACCEPTED: [{ to: "IMPLEMENTED" as const, label: "Đã thực hiện", needsNote: true }],
    PARTIALLY_ACCEPTED: [{ to: "IMPLEMENTED" as const, label: "Đã thực hiện", needsNote: true }],
    DECLINED: [], IMPLEMENTED: [], WITHDRAWN: [],
  } as Record<AdvisoryStatus, { to: AdvisoryStatus; label: string; needsNote: boolean }[]>)[r.status];
  const kpis = summary ? [{ label: "Chờ lãnh đạo phản hồi", value: summary.awaiting }, { label: "Quá hạn phản hồi", value: summary.overdue }, { label: "Đã chấp thuận, chờ thực hiện", value: summary.to_implement }, { label: "Đã thực hiện", value: summary.implemented }] : [];

  return (
    <>
      <div className="tc-kpis">{kpis.map((k) => <div className="tc-kpi" key={k.label}><span>{k.label}</span><strong>{k.value}</strong></div>)}</div>
      {msg ? <div className={`alert ${msg.tone}`}>{msg.text}</div> : null}
      <section className="panel">
        <div className="toolbar">
          <div className="toolbar-left">
            <label className="search-box"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tiêu đề, nội dung, người nhận..." aria-label="Tìm kiến nghị" /></label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Trạng thái" className="tc-select"><option value="">Mọi trạng thái</option>{ADVISORY_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select>
            <select value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="Chủ đề" className="tc-select"><option value="">Mọi chủ đề</option>{ADVISORY_TOPICS.map((s) => <option key={s} value={s}>{TOPIC_LABEL[s]}</option>)}</select>
          </div>
          {canManage ? <button type="button" className="button primary" onClick={() => { setForm({ recommendation_date: todayVn(), topic: "KHAC", priority: "MEDIUM" }); setMsg(null); }}>Thêm kiến nghị</button> : null}
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Ngày</th><th>Kiến nghị</th><th>Chủ đề</th><th>Gửi</th><th>Hạn phản hồi</th><th>Trạng thái</th>{canManage ? <th>Thao tác</th> : null}</tr></thead>
            <tbody>
              {rows.map((r) => (
                <Fragment key={r.id}>
                  <tr>
                    <td>{dmy(r.recommendation_date)}</td>
                    <td>{r.title}<button type="button" className="tc-expand" aria-expanded={openId === r.id} onClick={() => setOpenId(openId === r.id ? "" : r.id)}>{openId === r.id ? "Thu gọn ▴" : "Chi tiết ▾"}</button></td>
                    <td>{TOPIC_LABEL[r.topic]}<span className="subline">Ưu tiên: {PRIORITY_LABEL[r.priority]}</span></td>
                    <td>{r.addressed_to}</td>
                    <td>{dmy(r.response_due_date)}{r.status === "SENT" && r.response_due_date && r.response_due_date < today ? <span className="subline text-danger">QUÁ HẠN</span> : null}</td>
                    <td><span className={`status-badge ${STATUS_TONE[r.status]}`}>{STATUS_LABEL[r.status]}</span></td>
                    {canManage ? <td><div className="tc-actions">
                      {r.status === "DRAFT" ? <button type="button" className="button small secondary" onClick={() => { setForm({ ...r }); setMsg(null); }}>Sửa</button> : null}
                      {actions(r).map((a) => <button key={a.to} type="button" className={`button small ${a.to === "WITHDRAWN" ? "danger" : "primary"}`} disabled={busy} onClick={() => (a.needsNote || a.to === "WITHDRAWN" ? setStep({ row: r, to: a.to, note: "" }) : call(`/api/advisory/${r.id}`, "PATCH", { status: a.to }).then(() => { setMsg({ tone: "success", text: "Đã trình lãnh đạo." }); return load(); }).catch((e) => setMsg({ tone: "error", text: e.message })))}>{a.label}</button>)}
                    </div></td> : null}
                  </tr>
                  {openId === r.id ? <tr className="tc-variants"><td colSpan={canManage ? 7 : 6}><dl className="tc-detail">
                    <div><dt>Nội dung</dt><dd>{r.content}</dd></div>
                    <div><dt>Phản hồi của lãnh đạo</dt><dd>{r.response_note || "—"}{r.responded_at ? ` (${dmy(r.responded_at.slice(0, 10))})` : ""}</dd></div>
                    <div><dt>Kết quả thực hiện</dt><dd>{r.implementation_note || "—"}{r.implemented_at ? ` (${dmy(r.implemented_at.slice(0, 10))})` : ""}</dd></div>
                  </dl></td></tr> : null}
                </Fragment>
              ))}
            </tbody>
          </table>
          {!loading && !rows.length ? <div className="empty-state">Chưa có kiến nghị nào.{canManage ? " Bấm Thêm kiến nghị để bắt đầu." : ""}</div> : null}
          {loading ? <div className="empty-state compact">Đang tải...</div> : null}
        </div>
        <Pager page={page} total={total} pageSize={50} onPage={setPage} />
      </section>

      {form ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true"><div className="modal-card">
          <div className="modal-head"><h2>{form.id ? "Sửa kiến nghị" : "Thêm kiến nghị"}</h2></div>
          <div className="modal-body"><div className="form-grid two">
            <label className="span-2"><span>Tiêu đề *</span><input value={form.title || ""} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
            <label><span>Ngày kiến nghị *</span><VnDateInput aria-label="Ngày kiến nghị" value={form.recommendation_date || ""} onChange={(e) => setForm({ ...form, recommendation_date: e.target.value })} /></label>
            <label><span>Hạn phản hồi</span><VnDateInput aria-label="Hạn phản hồi" value={form.response_due_date || ""} onChange={(e) => setForm({ ...form, response_due_date: e.target.value })} /></label>
            <label><span>Gửi tới *</span><input value={form.addressed_to || ""} onChange={(e) => setForm({ ...form, addressed_to: e.target.value })} placeholder="Ban Giám đốc, Hội đồng..." /></label>
            <label><span>Chủ đề</span><select value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })}>{ADVISORY_TOPICS.map((t) => <option key={t} value={t}>{TOPIC_LABEL[t]}</option>)}</select></label>
            <label><span>Mức ưu tiên</span><select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>{PRIORITIES.map((t) => <option key={t} value={t}>{PRIORITY_LABEL[t]}</option>)}</select></label>
            <label className="span-2"><span>Nội dung kiến nghị *</span><textarea rows={5} value={form.content || ""} onChange={(e) => setForm({ ...form, content: e.target.value })} /></label>
          </div></div>
          <div className="modal-footer"><button type="button" className="button secondary" onClick={() => setForm(null)}>Hủy</button><button type="button" className="button primary" disabled={busy || !(form.title || "").trim() || !(form.content || "").trim() || !(form.addressed_to || "").trim() || !form.recommendation_date} onClick={save}>Lưu</button></div>
        </div></div>
      ) : null}
      {step ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true"><div className="modal-card">
          <div className="modal-head"><h2>{STATUS_LABEL[step.to]}: {step.row.title}</h2></div>
          <div className="modal-body"><label><span>{step.to === "IMPLEMENTED" ? "Kết quả thực hiện *" : step.to === "WITHDRAWN" ? "Lý do rút" : "Nội dung phản hồi của lãnh đạo *"}</span><textarea rows={4} value={step.note} onChange={(e) => setStep({ ...step, note: e.target.value })} /></label></div>
          <div className="modal-footer"><button type="button" className="button secondary" onClick={() => setStep(null)}>Hủy</button><button type="button" className="button primary" disabled={busy || (step.to !== "WITHDRAWN" && !step.note.trim())} onClick={applyStep}>Xác nhận</button></div>
        </div></div>
      ) : null}
    </>
  );
}
