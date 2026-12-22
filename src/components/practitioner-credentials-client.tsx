"use client";

import Link from "next/link";
import { FormEvent, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DataTable, type DataTableColumn } from "@/components/data-table";
import { Icon } from "@/components/icon";
import { buildAssignmentDecisionDraft } from "@/lib/practitioner-credentials";

import { PracticeKpis, PracticeListToolbar, PracticeManagementStyles } from "@/components/practice-management-ui";
import { PhysicianLicenseClient, type Registration } from "@/components/physician-license-client";
import { PracticeImportPanel } from "@/components/practice-import-panel";
import { VnDateInput } from "@/components/vn-date-input";
type Department = { id: string; name: string };
type DocumentType = "DEGREE" | "SPECIALIST_DEGREE" | "CERTIFICATE" | "SCOPE_ADJUSTMENT";
type LicenseType = "GPHN" | "CCHN" | "CCHN_DUOC";
type DecisionStatus = "CHUA_SOAN" | "DA_SOAN" | "DA_KY" | "LUU_HO_SO";

type CredentialDocument = {
  id: string;
  document_type: DocumentType;
  title: string;
  specialization: string | null;
  document_no: string | null;
  issued_at: string | null;
  issued_by: string | null;
  note: string | null;
};

type Credential = {
  id: string;
  department_id: string | null;
  full_name: string;
  date_of_birth: string | null;
  gender: string | null;
  national_id: string | null;
  phone: string | null;
  email: string | null;
  license_type: LicenseType | null;
  license_number: string | null;
  license_issued_at: string | null;
  license_issued_by: string | null;
  professional_title: string | null;
  display_title: string | null;
  scope_of_practice: string | null;
  proposed_technique: string | null;
  registration_date: string | null;
  decision_no: string | null;
  decision_signed_at: string | null;
  decision_signed_by: string | null;
  decision_status: DecisionStatus;
  decision_file_path: string | null;
  decision_file_name: string | null;
  decision_verified_at: string | null;
  decision_verified_by: string | null;
  practice_status_note: string | null;
  license_expiry_date: string | null;
  notes: string | null;
  practitioner_credential_documents: CredentialDocument[];
};

type Form = {
  id?: string;
  department_id: string;
  full_name: string;
  date_of_birth: string;
  gender: string;
  national_id: string;
  phone: string;
  email: string;
  license_type: "" | LicenseType;
  license_number: string;
  license_issued_at: string;
  license_issued_by: string;
  professional_title: string;
  display_title: string;
  scope_of_practice: string;
  proposed_technique: string;
  registration_date: string;
  decision_no: string;
  decision_signed_at: string;
  decision_signed_by: string;
  decision_status: DecisionStatus;
  practice_status_note: string;
  license_expiry_date: string;
  notes: string;
};

const LICENSE_TYPE_LABEL: Record<LicenseType, string> = {
  GPHN: "Giấy phép hành nghề (GPHN)",
  CCHN: "Chứng chỉ hành nghề (CCHN)",
  CCHN_DUOC: "Chứng chỉ hành nghề Dược",
};
const DECISION_STATUS_LABEL: Record<DecisionStatus, string> = {
  CHUA_SOAN: "Chưa soạn",
  DA_SOAN: "Đã soạn",
  DA_KY: "Đã ký",
  LUU_HO_SO: "Lưu hồ sơ",
};
const DECISION_STATUS_TONE: Record<DecisionStatus, string> = {
  CHUA_SOAN: "muted",
  DA_SOAN: "warning",
  DA_KY: "success",
  LUU_HO_SO: "muted",
};
// "Đã ký" không chọn tay được trong dropdown - chỉ đạt qua nút "Xác minh đã
// ký" (cần file đính kèm thật + người xác minh khác người vừa sửa), đúng
// nguyên tắc go-live gate đã áp dụng cho emr_rollout_items.
const SELECTABLE_DECISION_STATUSES: DecisionStatus[] = ["CHUA_SOAN", "DA_SOAN", "LUU_HO_SO"];
const DOCUMENT_TYPE_LABEL: Record<DocumentType, string> = {
  DEGREE: "Văn bằng chuyên môn",
  SPECIALIST_DEGREE: "Văn bằng chuyên khoa",
  CERTIFICATE: "Chứng chỉ",
  SCOPE_ADJUSTMENT: "QĐ bổ sung/điều chỉnh phạm vi",
};

const EMPTY: Form = {
  department_id: "", full_name: "", date_of_birth: "", gender: "", national_id: "", phone: "", email: "",
  license_type: "", license_number: "", license_issued_at: "", license_issued_by: "",
  professional_title: "", display_title: "", scope_of_practice: "",
  proposed_technique: "", registration_date: "",
  decision_no: "", decision_signed_at: "", decision_signed_by: "", decision_status: "CHUA_SOAN",
  practice_status_note: "", license_expiry_date: "", notes: "",
};

function toForm(c: Credential): Form {
  return {
    id: c.id, department_id: c.department_id || "", full_name: c.full_name,
    date_of_birth: c.date_of_birth || "", gender: c.gender || "", national_id: c.national_id || "", phone: c.phone || "", email: c.email || "",
    license_type: c.license_type || "", license_number: c.license_number || "", license_issued_at: c.license_issued_at || "", license_issued_by: c.license_issued_by || "",
    professional_title: c.professional_title || "", display_title: c.display_title || "", scope_of_practice: c.scope_of_practice || "",
    proposed_technique: c.proposed_technique || "", registration_date: c.registration_date || "",
    decision_no: c.decision_no || "", decision_signed_at: c.decision_signed_at || "", decision_signed_by: c.decision_signed_by || "",
    decision_status: c.decision_status,
    practice_status_note: c.practice_status_note || "", license_expiry_date: c.license_expiry_date || "", notes: c.notes || "",
  };
}

function expiryTone(dateStr: string | null): "muted" | "warning" | "danger" | "success" {
  if (!dateStr) return "muted";
  const diffDays = (new Date(`${dateStr}T00:00:00`).getTime() - Date.now()) / 86400000;
  if (diffDays < 0) return "danger";
  if (diffDays <= 60) return "warning";
  return "success";
}

const DOC_DRAFT_EMPTY = { document_type: "CERTIFICATE" as DocumentType, title: "", specialization: "", document_no: "", issued_at: "", issued_by: "", note: "" };

export function PractitionerCredentialsClient({ departments, initialCredentials, canManage, expiringWithinDays, initialSearch = "", canViewTechniques = false, registrationAccess }: { departments: Department[]; initialCredentials: Credential[]; canManage: boolean; expiringWithinDays?: number; initialSearch?: string; canViewTechniques?: boolean; registrationAccess?: { entries: Registration[]; canManage: boolean; attention?: "overdue" | "soon"; openAll?: boolean } }) {
  const router = useRouter();
  const [registrationPanel, setRegistrationPanel] = useState<string | null>(registrationAccess?.openAll ? "all" : null);
  const registrationRef = useRef<HTMLDivElement>(null);
  const registrationEntries = registrationAccess?.entries ?? [];
  const registrationToday = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
  const registrationByCredential = useMemo(() => {
    const map = new Map<string, Registration[]>();
    for (const r of registrationAccess?.entries ?? []) {
      if (r.credential_id) map.set(r.credential_id, [...(map.get(r.credential_id) ?? []), r]);
    }
    return map;
  }, [registrationAccess?.entries]);
  function openRegistration(id: string) {
    setRegistrationPanel(id);
    requestAnimationFrame(() => registrationRef.current?.scrollIntoView({ block: "start", behavior: "smooth" }));
  }
  function registrationSummary(id: string) {
    const linked = registrationByCredential.get(id) ?? [];
    const pending = linked.filter(r => r.status === "PENDING");
    if (pending.some(r => r.deadline < registrationToday)) return { label: "Quá hạn", tone: "danger" };
    if (pending.length) return { label: "Chờ đăng ký", tone: "warning" };
    if (linked.some(r => r.status === "REGISTERED")) return { label: "Đã ghi nhận đăng ký", tone: "success" };
    return { label: "Chưa thấy khai báo", tone: "muted" };
  }
  const selectedCredential = initialCredentials.find(c => c.id === registrationPanel);

  const [search, setSearch] = useState(initialSearch);
  const [form, setForm] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [docDraft, setDocDraft] = useState(DOC_DRAFT_EMPTY);
  const [docBusy, setDocBusy] = useState(false);
  const [fileBusy, setFileBusy] = useState(false);
  const [decisionFor, setDecisionFor] = useState<Credential | null>(null);
  const [copied, setCopied] = useState(false);

  const departmentName = (id: string | null) => (id ? departments.find((d) => d.id === id)?.name : null) || "-";

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const limit = expiringWithinDays ? new Date(Date.now() + expiringWithinDays * 86400000).toISOString().slice(0, 10) : null;
    const base = limit ? initialCredentials.filter((c) => !!c.license_expiry_date && c.license_expiry_date.slice(0, 10) <= limit) : initialCredentials;
    if (!q) return base;
    return base.filter((c) =>
      [c.full_name, c.professional_title, c.license_number, c.national_id, departments.find((d) => d.id === c.department_id)?.name].some((v) => (v || "").toLowerCase().includes(q))
    );
  }, [initialCredentials, search, departments, expiringWithinDays]);

  const editingCredential = useMemo(() => initialCredentials.find((c) => c.id === form?.id) ?? null, [form?.id, initialCredentials]);
  const editingDocs = editingCredential?.practitioner_credential_documents ?? [];

  const draftText = useMemo(() => {
    if (!decisionFor) return "";
    return buildAssignmentDecisionDraft(decisionFor, decisionFor.practitioner_credential_documents);
  }, [decisionFor]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    if (!form.full_name.trim()) return setMessage({ tone: "error", text: "Vui lòng nhập họ và tên." });
    setBusy(true);
    setMessage(null);
    try {
      const payload: Record<string, unknown> = {
        department_id: form.department_id || null, full_name: form.full_name.trim(),
        date_of_birth: form.date_of_birth || null, gender: form.gender.trim() || null, national_id: form.national_id.trim() || null,
        phone: form.phone.trim() || null, email: form.email.trim() || null,
        license_type: form.license_type || null, license_number: form.license_number.trim() || null,
        license_issued_at: form.license_issued_at || null, license_issued_by: form.license_issued_by.trim() || null,
        professional_title: form.professional_title.trim() || null, display_title: form.display_title.trim() || null,
        scope_of_practice: form.scope_of_practice.trim() || null,
        proposed_technique: form.proposed_technique.trim() || null, registration_date: form.registration_date || null,
        decision_no: form.decision_no.trim() || null, decision_signed_at: form.decision_signed_at || null,
        decision_signed_by: form.decision_signed_by.trim() || null, decision_status: form.decision_status,
        practice_status_note: form.practice_status_note.trim() || null,
        license_expiry_date: form.license_expiry_date || null, notes: form.notes.trim() || null,
      };
      const res = await fetch(form.id ? `/api/practitioner-credentials/${form.id}` : "/api/practitioner-credentials", {
        method: form.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Không thể lưu hồ sơ.");
      setMessage({ tone: "success", text: form.id ? "Đã cập nhật hồ sơ." : "Đã thêm hồ sơ. Mở lại Sửa để bổ sung văn bằng/chứng chỉ và file quyết định." });
      if (!form.id) setForm(null);
      else setTimeout(() => setMessage(null), 2000);
      router.refresh();
    } catch (err) {
      setMessage({ tone: "error", text: err instanceof Error ? err.message : "Có lỗi xảy ra." });
    } finally {
      setBusy(false);
    }
  }

  async function addDocument() {
    if (!form?.id) return;
    if (!docDraft.title.trim()) return setMessage({ tone: "error", text: "Tên văn bằng/chứng chỉ/quyết định là bắt buộc." });
    setDocBusy(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/practitioner-credentials/${form.id}/documents`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...docDraft, title: docDraft.title.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Không thể thêm văn bằng/chứng chỉ.");
      setDocDraft(DOC_DRAFT_EMPTY);
      router.refresh();
    } catch (err) {
      setMessage({ tone: "error", text: err instanceof Error ? err.message : "Có lỗi xảy ra." });
    } finally {
      setDocBusy(false);
    }
  }

  async function removeDocument(docId: string) {
    if (!form?.id) return;
    setDocBusy(true);
    try {
      const res = await fetch(`/api/practitioner-credentials/${form.id}/documents/${docId}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Không thể xoá.");
      router.refresh();
    } catch (err) {
      setMessage({ tone: "error", text: err instanceof Error ? err.message : "Có lỗi xảy ra." });
    } finally {
      setDocBusy(false);
    }
  }

  async function uploadDecisionFile(credentialId: string, file: File) {
    setFileBusy(true);
    setMessage(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch(`/api/practitioner-credentials/${credentialId}/file`, { method: "POST", body });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Không tải lên được.");
      router.refresh();
    } catch (err) {
      setMessage({ tone: "error", text: err instanceof Error ? err.message : "Có lỗi xảy ra." });
    } finally {
      setFileBusy(false);
    }
  }

  async function viewDecisionFile(credentialId: string) {
    try {
      const res = await fetch(`/api/practitioner-credentials/${credentialId}/file`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Không mở được file.");
      window.open(json.url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setMessage({ tone: "error", text: err instanceof Error ? err.message : "Có lỗi xảy ra." });
    }
  }

  async function removeDecisionFile(credentialId: string) {
    setFileBusy(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/practitioner-credentials/${credentialId}/file`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Không xoá được file.");
      router.refresh();
    } catch (err) {
      setMessage({ tone: "error", text: err instanceof Error ? err.message : "Có lỗi xảy ra." });
    } finally {
      setFileBusy(false);
    }
  }

  async function verifySigned(credentialId: string) {
    setFileBusy(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/practitioner-credentials/${credentialId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ verify_completed: true }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Không xác minh được.");
      setMessage({ tone: "success", text: "Đã xác minh quyết định đã ký." });
      router.refresh();
    } catch (err) {
      setMessage({ tone: "error", text: err instanceof Error ? err.message : "Có lỗi xảy ra." });
    } finally {
      setFileBusy(false);
    }
  }

  async function copyDraft() {
    try {
      await navigator.clipboard.writeText(draftText);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const dmy = (v: string | null | undefined) => (v ? v.split("-").reverse().join("/") : "");
  const docsOf = (c: Credential, t: DocumentType) => c.practitioner_credential_documents.filter((d) => d.document_type === t);
  const latestScope = (c: Credential) => { const a = docsOf(c, "SCOPE_ADJUSTMENT"); return a[a.length - 1]; };
  const [openId, setOpenId] = useState("");
  const columns: DataTableColumn<Credential>[] = [
    { key: "name", label: "Họ và tên", kind: "title", sortValue: (c) => c.full_name, exportValue: (c) => c.full_name, render: (c) => <div className="tc-name-row"><div><strong>{c.full_name}</strong>{c.date_of_birth ? <span className="subline">{dmy(c.date_of_birth)}</span> : null}</div><button type="button" className="tc-expand" aria-expanded={openId === c.id} onClick={() => setOpenId(openId === c.id ? "" : c.id)}>{openId === c.id ? "Thu gọn ▴" : "Chi tiết ▾"}</button></div> },
    { key: "gender", detail: true, label: "Giới tính", exportValue: (c) => c.gender || "", render: (c) => c.gender || "-" },
    { key: "nid", detail: true, label: "CCCD", exportValue: (c) => c.national_id || "", render: (c) => c.national_id || "-" },
    { key: "contact", detail: true, label: "SĐT / Email", exportValue: (c) => [c.phone, c.email].filter(Boolean).join(" / "), render: (c) => <>{c.phone || "-"}{c.email ? <span className="subline">{c.email}</span> : null}</> },
    { key: "dept", label: "Khoa", sortValue: (c) => departmentName(c.department_id), exportValue: (c) => departmentName(c.department_id), render: (c) => departmentName(c.department_id) },
    { key: "license", label: "Loại hồ sơ / Số", exportValue: (c) => [c.license_type ? LICENSE_TYPE_LABEL[c.license_type] : "", c.license_number].filter(Boolean).join(" "), render: (c) => (c.license_number ? <>{c.license_type ? LICENSE_TYPE_LABEL[c.license_type] : ""}<span className="subline">{c.license_number}</span></> : "-") },
    { key: "issued", detail: true, label: "Ngày cấp / Nơi cấp", exportValue: (c) => [dmy(c.license_issued_at), c.license_issued_by].filter(Boolean).join(" / "), render: (c) => <>{c.license_issued_at ? dmy(c.license_issued_at) : "-"}{c.license_issued_by ? <span className="subline">{c.license_issued_by}</span> : null}</> },
    { key: "title", label: "Chức danh", exportValue: (c) => c.display_title || c.professional_title || "", render: (c) => c.display_title || c.professional_title || "-" },
    { key: "scope", detail: true, label: "Phạm vi hành nghề", exportValue: (c) => c.scope_of_practice || "", render: (c) => c.scope_of_practice || "-" },
    { key: "scopeAdj", detail: true, label: "Phạm vi bổ sung/điều chỉnh", exportValue: (c) => latestScope(c)?.title || "", render: (c) => { const l = latestScope(c); return l ? <>{l.title}{l.document_no ? <span className="subline">{l.document_no}{l.issued_at ? ` · ${dmy(l.issued_at)}` : ""}</span> : null}</> : "-"; } },
    { key: "degree", detail: true, label: "Văn bằng chuyên môn", exportValue: (c) => docsOf(c, "DEGREE")[0]?.title || "", render: (c) => { const d = docsOf(c, "DEGREE")[0]; return d ? <>{d.title}{d.issued_by ? <span className="subline">{d.issued_by}</span> : null}</> : "-"; } },
    { key: "spec", detail: true, label: "Văn bằng chuyên khoa", exportValue: (c) => docsOf(c, "SPECIALIST_DEGREE")[0]?.title || "", render: (c) => { const d = docsOf(c, "SPECIALIST_DEGREE")[0]; return d ? <>{d.title}{d.specialization ? <span className="subline">{d.specialization}</span> : null}</> : "-"; } },
    { key: "certs", detail: true, label: "Chứng chỉ", exportValue: (c) => docsOf(c, "CERTIFICATE").map((x) => x.title).join("; "), render: (c) => { const l = docsOf(c, "CERTIFICATE"); return l.length ? <>{l.map((cert) => <div key={cert.id}>{cert.title}{cert.document_no ? <span className="subline">{cert.document_no}</span> : null}</div>)}</> : "-"; } },
    { key: "technique", detail: true, label: "Kỹ thuật đề xuất", exportValue: (c) => c.proposed_technique || "", render: (c) => c.proposed_technique || "-" },
    { key: "reg", detail: true, label: "Ngày ĐK HN", kind: "code", sortValue: (c) => c.registration_date, exportValue: (c) => dmy(c.registration_date), render: (c) => (c.registration_date ? dmy(c.registration_date) : "-") },
    {
      key: "decision", label: "Quyết định phân công", exportValue: (c) => `${DECISION_STATUS_LABEL[c.decision_status]}${c.decision_no ? ` ${c.decision_no}` : ""}`,
      render: (c) => (
        <>
          <span className={`status-badge ${DECISION_STATUS_TONE[c.decision_status]}`}>{DECISION_STATUS_LABEL[c.decision_status]}</span>
          {c.decision_no ? <span className="subline">{c.decision_no}{c.decision_signed_at ? ` · ${dmy(c.decision_signed_at)}` : ""}</span> : null}
          {c.decision_signed_by ? <span className="subline">{c.decision_signed_by}</span> : null}
          {c.decision_status === "DA_KY" && c.decision_verified_at ? <span className="subline">✓ Đã xác minh {dmy(c.decision_verified_at.slice(0, 10))}</span> : null}
        </>
      ),
    },
    { key: "practice", detail: true, label: "Tình trạng hành nghề", exportValue: (c) => c.practice_status_note || "", render: (c) => c.practice_status_note || "-" },
    { key: "expiry", label: "Hạn GPHN/CME", kind: "code", sortValue: (c) => c.license_expiry_date, exportValue: (c) => dmy(c.license_expiry_date), render: (c) => (c.license_expiry_date ? <span className={`status-badge ${expiryTone(c.license_expiry_date)}`}>{dmy(c.license_expiry_date)}</span> : "-") },
    { key: "notes", detail: true, label: "Ghi chú", exportValue: (c) => c.notes || "", render: (c) => c.notes || "-" },
    ...(registrationAccess ? [{
      key: "registration", label: "Đăng ký hành nghề", exportValue: (c: Credential) => registrationSummary(c.id).label,
      render: (c: Credential) => <button type="button" className="button tertiary small" onClick={() => openRegistration(c.id)}><span className={`status-badge ${registrationSummary(c.id).tone}`}>{registrationSummary(c.id).label}</span></button>,
    }] : []),
    { key: "actions", label: "Thao tác", render: (c) => <div className="practice-row-actions">
      <button className="button tertiary small" onClick={() => { setDecisionFor(c); setCopied(false); }}><Icon name="file-text" size={15} /> Soạn QĐ</button>
      {canViewTechniques && <Link className="button tertiary small" href={`/technique-catalog/phan-quyen?credential=${c.id}`}><Icon name="list-checks" size={15} /> Kỹ thuật được cấp</Link>}
      {canManage && <button className="button tertiary small" onClick={() => { setForm(toForm(c)); setDocDraft(DOC_DRAFT_EMPTY); setMessage(null); }}><Icon name="pencil" size={15} /> Sửa</button>}
    </div> },

  ];

  return (
    <div className="practice-management-body">
      <PracticeManagementStyles />
      <PracticeKpis items={[
        {label:"Tổng hồ sơ",value:initialCredentials.length,tone:"blue"},
        {label:"Sắp hết hạn (60 ngày)",value:initialCredentials.filter(c=>expiryTone(c.license_expiry_date)==="warning").length,tone:"amber"},
        {label:"Đã hết hạn",value:initialCredentials.filter(c=>expiryTone(c.license_expiry_date)==="danger").length,tone:"red"},
        ...(registrationAccess ? [
          {label:"Chờ đăng ký",value:registrationEntries.filter(r=>r.status==="PENDING").length,tone:"amber" as const},
          {label:"Quá hạn đăng ký",value:registrationEntries.filter(r=>r.status==="PENDING"&&r.deadline<registrationToday).length,tone:"red" as const},
        ] : []),
      ]}/>
      {(canManage || registrationAccess?.canManage) && <PracticeImportPanel kind={canManage?"credentials":"registrations"} allowBoth={canManage && !!registrationAccess?.canManage} departments={departments} onImported={()=>router.refresh()} />}
      {registrationAccess && <section className="panel" style={{padding:12}}>
        <div className="practice-row-actions">
          <button type="button" className="button secondary" onClick={()=>openRegistration("all")}>Theo dõi đăng ký ({registrationEntries.length})</button>
          <button type="button" className="button secondary" onClick={()=>openRegistration("unlinked")}>Chưa liên kết hồ sơ ({registrationEntries.filter(r=>!r.credential_id).length})</button>
        </div>
      </section>}
      {registrationAccess && registrationPanel && <div ref={registrationRef} style={{scrollMarginTop:100,minWidth:0}}>
        <section className="panel" style={{padding:12,marginBottom:8}}>
          <div className="practice-row-actions">
            <strong>{selectedCredential ? `Đăng ký: ${selectedCredential.full_name}` : registrationPanel === "unlinked" ? "Đăng ký chưa liên kết hồ sơ" : "Theo dõi đăng ký hành nghề"}</strong>
            <button type="button" className="button tertiary" onClick={()=>setRegistrationPanel(null)}>Đóng</button>
          </div>
        </section>
        <PhysicianLicenseClient
          key={`${registrationPanel}:${registrationEntries.map(r=>[r.id,r.credential_id,r.status,r.deadline,r.department_id].join(":")).join("|")}`}
          embedded
          departments={departments}
          initialRegistrations={registrationEntries}
          credentials={initialCredentials.map(c=>({id:c.id,full_name:c.full_name}))}
          canManage={registrationAccess.canManage}
          attention={registrationPanel==="all"?registrationAccess.attention:undefined}
          scope={registrationPanel==="all"?undefined:registrationPanel==="unlinked"?null:registrationPanel}
          selectedCredential={selectedCredential}
          onChanged={()=>router.refresh()}
        />
      </div>}

      <section className="panel practitioner-credentials-panel practice-list">
        <PracticeListToolbar title="Danh sách nhân sự hành nghề" search={search} onSearch={setSearch} placeholder="Tìm tên, khoa/phòng, chức danh, GPHN/CCHN..." onCreate={canManage?()=>{setForm({...EMPTY});setMessage(null)}:undefined}/>
        {/* Bảng chỉ giữ cột chính; các cột còn lại hiện ở dòng Chi tiết (bấm dưới tên) và vẫn có đủ trong file Excel xuất ra. */}
        <DataTable<Credential>
          columns={columns}
          rows={rows}
          rowKey={(c) => c.id}
          pageSize={50}
          exportName="danh-sach-nhan-su-hanh-nghe"
          expandedRow={(c) => openId === c.id ? <dl className="pc-detail">{columns.filter((x) => x.detail).map((x) => <div key={x.key}><dt>{x.label}</dt><dd>{x.render(c)}</dd></div>)}</dl> : null}
          emptyText="Chưa có hồ sơ năng lực hành nghề nào phù hợp."
        />
      </section>


      {form ? (
        <div className="modal-backdrop">
          <form className="modal-card xl" onSubmit={submit}>
            <div className="modal-head">
              <div>
                <div className="eyebrow">{form.id ? "CẬP NHẬT" : "THÊM MỚI"}</div>
                <h2>{form.id ? form.full_name : "Hồ sơ năng lực hành nghề"}</h2>
              </div>
              <button type="button" className="icon-button" onClick={() => !busy && setForm(null)}><Icon name="x" /></button>
            </div>
            <div className="modal-body">
              {message ? <div className={`alert ${message.tone}`}>{message.text}</div> : null}
              <div className="form-stack">
                <div className="form-grid two">
                  <label className="span-2">Họ và tên *<input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></label>
                  <label>Ngày sinh<VnDateInput value={form.date_of_birth} onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })} /></label>
                  <label>Giới tính<input value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} /></label>
                  <label>CCCD<input value={form.national_id} onChange={(e) => setForm({ ...form, national_id: e.target.value })} /></label>
                  <label>SĐT<input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
                  <label>Email<input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
                  <label>
                    Khoa/Bộ phận
                    <select value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })}>
                      <option value="">- Chưa chọn -</option>
                      {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  </label>
                  <label>Chức danh chuyên môn<input value={form.professional_title} onChange={(e) => setForm({ ...form, professional_title: e.target.value })} placeholder="Bác sĩ, Bác sĩ CKI, Dược sĩ ĐH..." /></label>
                  <label>Chức danh hiển thị<input value={form.display_title} onChange={(e) => setForm({ ...form, display_title: e.target.value })} placeholder="Để trống sẽ dùng chức danh chuyên môn" /></label>

                  <label>
                    Loại hồ sơ
                    <select value={form.license_type} onChange={(e) => setForm({ ...form, license_type: e.target.value as Form["license_type"] })}>
                      <option value="">- Chưa chọn -</option>
                      {(Object.keys(LICENSE_TYPE_LABEL) as LicenseType[]).map((k) => <option key={k} value={k}>{LICENSE_TYPE_LABEL[k]}</option>)}
                    </select>
                  </label>
                  <label>Số GPHN/CCHN<input value={form.license_number} onChange={(e) => setForm({ ...form, license_number: e.target.value })} /></label>
                  <label>Ngày cấp GPHN/CCHN<VnDateInput value={form.license_issued_at} onChange={(e) => setForm({ ...form, license_issued_at: e.target.value })} /></label>
                  <label>Nơi cấp GPHN/CCHN<input value={form.license_issued_by} onChange={(e) => setForm({ ...form, license_issued_by: e.target.value })} /></label>
                  <label>Ngày hết hạn GPHN/CME<VnDateInput value={form.license_expiry_date} onChange={(e) => setForm({ ...form, license_expiry_date: e.target.value })} /></label>

                  <label className="span-2">Phạm vi hành nghề / HĐCM<textarea rows={2} value={form.scope_of_practice} onChange={(e) => setForm({ ...form, scope_of_practice: e.target.value })} /></label>
                  <label className="span-2">Kỹ thuật chuyên môn đề xuất<textarea rows={2} value={form.proposed_technique} onChange={(e) => setForm({ ...form, proposed_technique: e.target.value })} /></label>
                  <label className="span-2">Tình trạng hành nghề<input value={form.practice_status_note} onChange={(e) => setForm({ ...form, practice_status_note: e.target.value })} placeholder="Vd: Đã ngưng, Cập nhật CCHN..." /></label>
                  <label className="span-2">Ghi chú<textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></label>
                </div>

                <fieldset>
                  <legend>Quyết định phân công</legend>
                  <div className="form-grid two">
                    <label>Ngày đăng ký hành nghề<VnDateInput value={form.registration_date} onChange={(e) => setForm({ ...form, registration_date: e.target.value })} /></label>
                    <label>Số quyết định phân công<input value={form.decision_no} onChange={(e) => setForm({ ...form, decision_no: e.target.value })} /></label>
                    <label>Ngày ký quyết định<VnDateInput value={form.decision_signed_at} onChange={(e) => setForm({ ...form, decision_signed_at: e.target.value })} /></label>
                    <label>Người ký<input value={form.decision_signed_by} onChange={(e) => setForm({ ...form, decision_signed_by: e.target.value })} /></label>
                    <label>
                      Trạng thái quyết định
                      <select value={form.decision_status} onChange={(e) => setForm({ ...form, decision_status: e.target.value as DecisionStatus })} disabled={form.decision_status === "DA_KY"}>
                        {form.decision_status === "DA_KY" ? <option value="DA_KY">{DECISION_STATUS_LABEL.DA_KY} (qua xác minh)</option> : null}
                        {SELECTABLE_DECISION_STATUSES.map((k) => <option key={k} value={k}>{DECISION_STATUS_LABEL[k]}</option>)}
                      </select>
                      <small>&quot;Đã ký&quot; chỉ đạt được qua nút Xác minh bên dưới (cần đính kèm file quyết định thật), không chọn tay được.</small>
                    </label>
                  </div>
                  {form.id ? (
                    <div className="scope-note" style={{ marginTop: 10, display: "grid", gap: 8 }}>
                      <div>
                        <strong>File quyết định: </strong>
                        {editingCredential?.decision_file_name ? (
                          <>
                            <button type="button" className="button tertiary small" onClick={() => viewDecisionFile(form.id!)}>
                              <Icon name="file-text" size={14} /> {editingCredential.decision_file_name}
                            </button>{" "}
                            <button type="button" className="button tertiary small" disabled={fileBusy} onClick={() => removeDecisionFile(form.id!)}>
                              <Icon name="x" size={14} /> Xoá file
                            </button>
                          </>
                        ) : (
                          "Chưa đính kèm"
                        )}
                      </div>
                      <input type="file" disabled={fileBusy} onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadDecisionFile(form.id!, f); }} />
                      {editingCredential?.decision_status === "DA_KY" && editingCredential?.decision_verified_at ? (
                        <div className="status-badge success">✓ Đã xác minh đã ký lúc {editingCredential.decision_verified_at.slice(0, 10).split("-").reverse().join("/")}</div>
                      ) : (
                        <button type="button" className="button secondary" disabled={fileBusy || !editingCredential?.decision_file_path} onClick={() => verifySigned(form.id!)}>
                          <Icon name="shield-check" size={16} /> Xác minh đã ký
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="scope-note" style={{ marginTop: 10 }}>Lưu hồ sơ trước, sau đó mở lại Sửa để đính kèm file quyết định và xác minh.</div>
                  )}
                </fieldset>

                {form.id ? (
                  <fieldset>
                    <legend>Văn bằng / Chứng chỉ / Quyết định bổ sung phạm vi</legend>
                    {editingDocs.length ? (
                      <div className="table-wrap">
                        <table>
                          <thead><tr><th>Loại</th><th>Tên</th><th>Số</th><th>Ngày cấp</th><th>Nơi cấp</th><th></th></tr></thead>
                          <tbody>
                            {editingDocs.map((d) => (
                              <tr key={d.id}>
                                <td>{DOCUMENT_TYPE_LABEL[d.document_type]}</td>
                                <td>{d.title}{d.specialization ? <span className="subline">{d.specialization}</span> : null}</td>
                                <td>{d.document_no || "-"}</td>
                                <td>{d.issued_at ? d.issued_at.split("-").reverse().join("/") : "-"}</td>
                                <td>{d.issued_by || "-"}</td>
                                <td><button type="button" className="button tertiary small" disabled={docBusy} onClick={() => removeDocument(d.id)}><Icon name="x" size={14} /></button></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="empty-state compact">Chưa có văn bằng/chứng chỉ nào được ghi nhận.</div>
                    )}
                    <div className="form-grid two" style={{ marginTop: 12 }}>
                      <label>
                        Loại
                        <select value={docDraft.document_type} onChange={(e) => setDocDraft({ ...docDraft, document_type: e.target.value as DocumentType })}>
                          {(Object.keys(DOCUMENT_TYPE_LABEL) as DocumentType[]).map((k) => <option key={k} value={k}>{DOCUMENT_TYPE_LABEL[k]}</option>)}
                        </select>
                      </label>
                      <label>Tên<input value={docDraft.title} onChange={(e) => setDocDraft({ ...docDraft, title: e.target.value })} /></label>
                      <label>Chuyên ngành (nếu có)<input value={docDraft.specialization} onChange={(e) => setDocDraft({ ...docDraft, specialization: e.target.value })} /></label>
                      <label>Số hiệu/Số QĐ<input value={docDraft.document_no} onChange={(e) => setDocDraft({ ...docDraft, document_no: e.target.value })} /></label>
                      <label>Ngày cấp<VnDateInput value={docDraft.issued_at} onChange={(e) => setDocDraft({ ...docDraft, issued_at: e.target.value })} /></label>
                      <label>Nơi cấp<input value={docDraft.issued_by} onChange={(e) => setDocDraft({ ...docDraft, issued_by: e.target.value })} /></label>
                      <label className="span-2">Ghi chú<input value={docDraft.note} onChange={(e) => setDocDraft({ ...docDraft, note: e.target.value })} /></label>
                    </div>
                    <button type="button" className="button secondary" disabled={docBusy} onClick={addDocument} style={{ marginTop: 10 }}>
                      <Icon name="plus" size={16} /> Thêm văn bằng/chứng chỉ
                    </button>
                  </fieldset>
                ) : (
                  <div className="scope-note">Lưu hồ sơ trước, sau đó mở lại Sửa để bổ sung văn bằng/chứng chỉ/quyết định điều chỉnh phạm vi (số lượng không giới hạn).</div>
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="button secondary" onClick={() => setForm(null)} disabled={busy}>Hủy</button>
              <button className="button primary" disabled={busy}><Icon name="save" size={17} />{busy ? "Đang lưu..." : "Lưu hồ sơ"}</button>
            </div>
          </form>
        </div>
      ) : null}

      {decisionFor ? (
        <div className="modal-backdrop">
          <div className="modal-card xl">
            <div className="modal-head">
              <div>
                <div className="eyebrow">BẢN NHÁP - CẦN RÀ SOÁT TRƯỚC KHI TRÌNH KÝ</div>
                <h2>Quyết định phân công - {decisionFor.full_name}</h2>
              </div>
              <button type="button" className="icon-button" onClick={() => setDecisionFor(null)}><Icon name="x" /></button>
            </div>
            <div className="modal-body">
              <textarea readOnly rows={22} value={draftText} style={{ fontFamily: "monospace", fontSize: 12 }} />
            </div>
            <div className="modal-footer">
              <button type="button" className="button secondary" onClick={() => setDecisionFor(null)}>Đóng</button>
              <button type="button" className="button primary" onClick={copyDraft}><Icon name="save" size={16} />{copied ? "Đã copy" : "Copy nội dung"}</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
