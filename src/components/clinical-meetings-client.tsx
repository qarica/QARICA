"use client";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { NumberedPager as Pager, ResultCount } from "@/components/numbered-pager";
import { VnDateInput } from "@/components/vn-date-input";
import { MEETING_STATUS_LABEL, MEETING_TYPES, MEETING_TYPE_LABEL, type Meeting, type MeetingAction, type MeetingStatus } from "@/lib/clinical-meetings";

type Dept = { id: string; name: string };
type Summary = { upcoming: number; held: number; open_actions: number; overdue_actions: number };
const STATUS_TONE: Record<string, string> = { PLANNED: "info", HELD: "warning", CLOSED: "success", CANCELLED: "muted" };
const dmy = (v: string | null | undefined) => (v ? v.split("-").reverse().join("/") : "—");
const todayVn = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());

async function call(url: string, method: string, body?: unknown) {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Thao tác không thành công.");
  return json;
}
function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

const EMPTY: Partial<Meeting> = { meeting_type: "BINH_BENH_AN", meeting_date: "", status: "PLANNED" };

export function ClinicalMeetingsClient({ departments, canManage }: { departments: Dept[]; canManage: boolean }) {
  const [rows, setRows] = useState<Meeting[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const dq = useDebounced(q);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [form, setForm] = useState<Partial<Meeting> | null>(null);
  const [busy, setBusy] = useState(false);
  const [openId, setOpenId] = useState("");
  const [actions, setActions] = useState<MeetingAction[]>([]);
  const [actDraft, setActDraft] = useState({ content: "", owner_name: "", due_date: "" });
  const deptName = useMemo(() => new Map(departments.map((d) => [d.id, d.name])), [departments]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams({ page: String(page) });
      if (type) sp.set("type", type);
      if (status) sp.set("status", status);
      if (dq) sp.set("q", dq);
      const j = await call(`/api/clinical-meetings?${sp}`, "GET");
      setRows(j.meetings); setTotal(j.total); setSummary(j.summary);
    } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setLoading(false);
  }, [page, type, status, dq]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [type, status, dq]);

  const loadActions = useCallback(async (id: string) => {
    try { const j = await call(`/api/clinical-meetings/${id}`, "GET"); setActions(j.actions); } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
  }, []);
  useEffect(() => { if (openId) loadActions(openId); else setActions([]); }, [openId, loadActions]);

  async function save() {
    if (!form) return;
    setBusy(true); setMsg(null);
    try {
      const body = { title: form.title, meeting_type: form.meeting_type, meeting_date: form.meeting_date, location: form.location ?? null, department_id: form.department_id ?? null, chair_name: form.chair_name ?? null, secretary_name: form.secretary_name ?? null, attendee_count: form.attendee_count ?? null, case_ref: form.case_ref ?? null, agenda: form.agenda ?? null, conclusion: form.conclusion ?? null };
      if (form.id) await call(`/api/clinical-meetings/${form.id}`, "PATCH", body);
      else await call("/api/clinical-meetings", "POST", { ...body, status: form.status === "HELD" ? "HELD" : "PLANNED" });
      setForm(null); setMsg({ tone: "success", text: "Đã lưu buổi sinh hoạt." }); await load();
    } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
  }
  async function setStatusOf(m: Meeting, next: MeetingStatus) {
    const confirmText = next === "CLOSED" ? "Đóng buổi này? Sau khi đóng không sửa nội dung và không thêm việc mới." : next === "CANCELLED" ? "Hủy buổi này?" : "";
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true); setMsg(null);
    try { await call(`/api/clinical-meetings/${m.id}`, "PATCH", { status: next }); setMsg({ tone: "success", text: "Đã cập nhật trạng thái." }); await load(); } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
  }
  async function addAction(m: Meeting) {
    setBusy(true); setMsg(null);
    try {
      await call(`/api/clinical-meetings/${m.id}/actions`, "POST", { content: actDraft.content, owner_name: actDraft.owner_name || null, due_date: actDraft.due_date || null });
      setActDraft({ content: "", owner_name: "", due_date: "" }); await loadActions(m.id); await load();
    } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
  }
  async function toggleAction(a: MeetingAction) {
    setBusy(true); setMsg(null);
    try { await call(`/api/clinical-meetings/actions/${a.id}`, "PATCH", { status: a.status === "OPEN" ? "DONE" : "OPEN" }); await loadActions(a.meeting_id); await load(); } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
  }

  const today = todayVn();
  const kpis = summary ? [
    { label: "Buổi sắp tới", value: summary.upcoming },
    { label: "Buổi đã họp / đã đóng", value: summary.held },
    { label: "Việc rút kinh nghiệm còn mở", value: summary.open_actions },
    { label: "Việc quá hạn", value: summary.overdue_actions },
  ] : [];

  return (
    <>
      <div className="tc-kpis">{kpis.map((k) => <div className="tc-kpi" key={k.label}><span>{k.label}</span><strong>{k.value}</strong></div>)}</div>
      {msg ? <div className={`alert ${msg.tone}`}>{msg.text}</div> : null}
      <section className="panel">
        <div className="toolbar">
          <div className="toolbar-left">
            <label className="search-box"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo nội dung, mã ca, chủ trì..." aria-label="Tìm buổi sinh hoạt" /></label>
            <div className="tc-chips" role="group" aria-label="Loại buổi">
              {[["", "Tất cả"], ...MEETING_TYPES.map((t) => [t, MEETING_TYPE_LABEL[t]])].map(([v, l]) => <button key={v || "ALL"} type="button" className={`tc-chip${type === v ? " active" : ""}`} aria-pressed={type === v} onClick={() => setType(v)}>{l}</button>)}
            </div>
            <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Trạng thái" className="tc-select"><option value="">Mọi trạng thái</option>{(Object.keys(MEETING_STATUS_LABEL) as MeetingStatus[]).map((s) => <option key={s} value={s}>{MEETING_STATUS_LABEL[s]}</option>)}</select>
          </div>
          {canManage ? <button type="button" className="button primary" onClick={() => { setForm({ ...EMPTY }); setMsg(null); }}>Thêm buổi</button> : null}
        </div>
        <ResultCount total={total} loading={loading} />
        <div className="table-wrap">
          <table>
            <thead><tr><th>Ngày</th><th>Loại</th><th>Nội dung</th><th>Khoa</th><th>Chủ trì / Thư ký</th><th>Trạng thái</th><th>Việc rút kinh nghiệm</th>{canManage ? <th>Thao tác</th> : null}</tr></thead>
            <tbody>
              {rows.map((m) => (
                <Fragment key={m.id}>
                  <tr>
                    <td>{dmy(m.meeting_date)}</td>
                    <td>{MEETING_TYPE_LABEL[m.meeting_type]}</td>
                    <td>{m.title}{m.case_ref ? <span className="subline">Mã ca: {m.case_ref}</span> : null}<button type="button" className="tc-expand" aria-expanded={openId === m.id} onClick={() => setOpenId(openId === m.id ? "" : m.id)}>{openId === m.id ? "Thu gọn ▴" : "Biên bản và việc cần làm ▾"}</button></td>
                    <td>{m.department_id ? deptName.get(m.department_id) || "—" : "—"}</td>
                    <td>{m.chair_name || "—"}{m.secretary_name ? <span className="subline">Thư ký: {m.secretary_name}</span> : null}</td>
                    <td><span className={`status-badge ${STATUS_TONE[m.status]}`}>{MEETING_STATUS_LABEL[m.status]}</span></td>
                    <td>{m.total_actions ? <>{m.open_actions} còn mở / {m.total_actions}{m.overdue_actions ? <span className="subline text-danger">{m.overdue_actions} quá hạn</span> : null}</> : "—"}</td>
                    {canManage ? (
                      <td><div className="tc-actions">
                        {m.status !== "CLOSED" && m.status !== "CANCELLED" ? <button type="button" className="button small secondary" onClick={() => { setForm({ ...m }); setMsg(null); }}>Sửa</button> : null}
                        {m.status === "PLANNED" ? <button type="button" className="button small primary" disabled={busy} onClick={() => setStatusOf(m, "HELD")}>Đã họp</button> : null}
                        {m.status === "HELD" ? <button type="button" className="button small primary" disabled={busy} onClick={() => setStatusOf(m, "CLOSED")}>Đóng buổi</button> : null}
                        {m.status === "CLOSED" ? <button type="button" className="button small secondary" disabled={busy} onClick={() => setStatusOf(m, "HELD")}>Mở lại</button> : null}
                        {m.status === "PLANNED" || m.status === "HELD" ? <button type="button" className="button small danger" disabled={busy} onClick={() => setStatusOf(m, "CANCELLED")}>Hủy</button> : null}
                      </div></td>
                    ) : null}
                  </tr>
                  {openId === m.id ? (
                    <tr className="tc-variants"><td colSpan={canManage ? 8 : 7}>
                      <dl className="tc-detail">
                        <div><dt>Địa điểm</dt><dd>{m.location || "—"}</dd></div>
                        <div><dt>Số người dự</dt><dd>{m.attendee_count ?? "—"}</dd></div>
                        <div><dt>Nội dung chương trình</dt><dd>{m.agenda || "—"}</dd></div>
                        <div><dt>Kết luận</dt><dd>{m.conclusion || "—"}</dd></div>
                      </dl>
                      <div className="cm-actions">
                        <strong>Việc rút kinh nghiệm / kiến nghị</strong>
                        {actions.length ? <ul>{actions.map((a) => (
                          <li key={a.id} className={a.status === "DONE" ? "done" : ""}>
                            {canManage ? <label className="inline-check"><input type="checkbox" checked={a.status === "DONE"} disabled={busy} onChange={() => toggleAction(a)} /> {a.content}</label> : <span>{a.status === "DONE" ? "✓ " : ""}{a.content}</span>}
                            <span className="subline">{a.owner_name ? `Phụ trách: ${a.owner_name}` : "Chưa giao người"}{a.due_date ? ` · Hạn ${dmy(a.due_date)}` : ""}{a.status === "OPEN" && a.due_date && a.due_date < today ? " · QUÁ HẠN" : ""}</span>
                          </li>
                        ))}</ul> : <p className="subline">Chưa có việc nào.</p>}
                        {canManage && m.status !== "CLOSED" && m.status !== "CANCELLED" ? (
                          <div className="cm-add">
                            <input value={actDraft.content} onChange={(e) => setActDraft({ ...actDraft, content: e.target.value })} placeholder="Việc cần làm sau buổi họp" aria-label="Việc cần làm" />
                            <input value={actDraft.owner_name} onChange={(e) => setActDraft({ ...actDraft, owner_name: e.target.value })} placeholder="Người phụ trách" aria-label="Người phụ trách" />
                            <VnDateInput aria-label="Hạn hoàn thành" value={actDraft.due_date} onChange={(e) => setActDraft({ ...actDraft, due_date: e.target.value })} />
                            <button type="button" className="button small primary" disabled={busy || !actDraft.content.trim()} onClick={() => addAction(m)}>Thêm việc</button>
                          </div>
                        ) : null}
                      </div>
                    </td></tr>
                  ) : null}
                </Fragment>
              ))}
            </tbody>
          </table>
          {!loading && !rows.length ? <div className="empty-state">Chưa có buổi sinh hoạt nào.{canManage ? " Bấm Thêm buổi để lập lịch." : ""}</div> : null}
          {loading ? <div className="empty-state compact">Đang tải...</div> : null}
        </div>
        <Pager page={page} total={total} pageSize={50} onPage={setPage} />
      </section>

      {form ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-head"><h2>{form.id ? "Sửa buổi sinh hoạt" : "Thêm buổi sinh hoạt"}</h2></div>
            <div className="modal-body">
              <p className="scope-note">Không ghi họ tên, ngày sinh hay số CCCD người bệnh. Chỉ ghi mã ca/mã HSBA nội bộ.</p>
              <div className="form-grid two">
                <label><span>Loại buổi *</span><select value={form.meeting_type} onChange={(e) => setForm({ ...form, meeting_type: e.target.value as Meeting["meeting_type"] })}>{MEETING_TYPES.map((t) => <option key={t} value={t}>{MEETING_TYPE_LABEL[t]}</option>)}</select></label>
                <label><span>Ngày họp *</span><VnDateInput aria-label="Ngày họp" value={form.meeting_date || ""} onChange={(e) => setForm({ ...form, meeting_date: e.target.value })} /></label>
                <label className="span-2"><span>Nội dung / tên buổi *</span><input value={form.title || ""} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
                <label><span>Khoa/phòng liên quan</span><select value={form.department_id || ""} onChange={(e) => setForm({ ...form, department_id: e.target.value || null })}><option value="">—</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
                <label><span>Mã ca / mã HSBA (không ghi họ tên)</span><input value={form.case_ref || ""} onChange={(e) => setForm({ ...form, case_ref: e.target.value })} /></label>
                <label><span>Chủ trì</span><input value={form.chair_name || ""} onChange={(e) => setForm({ ...form, chair_name: e.target.value })} /></label>
                <label><span>Thư ký</span><input value={form.secretary_name || ""} onChange={(e) => setForm({ ...form, secretary_name: e.target.value })} /></label>
                <label><span>Địa điểm</span><input value={form.location || ""} onChange={(e) => setForm({ ...form, location: e.target.value })} /></label>
                <label><span>Số người dự</span><input type="number" min={0} value={form.attendee_count ?? ""} onChange={(e) => setForm({ ...form, attendee_count: e.target.value === "" ? null : Number(e.target.value) })} /></label>
                <label className="span-2"><span>Nội dung chương trình</span><textarea rows={3} value={form.agenda || ""} onChange={(e) => setForm({ ...form, agenda: e.target.value })} /></label>
                <label className="span-2"><span>Kết luận (bắt buộc khi đóng buổi)</span><textarea rows={3} value={form.conclusion || ""} onChange={(e) => setForm({ ...form, conclusion: e.target.value })} /></label>
                {!form.id ? <label className="inline-check span-2"><input type="checkbox" checked={form.status === "HELD"} onChange={(e) => setForm({ ...form, status: e.target.checked ? "HELD" : "PLANNED" })} /> Buổi đã diễn ra (ghi nhận ngay)</label> : null}
              </div>
            </div>
            <div className="modal-footer"><button type="button" className="button secondary" onClick={() => setForm(null)}>Hủy</button><button type="button" className="button primary" disabled={busy || !(form.title || "").trim() || !form.meeting_date} onClick={save}>Lưu</button></div>
          </div>
        </div>
      ) : null}
    </>
  );
}
