"use client";

import { DuplicateHint } from "@/components/duplicate-hint";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { DictationTextarea } from "@/components/dictation-textarea";

import { VnDateInput } from "@/components/vn-date-input";
type Option = { id: string; label: string };
type ProfileOption = { id: string; label: string; departmentId: string };
type FindingRow = { id: string; recordId: string; code: string; title: string; sourceRef: string; severity: string; dueDate: string; status: string; department: string; href: string };
type Scope = { id: string; department: string; process: string; area: string; description: string };
type Session = { id: string; start: string; end: string; department: string; location: string; status: string };
type RawScope = { id: string; department_id: string | null; process_name: string | null; area_name: string | null; scope_description: string | null };
type RawSession = { id: string; scheduled_start: string; scheduled_end: string | null; department_id: string | null; location: string | null; session_status: string };

const EMPTY_SCOPE = { department_id: "", process_name: "", area_name: "", scope_description: "" };
const EMPTY_SESSION = { department_id: "", scheduled_start: "", scheduled_end: "", location: "" };
const EMPTY_FINDING = { source_ref: "", description: "", severity: "MAJOR", due_date: "", lead_department_id: "", owner_user_id: "" };

function hcmDateTimeLocal(value: string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(date);
  const map = new Map(parts.map((part) => [part.type, part.value]));
  return `${map.get("year")}-${map.get("month")}-${map.get("day")}T${map.get("hour")}:${map.get("minute")}`;
}

export function AuditWorkflowClient({ recordId, status, canManage, scopes, sessions, findings, openFindings, evidence, departments, profiles, scopeRows, sessionRows, findingRows }: { recordId: string; status: string; canManage: boolean; scopes: number; sessions: number; findings: number; openFindings: number; evidence: number; departments: Option[]; profiles: ProfileOption[]; scopeRows: Scope[]; sessionRows: Session[]; findingRows: FindingRow[] }) {
  const router = useRouter();const [refreshing, startRefresh] = useTransition();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [scope, setScope] = useState(EMPTY_SCOPE);
  const [session, setSession] = useState(EMPTY_SESSION);
  const [editingScopeId, setEditingScopeId] = useState<string | null>(null);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [finding, setFinding] = useState(EMPTY_FINDING);
  const [pendingDelete, setPendingDelete] = useState<{ type: "SCOPE" | "SESSION"; id: string } | null>(null);
  const [deleteReason, setDeleteReason] = useState("");
  const [closeConclusion, setCloseConclusion] = useState("");
  const filteredFindingOwners = finding.lead_department_id ? profiles.filter((x) => x.departmentId === finding.lead_department_id) : [];

  async function call(url: string, action: string, payload: Record<string, unknown> = {}) {
    if (busy) return false;
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, ...payload }) });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(json.error || "Không xử lý được đánh giá nội bộ.");
      setNotice(json.message || "Đã cập nhật đánh giá nội bộ.");
      startRefresh(() => router.refresh());
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không xử lý được đánh giá nội bộ.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  const run = (action: string, payload: Record<string, unknown> = {}) => call(`/api/audits/${recordId}/workflow`, action, payload);
  const setup = (action: string, payload: Record<string, unknown>) => call(`/api/audits/${recordId}/setup`, action, payload);

  async function loadRawSetup() {
    setError("");
    try {
      const response = await fetch(`/api/audits/${recordId}/setup-data`, { cache: "no-store" });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(json.error || "Không tải được dữ liệu thiết lập đánh giá nội bộ.");
      return json as { scopes: RawScope[]; sessions: RawSession[] };
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không tải được dữ liệu thiết lập đánh giá nội bộ.");
      return null;
    }
  }

  async function editScope(id: string) {
    const data = await loadRawSetup(); if (!data) return;
    const row = data.scopes.find((item) => item.id === id); if (!row) { setError("Không tìm thấy phạm vi cần sửa."); return; }
    setEditingScopeId(id);
    setScope({ department_id: row.department_id || "", process_name: row.process_name || "", area_name: row.area_name || "", scope_description: row.scope_description || "" });
  }

  async function saveScope() {
    const action = editingScopeId ? "UPDATE_SCOPE" : "ADD_SCOPE";
    const ok = await setup(action, editingScopeId ? { ...scope, scope_id: editingScopeId } : scope);
    if (ok) { setEditingScopeId(null); setScope(EMPTY_SCOPE); }
  }

  function deleteScope(id: string) {
    setPendingDelete({ type: "SCOPE", id });
    setDeleteReason("");
  }

  async function editSession(id: string) {
    const data = await loadRawSetup(); if (!data) return;
    const row = data.sessions.find((item) => item.id === id); if (!row) { setError("Không tìm thấy phiên đánh giá nội bộ cần sửa."); return; }
    if (String(row.session_status || "PLANNED").toUpperCase() !== "PLANNED") { setError("Chỉ phiên còn PLANNED mới được sửa."); return; }
    setEditingSessionId(id);
    setSession({ department_id: row.department_id || "", scheduled_start: hcmDateTimeLocal(row.scheduled_start), scheduled_end: hcmDateTimeLocal(row.scheduled_end), location: row.location || "" });
  }

  async function saveSession() {
    const action = editingSessionId ? "UPDATE_SESSION" : "ADD_SESSION";
    const ok = await setup(action, editingSessionId ? { ...session, session_id: editingSessionId } : session);
    if (ok) { setEditingSessionId(null); setSession(EMPTY_SESSION); }
  }

  function deleteSession(id: string) {
    setPendingDelete({ type: "SESSION", id });
    setDeleteReason("");
  }

  async function confirmDelete() {
    if (!pendingDelete || !deleteReason.trim()) return;
    const isScope = pendingDelete.type === "SCOPE";
    const ok = await setup(
      isScope ? "DELETE_SCOPE" : "DELETE_SESSION",
      isScope
        ? { scope_id: pendingDelete.id, reason: deleteReason.trim() }
        : { session_id: pendingDelete.id, reason: deleteReason.trim() },
    );
    if (!ok) return;
    if (isScope && editingScopeId === pendingDelete.id) { setEditingScopeId(null); setScope(EMPTY_SCOPE); }
    if (!isScope && editingSessionId === pendingDelete.id) { setEditingSessionId(null); setSession(EMPTY_SESSION); }
    setPendingDelete(null);
    setDeleteReason("");
  }

  async function createFinding() {
    const ok = await run("CREATE_FINDING", finding);
    if (ok) setFinding(EMPTY_FINDING);
  }

  return <section className="panel audit-workflow-panel">
    <style>{`.audit-setup-actions{display:flex;gap:6px;flex-wrap:wrap}.audit-edit-note{padding:9px 10px;border:1px solid #dbe5e8;border-radius:10px;background:#f8fafc;color:#64748b;font-size:11px}.audit-form-actions{display:flex;gap:8px;flex-wrap:wrap}.audit-finding-box{border:1px solid #dbe7ea;border-radius:14px;padding:14px;background:#fbfdfe;display:grid;gap:12px}.audit-finding-box h3{margin:0}.audit-finding-box p{margin:0;color:#64748b;font-size:12px}.audit-workflow-panel table td:last-child{white-space:nowrap}`}</style>
    <div className="panel-title"><div><h2>Đánh giá nội bộ / Truy vết Workflow</h2><p>Phạm vi → thực hiện → báo cáo → điểm chưa đạt → recheck → đóng.</p></div><strong>{status}</strong></div>
    <div style={{ padding: "0 18px 18px", display: "grid", gap: 14 }}>
      {error ? <div className="alert error">{error}</div> : null}{notice ? <div className="alert success">{notice}{refreshing?" Đang cập nhật trang...":""}</div> : null}
      <div className="domain-metrics"><div><strong>{scopes}</strong><span>Phạm vi</span></div><div><strong>{sessions}</strong><span>Phiên Audit</span></div><div><strong>{findings}/{openFindings}</strong><span>Điểm chưa đạt/chưa đóng</span></div><div><strong>{evidence}</strong><span>Bằng chứng</span></div></div>

      {status === "DRAFT" && canManage ? <div className="page-stack"><h3>{editingScopeId ? "Sửa phạm vi đánh giá nội bộ" : "Thêm phạm vi đánh giá nội bộ"}</h3>{editingScopeId ? <div className="audit-edit-note">Đang chỉnh phạm vi đã có. Lịch sử thay đổi sẽ được lưu trong nhật ký thay đổi.</div> : null}<div className="detail-grid"><label><span>Khoa/phòng</span><select value={scope.department_id} onChange={(e) => setScope({ ...scope, department_id: e.target.value })}><option value="">Chọn...</option>{departments.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select></label><label><span>Quy trình</span><input value={scope.process_name} onChange={(e) => setScope({ ...scope, process_name: e.target.value })} /></label><label><span>Khu vực</span><input value={scope.area_name} onChange={(e) => setScope({ ...scope, area_name: e.target.value })} /></label><label className="wide"><span>Mô tả phạm vi</span><DictationTextarea rows={2} value={scope.scope_description} onValueChange={(value) => setScope({ ...scope, scope_description: value })} disabled={busy||refreshing} /></label></div><div className="audit-form-actions"><button type="button" className="button secondary" disabled={busy||refreshing || (!scope.department_id && !scope.process_name && !scope.area_name && !scope.scope_description)} onClick={saveScope}>{editingScopeId ? "Lưu sửa phạm vi" : "Thêm phạm vi"}</button>{editingScopeId ? <button type="button" className="button tertiary" disabled={busy||refreshing} onClick={() => { setEditingScopeId(null); setScope(EMPTY_SCOPE); }}>Hủy sửa</button> : null}</div></div> : null}

      {scopeRows.length ? <div className="table-wrap"><table><thead><tr><th>Khoa/phòng</th><th>Quy trình</th><th>Khu vực</th><th>Phạm vi</th>{status === "DRAFT" && canManage ? <th>Thao tác</th> : null}</tr></thead><tbody>{scopeRows.map((x) => <tr key={x.id}><td>{x.department || "-"}</td><td>{x.process || "-"}</td><td>{x.area || "-"}</td><td>{x.description || "-"}</td>{status === "DRAFT" && canManage ? <td><div className="audit-setup-actions"><button type="button" className="button tertiary small" disabled={busy||refreshing} onClick={() => editScope(x.id)}>Sửa</button><button type="button" className="button tertiary small" disabled={busy||refreshing} onClick={() => deleteScope(x.id)}>Xóa</button></div></td> : null}</tr>)}</tbody></table></div> : null}
      {status === "DRAFT" && canManage ? <button className="button primary" disabled={busy||refreshing || scopes < 1} onClick={() => run("START")}>Bắt đầu Audit</button> : null}

      {status === "IN_PROGRESS" && canManage ? <div className="page-stack"><h3>{editingSessionId ? "Sửa phiên đánh giá nội bộ PLANNED" : "Tạo phiên thực hiện đánh giá nội bộ"}</h3>{editingSessionId ? <div className="audit-edit-note">Chỉ lịch phiên còn PLANNED được phép sửa. Phiên đã thực hiện sẽ được khóa để giữ lịch sử.</div> : null}<div className="detail-grid"><label><span>Bắt đầu *</span><input type="datetime-local" value={session.scheduled_start} onChange={(e) => setSession({ ...session, scheduled_start: e.target.value })} /></label><label><span>Kết thúc</span><input type="datetime-local" value={session.scheduled_end} onChange={(e) => setSession({ ...session, scheduled_end: e.target.value })} /></label><label><span>Khoa/phòng</span><select value={session.department_id} onChange={(e) => setSession({ ...session, department_id: e.target.value })}><option value="">Chọn...</option>{departments.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select></label><label><span>Địa điểm</span><input value={session.location} onChange={(e) => setSession({ ...session, location: e.target.value })} /></label></div><div className="audit-form-actions"><button type="button" className="button secondary" disabled={busy||refreshing || !session.scheduled_start} onClick={saveSession}>{editingSessionId ? "Lưu sửa phiên" : "Tạo phiên đánh giá nội bộ"}</button>{editingSessionId ? <button type="button" className="button tertiary" disabled={busy||refreshing} onClick={() => { setEditingSessionId(null); setSession(EMPTY_SESSION); }}>Hủy sửa</button> : null}</div></div> : null}

      {sessionRows.length ? <div className="table-wrap"><table><thead><tr><th>Bắt đầu</th><th>Kết thúc</th><th>Khoa/phòng</th><th>Địa điểm</th><th>Trạng thái</th>{status === "IN_PROGRESS" && canManage ? <th>Thao tác</th> : null}</tr></thead><tbody>{sessionRows.map((x) => <tr key={x.id}><td>{x.start}</td><td>{x.end || "-"}</td><td>{x.department || "-"}</td><td>{x.location || "-"}</td><td>{x.status}</td>{status === "IN_PROGRESS" && canManage ? <td>{String(x.status || "PLANNED").toUpperCase() === "PLANNED" ? <div className="audit-setup-actions"><button type="button" className="button tertiary small" disabled={busy||refreshing} onClick={() => editSession(x.id)}>Sửa</button><button type="button" className="button tertiary small" disabled={busy||refreshing} onClick={() => deleteSession(x.id)}>Xóa</button></div> : <span>Đã khóa</span>}</td> : null}</tr>)}</tbody></table></div> : null}
      {pendingDelete ? <div className="audit-finding-box">
        <div><h3>{pendingDelete.type === "SCOPE" ? "Xác nhận xóa phạm vi nhập nhầm" : "Xác nhận xóa phiên PLANNED nhập nhầm"}</h3><p>Ghi rõ lý do để lưu nhật ký thay đổi. Thao tác không thực hiện cho tới khi bấm xác nhận.</p></div>
        <label>Lý do *<DictationTextarea rows={3} value={deleteReason} onValueChange={setDeleteReason} disabled={busy||refreshing} placeholder="Nêu lý do xóa dữ liệu nhập nhầm và thông tin cần lưu vết." /></label>
        <div className="audit-form-actions"><button type="button" className="button secondary" disabled={busy||refreshing} onClick={() => { setPendingDelete(null); setDeleteReason(""); }}>Hủy</button><button type="button" className="button primary" disabled={busy||refreshing || !deleteReason.trim()} onClick={confirmDelete}>Xác nhận xóa</button></div>
      </div> : null}
      {findingRows.length ? <div className="table-wrap"><table><thead><tr><th>Mã Finding</th><th>Tham chiếu Audit</th><th>Khoa/phòng</th><th>Mức độ</th><th>Hạn</th><th>Trạng thái</th><th></th></tr></thead><tbody>{findingRows.map((x) => <tr key={x.id}><td><strong>{x.code}</strong><small className="subline">{x.title}</small></td><td>{x.sourceRef}</td><td>{x.department}</td><td>{x.severity}</td><td>{x.dueDate || "-"}</td><td>{x.status}</td><td><Link className="button tertiary small" href={x.href}>Mở Finding</Link></td></tr>)}</tbody></table></div> : null}

      {canManage && ["IN_PROGRESS", "DRAFT_REPORT", "REPORT_REVIEW", "FOLLOW_UP"].includes(status) ? <div className="audit-finding-box">
        <div><h3>Ghi nhận phát hiện → tự tạo Finding</h3><p>Nhập một lần tại đánh giá nội bộ. QARICA tự tạo điểm chưa đạt, giao người xử lý, gửi thông báo và giữ liên kết truy vết. Cùng mã tham chiếu trong đánh giá nội bộ sẽ không tạo trùng.</p></div>
        <div className="detail-grid">
          <label><span>Mã / tham chiếu phát hiện *</span><input value={finding.source_ref} maxLength={120} placeholder="Ví dụ: NC-01 / QT-03" onChange={(e) => setFinding({ ...finding, source_ref: e.target.value })} /></label>
          <label><span>Mức độ *</span><select value={finding.severity} onChange={(e) => setFinding({ ...finding, severity: e.target.value })}><option value="MINOR">Nhẹ</option><option value="MAJOR">Nghiêm trọng</option><option value="CRITICAL">Tới hạn</option></select></label>
          <label><span>Khoa/phòng chịu khắc phục *</span><select value={finding.lead_department_id} onChange={(e) => setFinding({ ...finding, lead_department_id: e.target.value, owner_user_id: "" })}><option value="">- Chọn khoa/phòng -</option>{departments.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select></label>
          <label><span>Người phụ trách *</span><select value={finding.owner_user_id} disabled={!finding.lead_department_id} onChange={(e) => setFinding({ ...finding, owner_user_id: e.target.value })}><option value="">- Chọn người -</option>{filteredFindingOwners.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select></label>
          <label><span>Hạn khắc phục *</span><VnDateInput value={finding.due_date} onChange={(e) => setFinding({ ...finding, due_date: e.target.value })} /></label>
          <label className="wide"><span>Mô tả phát hiện / điểm không phù hợp *</span><DictationTextarea rows={3} value={finding.description} onValueChange={(value) => setFinding({ ...finding, description: value })} disabled={busy||refreshing} /></label>
        </div>
        <DuplicateHint type="FINDING" title={finding.description} departmentId={finding.lead_department_id || undefined} date={new Date().toISOString().slice(0, 10)} hrefBase="/findings" />
        {finding.lead_department_id && !filteredFindingOwners.length ? <div className="alert info">Khoa/phòng này chưa có người dùng hoạt động được gán làm đơn vị chính. Cần cập nhật người phụ trách trước khi tạo Finding.</div> : null}
        <div className="audit-form-actions"><button className="button primary" type="button" disabled={busy||refreshing || !finding.source_ref.trim() || !finding.description.trim() || !finding.due_date || !finding.lead_department_id || !finding.owner_user_id} onClick={createFinding}>Tạo điểm chưa đạt từ Audit</button></div>
      </div> : null}

      {status === "IN_PROGRESS" && canManage ? <button className="button primary" disabled={busy||refreshing || sessions < 1 || evidence < 1} onClick={() => run("SUBMIT_REPORT")}>Gửi báo cáo rà soát</button> : null}
      {["DRAFT_REPORT", "REPORT_REVIEW"].includes(status) && canManage ? <button className="button primary" disabled={busy||refreshing} onClick={() => run("START_FOLLOW_UP")}>Chuyển theo dõi Finding</button> : null}
      {status === "FOLLOW_UP" && canManage ? <div className="page-stack"><label>Kết luận đóng Đánh giá nội bộ / Truy vết *<DictationTextarea rows={3} value={closeConclusion} onValueChange={setCloseConclusion} disabled={busy||refreshing} placeholder="Tóm tắt kết quả follow-up, tình trạng điểm chưa đạt và cơ sở đóng Đánh giá nội bộ / Truy vết." /></label><button className="button primary" disabled={busy||refreshing || openFindings > 0 || !closeConclusion.trim()} onClick={() => run("CLOSE", { comment: closeConclusion.trim() })}>Đóng Đánh giá nội bộ / Truy vết</button></div> : null}
    </div>
  </section>;
}
