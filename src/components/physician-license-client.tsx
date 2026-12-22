"use client";

import { useDeferredValue, useState } from "react";

import { DataTable, type DataTableColumn } from "@/components/data-table";
import { Icon } from "@/components/icon";
import { PracticeKpis, PracticeListToolbar, PracticeManagementStyles } from "@/components/practice-management-ui";
import { PracticeImportPanel } from "@/components/practice-import-panel";
import { VnDateInput } from "@/components/vn-date-input";
type Department = { id: string; name: string };
type Credential = { id: string; full_name: string };
export type Registration = {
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
  embedded = false,
  allowCreate = true,
  scope,
  selectedCredential,
  onChanged,
}: {
  departments: Department[];
  initialRegistrations: Registration[];
  credentials: Credential[];
  canManage: boolean;
  // Bộ lọc từ thanh "Cần xử lý": hồ sơ chờ đăng ký đã quá hạn, hoặc đến hạn trong 7 ngày.
  attention?: "overdue" | "soon";
  embedded?: boolean;
  allowCreate?: boolean;
  scope?: string | null; // null = chưa liên kết; undefined = mọi đăng ký được phép xem
  selectedCredential?: Credential & { department_id: string | null };
  onChanged?: () => void;
}) {
  const [registrations, setRegistrations] = useState(initialRegistrations);
  const [showCreate, setShowCreate] = useState(false);
  const [search, setSearch] = useState("");
  // Gõ tìm không khóa ô nhập: lọc theo giá trị hoãn để danh sách lớn không làm giật.
  const deferredSearch = useDeferredValue(search);
  const [departmentId, setDepartmentId] = useState("");
  const [physicianName, setPhysicianName] = useState("");
  const [physicianCode, setPhysicianCode] = useState("");
  const [roleType, setRoleType] = useState<"GDTT_TK" | "BS">("BS");
  const [caseType, setCaseType] = useState<"NEW_HIRE" | "INTERNAL_TRANSFER">("NEW_HIRE");
  const [effectiveDate, setEffectiveDate] = useState("");
  const [credentialId, setCredentialId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [onlyPending, setOnlyPending] = useState(!embedded);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{ department_id: string; physician_name: string; physician_code: string; role_type: "GDTT_TK" | "BS"; case_type: "NEW_HIRE" | "INTERNAL_TRANSFER"; effective_date: string; notes: string; credential_id: string } | null>(null);

  const departmentName = (id: string) => departments.find((d) => d.id === id)?.name || "-";
  const credentialName = (id: string | null) => (id ? credentials.find((c) => c.id === id)?.full_name : null) || "-";

  function startCreate() {
    setError("");
    setPhysicianName(selectedCredential?.full_name || "");
    setDepartmentId(selectedCredential?.department_id || "");
    setCredentialId(selectedCredential?.id || "");
    setPhysicianCode("");
    setEffectiveDate("");
    setShowCreate(true);
  }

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
    onChanged?.();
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
    onChanged?.();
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
        credential_id: selectedCredential?.id || credentialId || null,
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
    setShowCreate(false);
    onChanged?.();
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
    onChanged?.();
  }

  const attentionDay = today();
  const attentionLimit = new Date(Date.parse(`${attentionDay}T00:00:00Z`) + 7 * 86400000).toISOString().slice(0, 10);
  const byAttention = (r: Registration) => !attention || (r.status === "PENDING" && (attention === "overdue" ? r.deadline < attentionDay : r.deadline >= attentionDay && r.deadline <= attentionLimit));
  const scoped = scope === undefined ? registrations : registrations.filter(r => r.credential_id === scope);
  const visible = (onlyPending ? scoped.filter((r) => r.status === "PENDING") : scoped).filter(byAttention).filter((r) => !deferredSearch.trim() || [r.physician_name, r.physician_code, departmentName(r.department_id)].some((v) => String(v ?? "").toLocaleLowerCase("vi").includes(deferredSearch.trim().toLocaleLowerCase("vi"))));
  const now = today();

  // Cột của bảng "Danh sách theo dõi". Dòng đang sửa (editingId) hiển thị ô nhập thay cho giá trị.
  const isEditing = (r: Registration) => editingId === r.id && !!editDraft;
  const physicianColumns: DataTableColumn<Registration>[] = [
    { key: "staff-code", label: "Mã nhân viên", detail: true, exportValue: (r) => r.physician_code || "", render: (r) => r.physician_code || "-" },
    { key: "effective", label: "Ngày hiệu lực", detail: true, exportValue: (r) => formatDate(r.effective_date), render: (r) => formatDate(r.effective_date) },
    {
      key: "physician", label: "Bác sĩ", kind: "title", exportValue: (r) => r.physician_name,
      render: (r) => isEditing(r) && editDraft ? (
        <>
          <input className="input" value={editDraft.physician_name} onChange={(e) => setEditDraft({ ...editDraft, physician_name: e.target.value })} placeholder="Tên bác sĩ" style={{ marginBottom: 6 }} />
          <input className="input" value={editDraft.physician_code} onChange={(e) => setEditDraft({ ...editDraft, physician_code: e.target.value })} placeholder="Mã nhân viên" />
        </>
      ) : (<>{r.physician_name}{r.physician_code ? ` (${r.physician_code})` : ""}</>),
    },
    {
      key: "credential", label: "Hồ sơ năng lực", exportValue: (r) => credentialName(r.credential_id),
      render: (r) => isEditing(r) && editDraft ? (
        <select className="input" value={editDraft.credential_id} onChange={(e) => setEditDraft({ ...editDraft, credential_id: e.target.value })}>
          <option value="">- Chưa liên kết -</option>
          {credentials.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
        </select>
      ) : (r.credential_id ? credentialName(r.credential_id) : "-"),
    },
    {
      key: "department", label: "Khoa/Phòng", exportValue: (r) => departmentName(r.department_id),
      render: (r) => isEditing(r) && editDraft ? (
        <select className="input" value={editDraft.department_id} onChange={(e) => setEditDraft({ ...editDraft, department_id: e.target.value })}>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      ) : departmentName(r.department_id),
    },
    {
      key: "role", label: "Vai trò", exportValue: (r) => ROLE_LABEL[r.role_type],
      render: (r) => isEditing(r) && editDraft ? (
        <select className="input" value={editDraft.role_type} onChange={(e) => setEditDraft({ ...editDraft, role_type: e.target.value as any })}>
          <option value="BS">Bác sĩ</option>
          <option value="GDTT_TK">GĐTT / Trưởng khoa</option>
        </select>
      ) : ROLE_LABEL[r.role_type],
    },
    {
      key: "case", label: "Trường hợp", exportValue: (r) => CASE_LABEL[r.case_type],
      render: (r) => isEditing(r) && editDraft ? (
        <select className="input" value={editDraft.case_type} onChange={(e) => setEditDraft({ ...editDraft, case_type: e.target.value as any })}>
          <option value="NEW_HIRE">Nhân sự mới</option>
          <option value="INTERNAL_TRANSFER">Luân chuyển nội bộ</option>
        </select>
      ) : CASE_LABEL[r.case_type],
    },
    {
      key: "deadline", label: "Hạn đăng ký", exportValue: (r) => formatDate(r.deadline),
      render: (r) => isEditing(r) && editDraft
        ? <VnDateInput className="input" value={editDraft.effective_date} onChange={(e) => setEditDraft({ ...editDraft, effective_date: e.target.value })} />
        : formatDate(r.deadline),
    },
    {
      key: "status", label: "Trạng thái", exportValue: (r) => r.status === "REGISTERED" ? "Đã đăng ký" : r.deadline < now ? "Quá hạn" : "Chưa đăng ký",
      render: (r) => {
        if (isEditing(r)) return "-";
        const overdue = r.status === "PENDING" && r.deadline < now;
        const dueSoon = r.status === "PENDING" && !overdue && daysUntil(r.deadline, now) <= DUE_SOON_WINDOW_DAYS;
        return (
          <span className={`status-badge ${r.status === "REGISTERED" ? "success" : overdue ? "danger" : dueSoon ? "warning" : "info"}`}>
            {r.status === "REGISTERED" ? "Đã đăng ký" : overdue ? "Quá hạn" : dueSoon ? "Sắp hết hạn" : "Chưa đăng ký"}
          </span>
        );
      },
    },
    ...(canManage ? [{
      key: "actions", label: "Thao tác",
      render: (r: Registration) => isEditing(r) ? (
        <div className="practice-row-actions">
          <button className="button primary small" disabled={busy} onClick={() => void saveEdit(r)}>Lưu</button>
          <button className="button tertiary small" disabled={busy} onClick={() => { setEditingId(null); setEditDraft(null); }}>Huỷ</button>
        </div>
      ) : r.status === "PENDING" ? (
        <div className="practice-row-actions">
          <button className="button primary small" onClick={() => void markRegistered(r)}>Đánh dấu đã đăng ký</button>
          <button className="button tertiary small" onClick={() => startEdit(r)}>Sửa</button>
          <button className="button tertiary small" onClick={() => void removeRegistration(r)}>Xoá</button>
        </div>
      ) : "-",
    }] : []),
  ];

  return (
    <div className="physician-license-overview practice-management-body">
      <PracticeManagementStyles />
      {!embedded && <PracticeKpis items={[
        {label:"Tổng hồ sơ",value:registrations.length,tone:"blue"},
        {label:"Chưa đăng ký",value:registrations.filter(r=>r.status==="PENDING").length,tone:"amber"},
        {label:"Quá hạn",value:registrations.filter(r=>r.status==="PENDING"&&r.deadline<now).length,tone:"red"},
      ]}/>}
      {!embedded && canManage && <PracticeImportPanel kind="registrations" departments={departments} onImported={rows=>setRegistrations(prev=>[...rows as Registration[],...prev])} />}
      <section className="panel practice-list">
        <PracticeListToolbar title={selectedCredential ? "Lịch sử đăng ký hành nghề" : "Danh sách theo dõi đăng ký"} search={search} onSearch={setSearch} placeholder="Tìm bác sĩ, mã nhân viên, khoa/phòng..." onCreate={canManage&&allowCreate?startCreate:undefined}>
          <label className="inline-check"><input type="checkbox" checked={onlyPending} onChange={e=>setOnlyPending(e.target.checked)}/> Chỉ hiện chưa đăng ký</label>
        </PracticeListToolbar>
        {!showCreate&&error?<div className="alert error" role="alert">{error}</div>:null}
        <DataTable rows={visible} rowKey={r=>r.id} emptyText="Không có bản ghi nào." columns={physicianColumns} exportName="theo-doi-dang-ky-hanh-nghe" pageSize={50}/>
      </section>
      {canManage&&showCreate&&<div className="modal-backdrop">
        <form className="modal-card" onSubmit={e=>{e.preventDefault();void submit()}}>
          <div className="modal-head"><h2>Khai báo đăng ký hành nghề</h2><button type="button" className="icon-button" aria-label="Đóng" disabled={busy} onClick={()=>setShowCreate(false)}><Icon name="x"/></button></div>
          <div className="modal-body">
            <p className="scope-note">Hạn tự tính: GĐTT/Trưởng khoa 14 ngày, Bác sĩ 60 ngày kể từ ngày hiệu lực; luân chuyển nội bộ trước 10 ngày.</p>
            <div className="form-stack">
              <div className="form-grid two">
                <label className="span-2">Tên bác sĩ *<input required value={physicianName} onChange={e=>setPhysicianName(e.target.value)}/></label>
                <label>Khoa/Phòng *<select required value={departmentId} onChange={e=>setDepartmentId(e.target.value)} disabled={!departments.length}><option value="">Chọn khoa/phòng</option>{departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
                <label>Mã nhân viên<input value={physicianCode} onChange={e=>setPhysicianCode(e.target.value)}/></label>
                <label>Vai trò<select value={roleType} onChange={e=>setRoleType(e.target.value as "BS"|"GDTT_TK")}><option value="BS">Bác sĩ</option><option value="GDTT_TK">GĐTT / Trưởng khoa</option></select></label>
                <label>Trường hợp<select value={caseType} onChange={e=>setCaseType(e.target.value as "NEW_HIRE"|"INTERNAL_TRANSFER")}><option value="NEW_HIRE">Nhân sự mới</option><option value="INTERNAL_TRANSFER">Luân chuyển nội bộ</option></select></label>
                <label>Ngày hiệu lực *<VnDateInput value={effectiveDate} onChange={e=>setEffectiveDate(e.target.value)}/></label>
                {credentials.length>0&&<label className="span-2">Hồ sơ năng lực hành nghề liên kết<select value={credentialId} disabled={!!selectedCredential} onChange={e=>setCredentialId(e.target.value)}><option value="">Chưa liên kết</option>{credentials.map(c=><option key={c.id} value={c.id}>{c.full_name}</option>)}</select></label>}
              </div>
              {error&&<div className="alert error" role="alert">{error}</div>}
            </div>
          </div>
          <div className="modal-footer"><button type="button" className="button secondary" disabled={busy} onClick={()=>setShowCreate(false)}>Huỷ</button><button type="submit" className="button primary" disabled={busy||!physicianName.trim()||!effectiveDate||!departmentId}>Lưu hồ sơ</button></div>
        </form>
      </div>}
    </div>
  );
}
