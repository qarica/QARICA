"use client";

import { Fragment, useDeferredValue, useMemo, useState } from "react";
import type { DataTableColumn } from "@/components/data-table-shared";
import { downloadXlsx } from "@/lib/xlsx-browser";
import type { XlsxCell } from "@/lib/xlsx-rows";
import { Icon } from "@/components/icon";
import { IncomingDuplicateHint } from "@/components/incoming-duplicate-hint";
import { suggestForDocument } from "@/lib/incoming-doc-suggestions";
import { IncomingAssignmentHint } from "@/components/incoming-assignment-hint";
import { VnDateInput } from "@/components/vn-date-input";
import {
  AssignmentTargetSelect,
  assignmentTargetToken,
  parseAssignmentTargetToken,
  type AssignmentTargetOption,
} from "@/components/assignment-target-select";

// Báo cáo thực tế: "Các loại công văn nên có list chọn" - trước đây
// document_type là input gõ tay tự do, mỗi người ghi một kiểu (không nhất
// quán, khó lọc/thống kê sau này). Danh mục cố định theo đúng 8 loại người
// dùng liệt kê - đây là phân loại nghiệp vụ hành chính chung (không khoá
// cứng theo 1 tổ chức/năm cụ thể, CLAUDE.md nguyên tắc 1), nên định nghĩa
// cố định như DOCUMENT_TYPES ở module document-publications là hợp lý.
const INCOMING_DOCUMENT_TYPES = [
  "Công văn hướng dẫn",
  "Công văn chỉ đạo",
  "Công văn đôn đốc",
  "Công văn đề nghị, yêu cầu",
  "Công văn phúc đáp",
  "Công văn giải trình",
  "Công văn thông báo",
  "Khác",
] as const;

// Báo cáo thực tế: "Cần có màu theo phân loại công văn để ưu tiên xử lý" -
// gắn mức ưu tiên cho từng loại công văn (chỉ đạo/đôn đốc cần xử lý gấp
// nhất, thông báo/giải trình không cấp thiết), tái dùng đúng 4 tone màu có
// sẵn của .status-badge (danger/warning/info/muted) trong globals.css -
// không thêm màu tuỳ ý mới ngoài bảng màu chung của app.
const DOCUMENT_TYPE_TONE: Record<string, string> = {
  "Công văn chỉ đạo": "danger",
  "Công văn đôn đốc": "danger",
  "Công văn đề nghị, yêu cầu": "warning",
  "Công văn hướng dẫn": "info",
  "Công văn phúc đáp": "info",
  "Công văn giải trình": "muted",
  "Công văn thông báo": "muted",
  "Khác": "muted",
};
function docTypeTone(type: string | null): string {
  return (type && DOCUMENT_TYPE_TONE[type]) || "muted";
}

type Department = { id: string; name: string };
type Profile = { user_id: string; full_name: string | null; email: string | null; primary_department_id: string | null };
type Task = {
  id: string;
  incoming_document_id: string;
  title: string;
  description: string | null;
  lead_user_id: string | null;
  collaborating_user_ids: string[];
  lead_department_id: string | null;
  collaborating_department_ids: string[];
  due_date: string | null;
  completed_at: string | null;
  created_at: string;
};
type Doc = {
  id: string;
  received_at: string;
  received_no: string | null;
  document_date: string | null;
  document_no: string | null;
  issuing_authority: string;
  summary: string;
  document_type: string | null;
  director_note: string | null;
  director_note_by: string | null;
  director_note_at: string | null;
  department_id: string | null;
  deployed_at: string | null;
  due_date: string | null;
  completed_at: string | null;
  completion_note: string | null;
  progress_feedback: string | null;
  file_path: string | null;
  file_name: string | null;
};

function today() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
}
function formatDate(value: string | null) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(`${value}T00:00:00`));
}
function formatDateTime(value: string | null) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(value));
}
function statusOf(doc: Doc, now: string): { label: string; tone: string } {
  if (doc.completed_at) {
    if (doc.due_date && doc.completed_at > doc.due_date) return { label: "Hoàn thành trễ hạn", tone: "warning" };
    return { label: "Hoàn thành đúng hạn", tone: "success" };
  }
  if (doc.due_date && doc.due_date < now) return { label: "Trễ hạn", tone: "danger" };
  return { label: "Đang xử lý", tone: "info" };
}

const emptyTaskForm = { title: "", description: "", leadDepartmentId: "", collaboratorDepartmentIds: [] as string[], leadUserId: "", collaboratorIds: [] as string[], dueDate: "" };

export function IncomingDocumentsClient({
  departments,
  initialDocuments,
  profiles,
  initialTasks,
  canManage,
  attention,
}: {
  departments: Department[];
  initialDocuments: Doc[];
  profiles: Profile[];
  initialTasks: Task[];
  canManage: boolean;
  // Bộ lọc từ thanh "Cần xử lý": công văn trễ hạn / chưa giao khoa-phòng (chỉ lọc danh sách, số tổng giữ nguyên).
  attention?: "overdue" | "unassigned";
}) {
  const [documents, setDocuments] = useState(initialDocuments);
  const [showIntake, setShowIntake] = useState(false);
  const [view] = useState<"intake" | "assign" | "tracking">("tracking");
  // Báo cáo thực tế: "công văn đã xử lý xong biến mất" - tab mặc định "Theo dõi xử lý"
  // từng ẩn mọi công văn đã có completed_at nên xử lý xong là mất khỏi màn hình (dữ liệu
  // vẫn còn nguyên, chỉ bị lọc). Nay tab này hiện CẢ đang xử lý lẫn đã xong, có thêm
  // bộ lọc tình trạng; mặc định "Tất cả".
  const [trackingStatus, setTrackingStatus] = useState<"all" | "active" | "done">("all");
  const [query, setQuery] = useState("");
  // Gõ tìm không khóa ô nhập: lọc theo giá trị hoãn để danh sách lớn không làm giật.
  const deferredQuery = useDeferredValue(query);
  const [receivedAt, setReceivedAt] = useState(today());
  const [issuingAuthority, setIssuingAuthority] = useState("");
  const [summary, setSummary] = useState("");
  const [documentNo, setDocumentNo] = useState("");
  const [documentType, setDocumentType] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [openDocIds, setOpenDocIds] = useState<Set<string>>(new Set());
  const [listLimit, setListLimit] = useState(30);
  const [editDraft, setEditDraft] = useState<Partial<Doc>>({});

  // File PDF/DOCX gốc chọn kèm lúc tiếp nhận - đính kèm vào công văn ngay
  // sau khi tạo thành công (không qua AI đọc).
  const [attachFile, setAttachFile] = useState<File | null>(null);

  // "Tạo công việc từ văn bản" - 1 chủ trì + nhiều phối hợp, mở theo từng dòng công văn.
  const [tasks, setTasks] = useState(initialTasks);
  const [expandedTaskDocId, setExpandedTaskDocId] = useState<string | null>(null);
  const [taskForm, setTaskForm] = useState(emptyTaskForm);
  const [taskBusy, setTaskBusy] = useState(false);
  const [taskError, setTaskError] = useState("");

  const departmentName = (id: string | null) => departments.find((d) => d.id === id)?.name || "-";
  const profileName = (id: string) => { const p = profiles.find((x) => x.user_id === id); return p?.full_name || p?.email || id; };
  const assignmentOptions = useMemo<AssignmentTargetOption[]>(() => {
    const deptNameById = new Map(departments.map((d) => [d.id, d.name]));
    return profiles.map((p) => ({ id: p.user_id, kind: "USER" as const, label: p.full_name || p.email || p.user_id, description: p.primary_department_id ? deptNameById.get(p.primary_department_id) || "-" : null }));
  }, [profiles, departments]);
  const now = today();
  const overdueCount = documents.filter((d) => !d.completed_at && !!d.due_date && d.due_date < now).length;
  const activeCount = documents.filter((d) => !d.completed_at).length;
  const completedCount = documents.length - activeCount;
  const attentionToday = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
  const filteredDocuments = documents.filter((d) => {
    if (attention === "overdue" && (!!d.completed_at || !d.due_date || d.due_date.slice(0, 10) >= attentionToday)) return false;
    if (attention === "unassigned" && (!!d.completed_at || !!d.department_id)) return false;
    if (view === "assign" && (!!d.department_id || !!d.completed_at)) return false;
    if (view === "tracking" && trackingStatus === "active" && !!d.completed_at) return false;
    if (view === "tracking" && trackingStatus === "done" && !d.completed_at) return false;
    const needle = deferredQuery.trim().toLocaleLowerCase("vi");
    return !needle || [d.summary, d.issuing_authority, d.document_no, d.received_no, departmentName(d.department_id)].some((v) => String(v ?? "").toLocaleLowerCase("vi").includes(needle));
  });

  const columns: DataTableColumn<Doc>[] = [
    { key: "received", label: "Ngày đến", kind: "code", sortValue: (d) => d.received_at, exportValue: (d) => formatDate(d.received_at), render: (d) => formatDate(d.received_at) },
    { key: "no", label: "Số văn bản / Cơ quan", sortValue: (d) => d.document_no, exportValue: (d) => `${d.document_no || ""} ${d.issuing_authority}`.trim(), render: (d) => <>{d.document_no || "-"}<small className="subline">{d.issuing_authority}</small></> },
    { key: "summary", label: "Trích yếu", kind: "title", sortValue: (d) => d.summary, exportValue: (d) => d.summary, render: (d) => d.summary },
    { key: "type", label: "Loại công văn", sortValue: (d) => d.document_type, exportValue: (d) => d.document_type || "", render: (d) => (d.document_type ? <span className={`status-badge ${docTypeTone(d.document_type)}`}>{d.document_type}</span> : "-") },
    {
      key: "file", label: "Đính kèm", kind: "icon", render: (doc) => (doc.file_name ? (
        <button type="button" className="doc-file-icon has-file" onClick={() => void viewFile(doc)} title={doc.file_name} aria-label={`Xem file đính kèm: ${doc.file_name}`}><Icon name="paperclip" size={16} /></button>
      ) : (
        <span className="doc-file-icon" aria-label="Không có tệp đính kèm" title="Không có tệp đính kèm"><Icon name="paperclip" size={16} /></span>
      )),
    },
    {
      key: "note", label: "Bút phê GĐ", exportValue: (d) => d.director_note || "", render: (doc) => (editingId === doc.id ? (
        <input className="input" placeholder="Bút phê..." value={String(editDraft.director_note ?? "")} onChange={(e) => setEditDraft((v) => ({ ...v, director_note: e.target.value }))} />
      ) : (
        <>
          {doc.director_note || "-"}
          {doc.director_note && doc.director_note_by ? <div><small className="muted">Bởi {doc.director_note_by} · {formatDateTime(doc.director_note_at)}</small></div> : null}
        </>
      )),
    },
    {
      key: "dept", label: "Đơn vị triển khai", sortValue: (d) => departmentName(d.department_id), exportValue: (d) => departmentName(d.department_id), render: (doc) => (editingId === doc.id ? (
        <select className="input" value={String(editDraft.department_id ?? "")} onChange={(e) => setEditDraft((v) => ({ ...v, department_id: e.target.value }))}>
          <option value="">- Chưa chọn -</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      ) : departmentName(doc.department_id)),
    },
    {
      key: "due", label: "Hạn xử lý", kind: "code", sortValue: (d) => d.due_date, exportValue: (d) => formatDate(d.due_date), render: (doc) => (editingId === doc.id ? (
        <VnDateInput className="input" value={String(editDraft.due_date ?? "")} onChange={(e) => setEditDraft((v) => ({ ...v, due_date: e.target.value }))} />
      ) : formatDate(doc.due_date)),
    },
    { key: "status", label: "Trạng thái", exportValue: (d) => statusOf(d, now).label, render: (doc) => { const st = statusOf(doc, now); return <span className={`status-badge ${st.tone}`}>{st.label}</span>; } },
    {
      key: "tasks", label: "Công việc", render: (doc) => {
        const docTasks = tasks.filter((t) => t.incoming_document_id === doc.id);
        return (
          <button type="button" className="button tertiary small" onClick={() => toggleTaskPanel(doc.id)}>
            {docTasks.length ? `${docTasks.filter((t) => t.completed_at).length}/${docTasks.length} xong` : "Chưa có"} {expandedTaskDocId === doc.id ? "▴" : "▾"}
          </button>
        );
      },
    },
    ...(canManage ? [{
      key: "actions", label: "Thao tác", render: (doc: Doc) => (editingId === doc.id ? (
        <div className="doc-edit-actions">
          <VnDateInput className="input" placeholder="Ngày hoàn thành" value={String(editDraft.completed_at ?? "")} onChange={(e) => setEditDraft((v) => ({ ...v, completed_at: e.target.value }))} />
          <button className="button primary small" onClick={() => void saveEdit(doc)}>Lưu</button>
          <button className="button tertiary small" onClick={() => setEditingId(null)}>Hủy</button>
        </div>
      ) : (
        <div className="doc-edit-actions">
          <button className="button secondary small" onClick={() => startEdit(doc)}>Cập nhật</button>
          <button className="button tertiary small" onClick={() => void removeDocument(doc)}>Xoá</button>
        </div>
      )),
    }] : []),
  ];

  async function submit() {
    if (!issuingAuthority.trim() || !summary.trim()) {
      setError("Chưa nhập đủ cơ quan ban hành và trích yếu nội dung.");
      return;
    }
    setBusy(true);
    setError("");
    const res = await fetch("/api/incoming-documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        received_at: receivedAt,
        issuing_authority: issuingAuthority.trim(),
        summary: summary.trim(),
        document_no: documentNo.trim() || null,
        document_type: documentType.trim() || null,
        due_date: dueDate || null,
      }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setBusy(false);
      setError(body.error || "Không lưu được.");
      return;
    }
    const created = body.document as Doc;
    if (attachFile) {
      const formData = new FormData();
      formData.append("file", attachFile);
      const fileRes = await fetch(`/api/incoming-documents/${created.id}/file`, { method: "POST", body: formData });
      const fileBody = await fileRes.json().catch(() => ({}));
      if (fileRes.ok) created.file_name = fileBody.file_name || attachFile.name;
    }
    setBusy(false);
    setDocuments((v) => [created, ...v]);
    setIssuingAuthority("");
    setSummary("");
    setDocumentNo("");
    setDocumentType("");
    setDueDate("");
    setAttachFile(null);
    setShowIntake(false);
  }

  async function viewFile(doc: Doc) {
    setError("");
    const res = await fetch(`/api/incoming-documents/${doc.id}/file`);
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(body.error || "Không mở được file.");
      return;
    }
    window.open(body.url, "_blank", "noopener,noreferrer");
  }

  function toggleDoc(id: string) {
    setOpenDocIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function exportExcel() {
    const cols = columns.filter((c) => c.exportValue);
    const data: XlsxCell[][] = [["STT", ...cols.map((c) => c.label)], ...filteredDocuments.map((d, i) => [i + 1, ...cols.map((c) => c.exportValue!(d))])];
    void downloadXlsx("cong-van-den", data, "Dữ liệu", true);
  }

  function toggleTaskPanel(docId: string) {
    setExpandedTaskDocId((current) => (current === docId ? null : docId));
    setTaskForm(emptyTaskForm);
    setTaskError("");
  }

  async function createTask(doc: Doc) {
    if (!taskForm.title.trim() || !(taskForm.leadDepartmentId || taskForm.leadUserId)) {
      setTaskError("Cần nhập nội dung công việc và chọn khoa/phòng chủ trì.");
      return;
    }
    setTaskBusy(true);
    setTaskError("");
    try {
      const res = await fetch(`/api/incoming-documents/${doc.id}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: taskForm.title.trim(),
          description: taskForm.description.trim() || null,
          lead_department_id: taskForm.leadDepartmentId || null,
          collaborating_department_ids: taskForm.collaboratorDepartmentIds,
          lead_user_id: taskForm.leadUserId || null,
          collaborating_user_ids: taskForm.collaboratorIds,
          due_date: taskForm.dueDate || null,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Không tạo được công việc.");
      setTasks((v) => [body.task as Task, ...v]);
      setTaskForm(emptyTaskForm);
    } catch (err) {
      setTaskError(err instanceof Error ? err.message : "Không tạo được công việc.");
    } finally {
      setTaskBusy(false);
    }
  }

  async function toggleTaskDone(task: Task) {
    setTaskError("");
    const res = await fetch(`/api/incoming-documents/${task.incoming_document_id}/tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completed_at: task.completed_at ? null : today() }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setTaskError(body.error || "Không cập nhật được.");
      return;
    }
    setTasks((v) => v.map((t) => (t.id === task.id ? (body.task as Task) : t)));
  }

  async function removeTask(task: Task) {
    if (!window.confirm("Xoá công việc này?")) return;
    setTaskError("");
    const res = await fetch(`/api/incoming-documents/${task.incoming_document_id}/tasks/${task.id}`, { method: "DELETE" });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setTaskError(body.error || "Không xoá được.");
      return;
    }
    setTasks((v) => v.filter((t) => t.id !== task.id));
  }

  function startEdit(doc: Doc) {
    setEditingId(doc.id);
    setEditDraft({
      summary: doc.summary || "",
      issuing_authority: doc.issuing_authority || "",
      document_no: doc.document_no || "",
      director_note: doc.director_note || "",
      department_id: doc.department_id || "",
      deployed_at: doc.deployed_at || "",
      due_date: doc.due_date || "",
      completed_at: doc.completed_at || "",
      completion_note: doc.completion_note || "",
      progress_feedback: doc.progress_feedback || "",
    });
  }

  async function saveEdit(doc: Doc) {
    setError("");
    const res = await fetch(`/api/incoming-documents/${doc.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editDraft),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(body.error || "Không cập nhật được.");
      return;
    }
    setDocuments((v) => v.map((d) => (d.id === doc.id ? { ...d, ...body.document } : d)));
    setEditingId(null);
  }

  async function removeDocument(doc: Doc) {
    if (!window.confirm(`Xoá công văn "${doc.summary}"? Không thể hoàn tác.`)) return;
    setError("");
    const res = await fetch(`/api/incoming-documents/${doc.id}`, { method: "DELETE" });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(body.error || "Không xoá được.");
      return;
    }
    setDocuments((v) => v.filter((d) => d.id !== doc.id));
  }

  return (
    <div className="incoming-doc-overview mobile-module-redesign">
      <div className="doc-overview-kpis" aria-label="Tổng quan công văn"><div><small>Tổng công văn</small><strong>{documents.length}</strong></div><div><small>Đang xử lý</small><strong>{activeCount}</strong></div><div><small>Quá hạn</small><strong>{overdueCount}</strong></div></div>
      {canManage ? (
        <section className="panel">
          <div className="panel-title">
            <div>
              <h2>Tiếp nhận công văn mới</h2>
            </div>
          </div>
          <button type="button" className="button secondary doc-intake-toggle" aria-expanded={showIntake} onClick={() => setShowIntake((v) => !v)}>{showIntake ? "Thu gọn biểu mẫu" : "+ Tiếp nhận công văn"}</button>
          <div className={showIntake ? "doc-form mobile-collapsible-form is-open" : "doc-form mobile-collapsible-form"}>
            <label className="doc-task-field">
              <span>Đính kèm file gốc (PDF/DOCX, không bắt buộc)</span>
              <input
                className="input"
                type="file"
                accept=".pdf,.docx"
                onChange={(e) => setAttachFile(e.target.files?.[0] || null)}
              />
            </label>
            <label className="doc-task-field">
              <span>Trích yếu nội dung</span>
              <input className="input" placeholder="Trích yếu nội dung..." value={summary} onChange={(e) => setSummary(e.target.value)} />
            </label>
            <div className="doc-form-row">
              <label className="doc-task-field">
                <span>Ngày đến</span>
                <VnDateInput className="input" value={receivedAt} onChange={(e) => setReceivedAt(e.target.value)} />
              </label>
              <label className="doc-task-field">
                <span>Cơ quan ban hành</span>
                <input className="input" placeholder="Cơ quan ban hành..." value={issuingAuthority} onChange={(e) => setIssuingAuthority(e.target.value)} />
              </label>
              <label className="doc-task-field">
                <span>Số văn bản (tùy chọn)</span>
                <input className="input" placeholder="Số văn bản (tùy chọn)" value={documentNo} onChange={(e) => setDocumentNo(e.target.value)} />
              </label>
              {/* Ô này trước đây không có nhãn như các ô cùng hàng và chữ gợi ý dài bị cắt
                  ("- Chọn loại công văn (tùy ch"): thêm nhãn cùng khuôn mẫu, gợi ý ngắn gọn. */}
              <label className="doc-task-field">
                <span>Loại công văn (tùy chọn)</span>
                <select className="input" value={documentType} onChange={(e) => setDocumentType(e.target.value)}>
                  <option value="">- Chọn loại -</option>
                  {INCOMING_DOCUMENT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
              <label className="doc-task-field">
                <span>Hạn xử lý (tùy chọn)</span>
                <VnDateInput className="input" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
              </label>
            </div>
            <IncomingDuplicateHint documentNo={documentNo} issuingAuthority={issuingAuthority} summary={summary} date={receivedAt} />
            <IncomingAssignmentHint issuingAuthority={issuingAuthority} receivedAt={receivedAt} departmentName={departmentName} onApplyDue={setDueDate} />
            {error ? <div className="alert error">{error}</div> : null}
            <button className="button primary" disabled={busy || !issuingAuthority.trim() || !summary.trim()} onClick={() => void submit()}>
              Tiếp nhận
            </button>
          </div>
        </section>
      ) : null}

      <section className="panel">
        <div className="panel-title">
          <h2>Danh sách công văn</h2>
        </div>
        {view === "tracking" ? (
          <div className="doc-view-tabs doc-status-tabs" role="group" aria-label="Lọc theo tình trạng xử lý">
            {([["all", `Tất cả (${documents.length})`], ["active", `Đang xử lý (${activeCount})`], ["done", `Đã xử lý xong (${completedCount})`]] as const).map(([key, label]) => (
              <button key={key} type="button" className={trackingStatus === key ? "active" : ""} aria-pressed={trackingStatus === key} onClick={() => setTrackingStatus(key)}>{label}</button>
            ))}
          </div>
        ) : null}
        <div className="doc-search-row">
          <input className="input doc-search" aria-label="Tìm công văn" placeholder="Tìm trích yếu, số văn bản, cơ quan..." value={query} onChange={(e) => setQuery(e.target.value)} />
          <div className="doc-export-bar">
            <button type="button" className="button secondary small" disabled={!filteredDocuments.length} onClick={exportExcel}>Xuất Excel</button>
          </div>
        </div>
        <div className="doc-list">
          {filteredDocuments.length ? <p className="result-count" role="status"><strong>{filteredDocuments.length.toLocaleString("vi-VN")}</strong> công văn</p> : null}
          {filteredDocuments.slice(0, listLimit).map((doc) => {
            const col = (key: string) => columns.find((c) => c.key === key)!;
            const detailOpen = openDocIds.has(doc.id) || editingId === doc.id || expandedTaskDocId === doc.id;
            const st = statusOf(doc, now);
            const docTasks = tasks.filter((t) => t.incoming_document_id === doc.id);
            return (
              <div className={`doc-item ${detailOpen ? "open" : ""}`} key={doc.id}>
                <div className="doc-item-head">
                  <div className="doc-item-main">
                    <div className="doc-item-title">{doc.summary}</div>
                    <div className="doc-item-meta">
                      <span className="chip">{formatDate(doc.received_at)}</span>
                      {doc.document_no ? <code className="code-pill">{doc.document_no}</code> : null}
                      <span className="chip">{doc.issuing_authority}</span>
                      {doc.document_type ? <span className="chip chip-type">{doc.document_type}</span> : null}
                      <span className={`status-badge ${st.tone}`}>{st.label}</span>
                      {doc.due_date ? <span className="chip">Hạn {formatDate(doc.due_date)}</span> : null}
                    </div>
                  </div>
                  <button type="button" className="doc-item-toggle" aria-expanded={detailOpen} onClick={() => toggleDoc(doc.id)}>
                    {detailOpen ? "Thu gọn" : "Chi tiết"} <span aria-hidden="true">{detailOpen ? "▴" : "▾"}</span>
                  </button>
                </div>
                {detailOpen ? (
                  <div className="doc-item-detail">
                    {suggestForDocument(doc.summary).length ? <div className="doc-item-suggest">{suggestForDocument(doc.summary).map((x) => <span className="chip" key={x.key}>💡 {x.label}</span>)}</div> : null}
                    {editingId === doc.id ? (
                      <div className="doc-item-edit-head">
                        <label className="doc-task-field">Trích yếu nội dung<input className="input" value={String(editDraft.summary ?? "")} onChange={(e) => setEditDraft((v) => ({ ...v, summary: e.target.value }))} /></label>
                        <label className="doc-task-field">Cơ quan ban hành<input className="input" value={String(editDraft.issuing_authority ?? "")} onChange={(e) => setEditDraft((v) => ({ ...v, issuing_authority: e.target.value }))} /></label>
                        <label className="doc-task-field">Số văn bản<input className="input" value={String(editDraft.document_no ?? "")} onChange={(e) => setEditDraft((v) => ({ ...v, document_no: e.target.value }))} /></label>
                      </div>
                    ) : null}
                    <div className="doc-item-fields">
                      {["note", "dept", "due", "file", "tasks", "actions"].filter((k) => columns.some((c) => c.key === k)).map((k) => (
                        <div className="doc-item-field" key={k}>
                          <span className="doc-item-label">{col(k).label}</span>
                          <div>{col(k).render(doc)}</div>
                        </div>
                      ))}
                    </div>
                    {expandedTaskDocId === doc.id ? (
                      <>
            <div className="doc-task-panel">
                          {taskError ? <div className="alert error">{taskError}</div> : null}
                          {docTasks.length ? (
                            <ul className="doc-task-list">
                              {docTasks.map((task) => (
                                <li key={task.id} className={task.completed_at ? "is-done" : ""}>
                                  <div>
                                    <strong>{task.title}</strong>
                                    <div className="subline">
                                      Chủ trì: {[task.lead_department_id ? departmentName(task.lead_department_id) : "", task.lead_user_id ? profileName(task.lead_user_id) : ""].filter(Boolean).join(" - ")}
                                      {task.collaborating_department_ids?.length || task.collaborating_user_ids.length ? ` · Phối hợp: ${[...(task.collaborating_department_ids ?? []).map(departmentName), ...task.collaborating_user_ids.map(profileName)].join(", ")}` : ""}
                                      {task.due_date ? ` · Hạn: ${formatDate(task.due_date)}` : ""}
                                    </div>
                                    {task.description ? <div className="subline">{task.description}</div> : null}
                                  </div>
                                  {canManage ? (
                                    <div className="doc-edit-actions">
                                      <button type="button" className="button secondary small" onClick={() => void toggleTaskDone(task)}>
                                        {task.completed_at ? "Mở lại" : "Hoàn thành"}
                                      </button>
                                      <button type="button" className="button tertiary small" onClick={() => void removeTask(task)}>Xoá</button>
                                    </div>
                                  ) : null}
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="subline">Công văn này chưa có công việc nào được giao.</p>
                          )}
                          {canManage ? (
                            <div className="doc-task-form">
                              <input className="input" placeholder="Nội dung công việc..." value={taskForm.title} onChange={(e) => setTaskForm((f) => ({ ...f, title: e.target.value }))} />
                              <label className="doc-task-field">
                                <span>Khoa/phòng chủ trì *</span>
                                <select className="input" value={taskForm.leadDepartmentId} onChange={(e) => setTaskForm((f) => ({ ...f, leadDepartmentId: e.target.value, collaboratorDepartmentIds: f.collaboratorDepartmentIds.filter((id) => id !== e.target.value) }))}>
                                  <option value="">- Chọn khoa/phòng -</option>
                                  {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                                </select>
                              </label>
                              <fieldset className="doc-task-field doc-task-depts">
                                <legend>Khoa/phòng phối hợp (không bắt buộc)</legend>
                                <div className="doc-task-dept-list">
                                  {departments.filter((d) => d.id !== taskForm.leadDepartmentId).map((d) => (
                                    <label key={d.id} className="inline-check">
                                      <input type="checkbox" checked={taskForm.collaboratorDepartmentIds.includes(d.id)} onChange={(e) => setTaskForm((f) => ({ ...f, collaboratorDepartmentIds: e.target.checked ? [...f.collaboratorDepartmentIds, d.id] : f.collaboratorDepartmentIds.filter((id) => id !== d.id) }))} />
                                      <span>{d.name}</span>
                                    </label>
                                  ))}
                                </div>
                              </fieldset>
                              <label className="doc-task-field">
                                <span>Người phụ trách cụ thể (không bắt buộc)</span>
                                <AssignmentTargetSelect
                                  options={assignmentOptions}
                                  value={taskForm.leadUserId ? assignmentTargetToken("USER", taskForm.leadUserId) : ""}
                                  onChange={(token) => { const t = parseAssignmentTargetToken(token); setTaskForm((f) => ({ ...f, leadUserId: t?.id || "" })); }}
                                  placeholder="Chọn người trong khoa/phòng..."
                                />
                              </label>
                              <VnDateInput className="input" title="Hạn hoàn thành" value={taskForm.dueDate} onChange={(e) => setTaskForm((f) => ({ ...f, dueDate: e.target.value }))} />
                              <textarea className="input" placeholder="Mô tả thêm (không bắt buộc)" value={taskForm.description} onChange={(e) => setTaskForm((f) => ({ ...f, description: e.target.value }))} />
                              <button type="button" className="button primary small" disabled={taskBusy || !taskForm.title.trim() || !(taskForm.leadDepartmentId || taskForm.leadUserId)} onClick={() => void createTask(doc)}>
                                {taskBusy ? "Đang giao..." : "Giao công việc"}
                              </button>
                            </div>
                          ) : null}
                        </div>
                      </>
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          })}
          {!filteredDocuments.length ? <div className="empty-state compact">Chưa có công văn nào.</div> : null}
          {filteredDocuments.length > listLimit ? (
            <div className="doc-more">
              <span className="muted">Hiển thị {listLimit}/{filteredDocuments.length} công văn</span>
              <button type="button" className="umc-toggle" onClick={() => setListLimit((n) => n + 30)}>Xem thêm</button>
            </div>
          ) : null}
        </div>
      </section>
      {/* Ô trong cột của DataTable (columns) nằm ngoài cây JSX của return nên CSS styled-jsx KHÔNG áp dụng cho chúng (CLAUDE.md, gotcha styled-jsx). */}
      <style>{`
        .incoming-doc-overview .doc-edit-actions{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
        .incoming-doc-overview .doc-file-icon{display:inline-flex;align-items:center;justify-content:center;border:0;background:transparent;padding:0;color:#b7c0c6}
        .incoming-doc-overview .doc-file-icon.has-file{color:var(--brand,#1D4ED8);cursor:pointer}
        .incoming-doc-overview .doc-export-bar{padding:0 4px;display:flex;align-items:center;justify-content:flex-end;gap:10px;margin:8px 0;font-size:13px}
        .incoming-doc-overview .doc-list{display:grid}
        .incoming-doc-overview .doc-list{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;padding:8px 0}
        .incoming-doc-overview .doc-item{min-width:0;border:1px solid #e3eaf3;border-radius:12px;background:#fff;padding:12px 14px;transition:background .15s,border-color .15s}
        .incoming-doc-overview .doc-item:hover{border-color:#c5d5ea}
        .incoming-doc-overview .doc-item.open{background:#f7faff;border-color:#bcd0ee;box-shadow:inset 3px 0 0 var(--brand,#1D4ED8)}
        .incoming-doc-overview .doc-item-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
        .incoming-doc-overview .doc-item-main{min-width:0;flex:1}
        .incoming-doc-overview .doc-item-title{font-size:14.5px;font-weight:600;line-height:1.4;color:#1e293b;overflow-wrap:anywhere}
        .incoming-doc-overview .doc-item-meta{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:7px}
        .incoming-doc-overview .doc-item-meta .chip{display:inline-flex;align-items:center;min-height:22px;padding:0 9px;border-radius:999px;background:#f1f5f9;color:#475569;font-size:12px;font-weight:500;line-height:1;white-space:nowrap}
        .incoming-doc-overview .doc-item-meta .code-pill{font-size:12px}
        .incoming-doc-overview .doc-item-meta .status-badge{min-height:22px;padding:0 9px;font-size:12px;font-weight:600;margin:0}
        .incoming-doc-overview .doc-item-meta .chip{font-weight:500}
        @media (max-width:480px){.incoming-doc-overview .doc-item-title{font-size:14px}.incoming-doc-overview .doc-item{padding:11px 12px}.incoming-doc-overview .doc-item-head{gap:8px}}
        .incoming-doc-overview .doc-item-toggle{flex:0 0 auto;display:inline-flex;align-items:center;gap:5px;min-height:28px;width:auto;padding:0 12px;border:1px solid #cfe0f7;border-radius:999px;background:#fff;color:var(--brand,#1D4ED8);font-weight:600;font-size:12px;cursor:pointer;white-space:nowrap}
        .incoming-doc-overview .doc-item-toggle:hover{background:var(--brand-soft,#e8f1fb)}
        .incoming-doc-overview .doc-item-detail{min-width:0;margin-top:12px;padding-top:12px;border-top:1px dashed #c9d6e8;display:grid;gap:12px}
        .incoming-doc-overview .doc-item-suggest{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}
        .incoming-doc-overview .doc-item-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px 20px}
        .incoming-doc-overview .doc-item-field{min-width:0;font-size:13.5px;line-height:1.45}
        .incoming-doc-overview .doc-item-label{display:block;font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#7b8aa0;margin-bottom:3px}
        .incoming-doc-overview .doc-more{display:flex;justify-content:center;align-items:center;gap:12px;padding:10px 0}
      `}</style>
      <style jsx>{`
        .incoming-doc-overview {
          display: grid;
          gap: 16px;
        }
        /* Báo cáo thực tế: "Xem lại dàn trang luôn" - table-layout mặc định
           (auto) chia đều chiều rộng cho cả 12 cột, khiến cột Trích yếu
           (nội dung dài) bị bóp hẹp, xuống dòng 6-7 lần, hàng cao bất
           thường. Lần sửa đầu đặt min-width:1500px cho cả bảng - QUÁ RỘNG:
           báo cáo tiếp theo "Xem giao diện phải kéo qua lại" cho thấy bảng
           giờ rộng hơn cả khung nhìn thông thường (~1920px), lúc nào cũng
           phải cuộn ngang mới xem hết, kể cả màn hình rộng. Bỏ hẳn min-
           width cho <table> - chỉ còn min-width riêng cho cột Trích yếu
           (thứ 4 sau khi có cột STT, ở mức vừa đủ giảm số dòng xuống, không đòi hỏi quá nhiều
           bề rộng) để bảng vẫn vừa trong width:100% của .table-wrap ở màn
           hình thường, .table-wrap vẫn có overflow-x:auto làm lưới an toàn
           cho màn hẹp hơn (không phải lúc nào cũng cuộn như trước).
        */
        .doc-form {
          display: grid;
          gap: 8px;
          padding: 0 12px 12px;
        }
        .doc-form-row {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
          gap: 8px;
        }
        .doc-edit-actions {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
          align-items: center;
        }
        /* Báo cáo thực tế: "Đính kèm chỉ cần hiện icon - có tệp thì hiện
           nổi xanh, ko có thì chìm thôi, thu gọn cột" - trước đây mỗi dòng
           hiện cả emoji 📎 lẫn tên file đầy đủ, chiếm nhiều chỗ ngang và
           không tô màu được (emoji có màu cố định, CSS color không áp
           dụng). Chuyển sang Icon component (SVG, currentColor) để tô
           đúng xanh brand khi có file / xám mờ khi không có; tên file vẫn
           xem được qua title (tooltip hover) + aria-label (đọc màn hình).
        */
        .doc-file-icon {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border: 0;
          background: transparent;
          padding: 0;
          color: #b7c0c6;
        }
        .doc-file-icon.has-file {
          color: var(--brand, #1D4ED8);
          cursor: pointer;
        }
        .doc-task-panel-cell {
          background: #f8fafb;
          padding: 0 !important;
        }
        .doc-task-panel {
          display: grid;
          gap: 12px;
          padding: 14px;
          min-width:0;
        }
        .doc-task-list {
          display: grid;
          gap: 8px;
          list-style: none;
          margin: 0;
          padding: 0;
          min-width:0;
        }
        .doc-task-list > li {
          min-width:0;
        }
        .doc-task-list li {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
          align-items: flex-start;
          padding: 9px 10px;
          border: 1px solid var(--line, #e5eaf2);
          border-radius: 10px;
          background: #fff;
        }
        .doc-task-list li.is-done {
          opacity: 0.6;
        }
        .doc-task-form {
          display: grid;
          gap: 8px;
        }
        .doc-task-field {
          display: grid;
          gap: 4px;
          font-size: 11px;
          font-weight: 700;
          color: #46545a;
        }
        @media (max-width: 900px) {
          .doc-form-row {
            grid-template-columns: 1fr 1fr;
          }
        }
      `}</style>
    </div>
  );
}
