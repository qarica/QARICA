"use client";

import { useState } from "react";

import { VnDateInput } from "@/components/vn-date-input";
type Department = { id: string; name: string };
type Credential = { id: string; full_name: string };
type Registration = {
  id: string;
  department_id: string;
  physician_name: string;
  physician_code: string | null;
  role_type: "GDTT_TK" | "BS";
  case_type: "NEW_HIRE" | "INTERNAL_TRANSFER";
  effective_date: string;
  deadline: string;
  status: "PENDING" | "REGISTERED";
  notes: string | null;
  credential_id: string | null;
};

const ROLE_LABEL: Record<string, string> = { GDTT_TK: "GĐTT / Trưởng khoa", BS: "Bác sĩ" };
const CASE_LABEL: Record<string, string> = { NEW_HIRE: "Nhân sự mới", INTERNAL_TRANSFER: "Luân chuyển nội bộ" };

const DUE_SOON_WINDOW_DAYS = 5;

function today() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
}
function formatDate(value: string) {
  return new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(`${value}T00:00:00`));
}
function daysUntil(deadline: string, now: string) {
  return Math.round((Date.parse(`${deadline}T00:00:00+07:00`) - Date.parse(`${now}T00:00:00+07:00`)) / 86400000);
}

export function PhysicianLicenseClient({
  departments,
  initialRegistrations,
  credentials,
  canManage,
  attention,
}: {
  departments: Department[];
  initialRegistrations: Registration[];
  credentials: Credential[];
  canManage: boolean;
  // Bộ lọc từ thanh "Cần xử lý": hồ sơ chờ đăng ký đã quá hạn, hoặc đến hạn trong 7 ngày.
  attention?: "overdue" | "soon";
}) {
  const [registrations, setRegistrations] = useState(initialRegistrations);
  const [showCreate, setShowCreate] = useState(false);
  const [search, setSearch] = useState("");
  const [departmentId, setDepartmentId] = useState(departments[0]?.id || "");
  const [physicianName, setPhysicianName] = useState("");
  const [physicianCode, setPhysicianCode] = useState("");
  const [roleType, setRoleType] = useState<"GDTT_TK" | "BS">("BS");
  const [caseType, setCaseType] = useState<"NEW_HIRE" | "INTERNAL_TRANSFER">("NEW_HIRE");
  const [effectiveDate, setEffectiveDate] = useState("");
  const [credentialId, setCredentialId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [onlyPending, setOnlyPending] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{ department_id: string; physician_name: string; physician_code: string; role_type: "GDTT_TK" | "BS"; case_type: "NEW_HIRE" | "INTERNAL_TRANSFER"; effective_date: string; notes: string; credential_id: string } | null>(null);

  const departmentName = (id: string) => departments.find((d) => d.id === id)?.name || "-";
  const credentialName = (id: string | null) => (id ? credentials.find((c) => c.id === id)?.full_name : null) || "-";

  function startEdit(reg: Registration) {
    setError("");
    setEditingId(reg.id);
    setEditDraft({
      department_id: reg.department_id,
      physician_name: reg.physician_name,
      physician_code: reg.physician_code || "",
      role_type: reg.role_type,
      case_type: reg.case_type,
      effective_date: reg.effective_date,
      notes: reg.notes || "",
      credential_id: reg.credential_id || "",
    });
  }

  async function saveEdit(reg: Registration) {
    if (!editDraft) return;
    if (!editDraft.physician_name.trim()) {
      setError("Chưa nhập tên bác sĩ.");
      return;
    }
    if (!editDraft.effective_date) {
      setError("Chưa chọn ngày hiệu lực.");
      return;
    }
    setBusy(true);
    setError("");
    const res = await fetch(`/api/physician-license/registrations/${reg.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "UPDATE",
        department_id: editDraft.department_id,
        physician_name: editDraft.physician_name.trim(),
        physician_code: editDraft.physician_code.trim() || null,
        role_type: editDraft.role_type,
        case_type: editDraft.case_type,
        effective_date: editDraft.effective_date,
        notes: editDraft.notes.trim() || null,
        credential_id: editDraft.credential_id || null,
      }),
    });
    const body = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(body.error || "Không lưu được.");
      return;
    }
    setRegistrations((v) => v.map((r) => (r.id === reg.id ? { ...r, ...body.registration } : r)));
    setEditingId(null);
    setEditDraft(null);
  }

  async function removeRegistration(reg: Registration) {
    if (!window.confirm(`Xoá khai báo của "${reg.physician_name}"? Không thể hoàn tác.`)) return;
    setError("");
    const res = await fetch(`/api/physician-license/registrations/${reg.id}`, { method: "DELETE" });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(body.error || "Không xoá được.");
      return;
    }
    setRegistrations((v) => v.filter((r) => r.id !== reg.id));
  }

  async function submit() {
    if (!physicianName.trim()) {
      setError("Chưa nhập tên bác sĩ.");
      return;
    }
    if (!effectiveDate) {
      setError("Chưa chọn ngày hiệu lực.");
      return;
    }
    setBusy(true);
    setError("");
    const res = await fetch("/api/physician-license/registrations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        department_id: departmentId,
        physician_name: physicianName.trim(),
        physician_code: physicianCode.trim() || null,
        role_type: roleType,
        case_type: caseType,
        effective_date: effectiveDate,
        credential_id: credentialId || null,
      }),
    });
    const body = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(body.error || "Không lưu được.");
      return;
    }
    setRegistrations((v) => [body.registration as Registration, ...v]);
    setPhysicianName("");
    setPhysicianCode("");
    setEffectiveDate("");
    setCredentialId("");
  }

  async function markRegistered(reg: Registration) {
    setError("");
    const res = await fetch(`/api/physician-license/registrations/${reg.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "REGISTER" }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(body.error || "Không cập nhật được.");
      return;
    }
    setRegistrations((v) => v.map((r) => (r.id === reg.id ? { ...r, ...body.registration } : r)));
  }

  const attentionDay = today();
  const attentionLimit = new Date(Date.parse(`${attentionDay}T00:00:00Z`) + 7 * 86400000).toISOString().slice(0, 10);
  const byAttention = (r: Registration) => !attention || (r.status === "PENDING" && (attention === "overdue" ? r.deadline < attentionDay : r.deadline >= attentionDay && r.deadline <= attentionLimit));
  const visible = (onlyPending ? registrations.filter((r) => r.status === "PENDING") : registrations).filter(byAttention).filter((r) => !search.trim() || [r.physician_name, r.physician_code, departmentName(r.department_id)].some((v) => String(v ?? "").toLocaleLowerCase("vi").includes(search.trim().toLocaleLowerCase("vi"))));
  const now = today();

  return (
    <div className="physician-license-overview mobile-module-redesign">
      <div className="pl-overview-kpis"><div><small>Tổng hồ sơ</small><strong>{registrations.length}</strong></div><div><small>Chưa đăng ký</small><strong>{registrations.filter((r) => r.status === "PENDING").length}</strong></div><div><small>Quá hạn</small><strong>{registrations.filter((r) => r.status === "PENDING" && r.deadline < today()).length}</strong></div></div>
      {canManage ? (
        <section className="panel">
          <div className="panel-title">
            <div>
              <h2>Khai báo đăng ký hành nghề</h2>
              <p>Hạn tự tính: GĐTT/Trưởng khoa 14 ngày, Bác sĩ 60 ngày kể từ ngày hiệu lực; luân chuyển nội bộ phải đăng ký trước 10 ngày.</p>
            </div>
          </div>
          <button type="button" className="button secondary pl-create-toggle" aria-expanded={showCreate} onClick={() => setShowCreate((v) => !v)}>{showCreate ? "Thu gọn biểu mẫu" : "+ Khai báo hồ sơ mới"}</button>
          <div className={showCreate ? "pl-form mobile-collapsible-form is-open" : "pl-form mobile-collapsible-form"}>
            <input className="input" placeholder="Tên bác sĩ..." value={physicianName} onChange={(e) => setPhysicianName(e.target.value)} />
            <div className="pl-form-row">
              <select className="input" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} disabled={!departments.length}>
                {departments.length ? null : <option value="">- Chưa có khoa/phòng nào -</option>}
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
              <input className="input" placeholder="Mã nhân viên (tùy chọn)" value={physicianCode} onChange={(e) => setPhysicianCode(e.target.value)} />
            </div>
            <div className="pl-form-row">
              <select className="input" value={roleType} onChange={(e) => setRoleType(e.target.value as any)}>
                <option value="BS">Bác sĩ</option>
                <option value="GDTT_TK">GĐTT / Trưởng khoa</option>
              </select>
              <select className="input" value={caseType} onChange={(e) => setCaseType(e.target.value as any)}>
                <option value="NEW_HIRE">Nhân sự mới</option>
                <option value="INTERNAL_TRANSFER">Luân chuyển nội bộ</option>
              </select>
              <VnDateInput className="input" value={effectiveDate} onChange={(e) => setEffectiveDate(e.target.value)} />
            </div>
            {credentials.length ? (
              <select className="input" value={credentialId} onChange={(e) => setCredentialId(e.target.value)} aria-label="Hồ sơ năng lực hành nghề liên kết">
                <option value="">- Chưa liên kết hồ sơ năng lực hành nghề -</option>
                {credentials.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.full_name}
                  </option>
                ))}
              </select>
            ) : null}
            {error ? <div className="alert error">{error}</div> : null}
            <button className="button primary" disabled={busy || !physicianName.trim() || !effectiveDate || !departmentId} onClick={() => void submit()}>
              Khai báo
            </button>
          </div>
        </section>
      ) : null}

      <section className="panel">
        <div className="panel-title">
          <h2>Danh sách theo dõi</h2>
          <label className="inline-check">
            <input type="checkbox" checked={onlyPending} onChange={(e) => setOnlyPending(e.target.checked)} /> Chỉ hiện chưa đăng ký
          </label>
        </div>
        <input className="input pl-search" aria-label="Tìm bác sĩ" placeholder="Tìm bác sĩ, mã nhân viên, khoa/phòng..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Bác sĩ</th>
                <th>Hồ sơ năng lực hành nghề</th>
                <th>Khoa/Phòng</th>
                <th>Vai trò</th>
                <th>Trường hợp</th>
                <th>Hạn đăng ký</th>
                <th>Trạng thái</th>
                {canManage ? <th>Thao tác</th> : null}
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => {
                const overdue = r.status === "PENDING" && r.deadline < now;
                const dueSoon = r.status === "PENDING" && !overdue && daysUntil(r.deadline, now) <= DUE_SOON_WINDOW_DAYS;
                if (editingId === r.id && editDraft) {
                  return (
                    <tr key={r.id}>
                      <td data-label="Bác sĩ">
                        <input className="input" value={editDraft.physician_name} onChange={(e) => setEditDraft({ ...editDraft, physician_name: e.target.value })} placeholder="Tên bác sĩ" style={{ marginBottom: 4 }} />
                        <input className="input" value={editDraft.physician_code} onChange={(e) => setEditDraft({ ...editDraft, physician_code: e.target.value })} placeholder="Mã nhân viên" />
                      </td>
                      <td data-label="Hồ sơ năng lực hành nghề">
                        <select className="input" value={editDraft.credential_id} onChange={(e) => setEditDraft({ ...editDraft, credential_id: e.target.value })}>
                          <option value="">- Chưa liên kết -</option>
                          {credentials.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
                        </select>
                      </td>
                      <td data-label="Khoa/Phòng">
                        <select className="input" value={editDraft.department_id} onChange={(e) => setEditDraft({ ...editDraft, department_id: e.target.value })}>
                          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                        </select>
                      </td>
                      <td data-label="Vai trò">
                        <select className="input" value={editDraft.role_type} onChange={(e) => setEditDraft({ ...editDraft, role_type: e.target.value as any })}>
                          <option value="BS">Bác sĩ</option>
                          <option value="GDTT_TK">GĐTT / Trưởng khoa</option>
                        </select>
                      </td>
                      <td data-label="Trường hợp">
                        <select className="input" value={editDraft.case_type} onChange={(e) => setEditDraft({ ...editDraft, case_type: e.target.value as any })}>
                          <option value="NEW_HIRE">Nhân sự mới</option>
                          <option value="INTERNAL_TRANSFER">Luân chuyển nội bộ</option>
                        </select>
                      </td>
                      <td data-label="Hạn đăng ký">
                        <VnDateInput className="input" value={editDraft.effective_date} onChange={(e) => setEditDraft({ ...editDraft, effective_date: e.target.value })} />
                      </td>
                      <td data-label="Trạng thái">-</td>
                      <td data-label="Thao tác" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <button className="button primary small" disabled={busy} onClick={() => void saveEdit(r)}>Lưu</button>
                        <button className="button tertiary small" disabled={busy} onClick={() => { setEditingId(null); setEditDraft(null); }}>Huỷ</button>
                      </td>
                    </tr>
                  );
                }
                return (
                  <tr key={r.id}>
                    <td data-label="Bác sĩ">
                      {r.physician_name}
                      {r.physician_code ? ` (${r.physician_code})` : ""}
                    </td>
                    <td data-label="Hồ sơ năng lực hành nghề">{r.credential_id ? credentialName(r.credential_id) : "-"}</td>
                    <td data-label="Khoa/Phòng">{departmentName(r.department_id)}</td>
                    <td data-label="Vai trò">{ROLE_LABEL[r.role_type]}</td>
                    <td data-label="Trường hợp">{CASE_LABEL[r.case_type]}</td>
                    <td data-label="Hạn đăng ký">{formatDate(r.deadline)}</td>
                    <td data-label="Trạng thái">
                      <span className={`status-badge ${r.status === "REGISTERED" ? "success" : overdue ? "danger" : dueSoon ? "warning" : "info"}`}>
                        {r.status === "REGISTERED" ? "Đã đăng ký" : overdue ? "Quá hạn" : dueSoon ? "Sắp hết hạn" : "Chưa đăng ký"}
                      </span>
                    </td>
                    {canManage ? (
                      <td data-label="Thao tác" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        {r.status === "PENDING" ? (
                          <>
                            <button className="button primary small" onClick={() => void markRegistered(r)}>
                              Đánh dấu đã đăng ký
                            </button>
                            <button className="button tertiary small" onClick={() => startEdit(r)}>Sửa</button>
                            <button className="button tertiary small" onClick={() => void removeRegistration(r)}>Xoá</button>
                          </>
                        ) : (
                          "-"
                        )}
                      </td>
                    ) : null}
                  </tr>
                );
              })}
              {!visible.length ? (
                <tr>
                  <td colSpan={canManage ? 8 : 7} className="empty-state compact">
                    Không có bản ghi nào.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
      <style jsx>{`
        .physician-license-overview {
          display: grid;
          gap: 16px;
        }
        .pl-form {
          display: grid;
          gap: 8px;
          padding: 0 12px 12px;
        }
        .pl-form-row {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          gap: 8px;
        }
        @media (max-width: 760px) {
          .pl-form-row {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}
