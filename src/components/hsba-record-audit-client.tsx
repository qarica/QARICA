"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { HsbaDocumentPicker, type SuggestedDocument } from "@/components/hsba-document-picker";
import { HsbaScoringList, type ScoreResult, type ScoringGroup, type ScoringItem } from "@/components/hsba-scoring-list";
import { VnDateInput } from "@/components/vn-date-input";
import { auditTypeUsesDocument } from "@/lib/hsba-document-link";
import { hsbaAuditHref } from "@/lib/hsba-audit-routes";
import { INTERNAL_AUDIT_TYPES, INTERNAL_AUDIT_TYPE_LABEL, type InternalAuditType } from "@/lib/internal-audit-types";
import { BYT_QTKT_BADGE } from "@/lib/qtkt-criteria";

export type RecordTemplateOption = {
  id: string;
  name: string;
  versionId: string;
  versionNo: number;
  auditType: InternalAuditType;
  document: { id: string; title: string; document_code: string | null } | null;
  documentReviewNeeded?: boolean;
  /** Mẫu xây từ QTKT Bộ Y tế (có tiêu chí ghi căn cứ "QĐ … · QT …"). */
  fromByt?: boolean;
};
type Department = { id: string; name: string };
type SectionState = { results: Record<string, ScoreResult>; notes: Record<string, string>; saved: string | null; error: string; items: ScoringItem[]; groups: ScoringGroup[]; loading: boolean; loadedVersionId?: string };

const CHECK_HINT: Record<InternalAuditType, string> = {
  HSBA: "Chất lượng hồ sơ bệnh án - lỗi được gửi khoa xử lý.",
  PHAC_DO_DIEU_TRI: "Tuân thủ phác đồ điều trị đã ban hành - ghi nhận vào báo cáo.",
  QTKT_NOI_TRU: "Tuân thủ quy trình kỹ thuật đã ban hành - ghi nhận vào báo cáo.",
};

function today() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
}
const emptySection = (): SectionState => ({ results: {}, notes: {}, saved: null, error: "", items: [], groups: [], loading: false });

// Kiểm một hồ sơ theo loại bảng kiểm đang chọn ở thanh loại (chất lượng / phác đồ / quy trình kỹ thuật); mỗi loại lưu riêng thành một lượt kiểm tra.
export function HsbaRecordAuditClient({
  currentType,
  departments,
  templates,
  onSaved,
}: {
  currentType: InternalAuditType;
  departments: Department[];
  templates: RecordTemplateOption[];
  onSaved: (type: InternalAuditType, result: { findingsCreated: number }) => void | Promise<void>;
}) {
  const [departmentId, setDepartmentId] = useState("");
  const [recordReference, setRecordReference] = useState("");
  const [dischargeDate, setDischargeDate] = useState("");
  const [period, setPeriod] = useState(today().slice(0, 7));
  // Chọn nút loại nào (Bảng kiểm chất lượng / phác đồ / quy trình kỹ thuật) thì chỉ hiện đúng bảng kiểm của loại đó để chấm.
  const enabled: Record<InternalAuditType, boolean> = { HSBA: currentType === "HSBA", PHAC_DO_DIEU_TRI: currentType === "PHAC_DO_DIEU_TRI", QTKT_NOI_TRU: currentType === "QTKT_NOI_TRU" };
  const [templateByType, setTemplateByType] = useState<Record<InternalAuditType, string>>({
    HSBA: templates.find((t) => t.auditType === "HSBA")?.id || "",
    PHAC_DO_DIEU_TRI: templates.find((t) => t.auditType === "PHAC_DO_DIEU_TRI")?.id || "",
    QTKT_NOI_TRU: templates.find((t) => t.auditType === "QTKT_NOI_TRU")?.id || "",
  });
  const [sections, setSections] = useState<Record<InternalAuditType, SectionState>>({ HSBA: emptySection(), PHAC_DO_DIEU_TRI: emptySection(), QTKT_NOI_TRU: emptySection() });
  const [pickerOpen, setPickerOpen] = useState<Record<InternalAuditType, boolean>>({ HSBA: false, PHAC_DO_DIEU_TRI: false, QTKT_NOI_TRU: false });
  const [pickNotice, setPickNotice] = useState<Record<InternalAuditType, string>>({ HSBA: "", PHAC_DO_DIEU_TRI: "", QTKT_NOI_TRU: "" });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const templateOf = (type: InternalAuditType) => templates.find((t) => t.id === templateByType[type]) || null;
  const patchSection = (type: InternalAuditType, patch: Partial<SectionState>) => setSections((v) => ({ ...v, [type]: { ...v[type], ...patch } }));

  // Nạp tiêu chí của phiên bản bảng kiểm đang chọn cho từng phép kiểm đang bật.
  const versionKey = INTERNAL_AUDIT_TYPES.map((t) => (enabled[t] ? templateOf(t)?.versionId || "" : "")).join("|");
  useEffect(() => {
    let cancelled = false;
    for (const type of INTERNAL_AUDIT_TYPES) {
      const template = enabled[type] ? templateOf(type) : null;
      if (!template) {
        patchSection(type, { items: [], groups: [], results: {}, notes: {} });
        continue;
      }
      patchSection(type, { loading: true, results: {}, notes: {} });
      fetch(`/api/hsba-audit/checklist-items?checklist_version_id=${template.versionId}`)
        .then((r) => r.json())
        .then((res) => {
          if (cancelled) return;
          patchSection(type, {
            items: res.ok ? (res.items || []).filter((i: { is_active: boolean }) => i.is_active) : [],
            groups: res.ok ? (res.groups || []).filter((g: { is_active: boolean }) => g.is_active) : [],
            loading: false,
            loadedVersionId: template.versionId,
          });
        })
        .catch(() => {
          if (!cancelled) patchSection(type, { loading: false, loadedVersionId: template.versionId });
        });
    }
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [versionKey]);

  function pickDocument(type: InternalAuditType, doc: SuggestedDocument) {
    const match = templates.find((t) => t.auditType === type && t.document?.id === doc.id);
    setPickerOpen((v) => ({ ...v, [type]: false }));
    if (match) {
      setTemplateByType((v) => ({ ...v, [type]: match.id }));
      setPickNotice((v) => ({ ...v, [type]: "" }));
    } else {
      setTemplateByType((v) => ({ ...v, [type]: "" }));
      setPickNotice((v) => ({ ...v, [type]: `Văn bản "${doc.title}" chưa có bảng kiểm đã phát hành.` }));
    }
  }

  async function saveType(type: InternalAuditType) {
    const template = templateOf(type);
    const section = sections[type];
    if (!template) return `${INTERNAL_AUDIT_TYPE_LABEL[type]}: chưa chọn bảng kiểm.`;
    const results = section.items.filter((i) => section.results[i.id]).map((i) => ({ checklist_item_id: i.id, result: section.results[i.id], note: section.notes[i.id] || "" }));
    if (!results.length) return `${INTERNAL_AUDIT_TYPE_LABEL[type]}: chưa chấm tiêu chí nào.`;
    const res = await fetch("/api/hsba-audit/audits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        department_id: departmentId,
        record_reference: recordReference.trim(),
        period,
        discharge_date: type === "HSBA" ? dischargeDate : null,
        results,
        audit_type: type,
        checklist_version_id: template.versionId,
      }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return `${INTERNAL_AUDIT_TYPE_LABEL[type]}: ${body.error || "không lưu được."}`;
    patchSection(type, {
      saved: type === "HSBA"
        ? `Đã lưu - ${body.findings_created ? `${body.findings_created} lỗi mới, gán người phụ trách rồi bấm "Gửi khoa" ở mục Lỗi cần xử lý` : "không có lỗi mới"}${body.findings_merged ? `, ${body.findings_merged} lỗi gộp vào lỗi đã có (lặp lại)` : ""}.`
        : `Đã lưu - ${results.filter((r) => r.result === "FAIL" || r.result === "PARTIAL").length}/${results.length} tiêu chí chưa đạt (chỉ tính vào báo cáo).`,
      error: "",
    });
    await onSaved(type, { findingsCreated: body.findings_created || 0 });
    return null;
  }

  const activeTypes = INTERNAL_AUDIT_TYPES.filter((t) => enabled[t]);
  const pendingTypes = activeTypes.filter((t) => !sections[t].saved);

  async function submit() {
    setError("");
    setMessage("");
    if (!departmentId) return setError("Chưa chọn khoa/phòng.");
    if (!recordReference.trim()) return setError("Chưa nhập mã/số hồ sơ.");
    if (!pendingTypes.length) return setError("Lượt kiểm này đã lưu - bấm Hồ sơ mới để kiểm hồ sơ khác.");
    if (pendingTypes.includes("HSBA") && !dischargeDate) return setError("Chưa nhập ngày ra viện (cần cho kiểm chất lượng HSBA).");
    setBusy(true);
    const problems: string[] = [];
    // Lưu tuần tự từng phép: phép nào lỗi thì giữ nguyên để sửa, không làm mất các phép đã lưu.
    for (const type of pendingTypes) {
      const problem = await saveType(type);
      if (problem) problems.push(problem);
    }
    setBusy(false);
    if (problems.length) setError(problems.join(" "));
    else setMessage(`Đã lưu lượt kiểm cho hồ sơ "${recordReference.trim()}".`);
  }

  function resetRecord() {
    setRecordReference("");
    setDischargeDate("");
    setSections({ HSBA: emptySection(), PHAC_DO_DIEU_TRI: emptySection(), QTKT_NOI_TRU: emptySection() });
    setMessage("");
    setError("");
  }

  const anySaved = INTERNAL_AUDIT_TYPES.some((t) => sections[t].saved);

  return (
    <section className="panel hsba-form-panel">
      <div className="panel-title">
        <div>
          <h2>Kiểm hồ sơ</h2>
          <p>{INTERNAL_AUDIT_TYPE_LABEL[currentType]}: {CHECK_HINT[currentType]} Cần kiểm loại khác cho cùng hồ sơ thì chọn nút loại tương ứng phía trên.</p>
        </div>
        {anySaved ? <button type="button" className="button secondary small" onClick={resetRecord}>Hồ sơ mới</button> : null}
      </div>
      <div className="hsba-form-row">
        <select className="input" aria-label="Khoa/phòng" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} disabled={!departments.length || anySaved}>
          <option value="">{departments.length ? "- Chọn khoa/phòng -" : "- Chưa có khoa/phòng nào -"}</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <input className="input" placeholder="Mã/số hồ sơ (PID)" aria-label="Mã/số hồ sơ" value={recordReference} onChange={(e) => setRecordReference(e.target.value)} disabled={anySaved} />
        {enabled.HSBA ? (
          <VnDateInput className="input" aria-label="Ngày ra viện" max={today()} value={dischargeDate} onChange={(e) => setDischargeDate(e.target.value)} />
        ) : null}
        {enabled.PHAC_DO_DIEU_TRI || enabled.QTKT_NOI_TRU ? <input className="input" type="month" aria-label="Kỳ báo cáo" value={period} onChange={(e) => setPeriod(e.target.value)} /> : null}
      </div>
      {enabled.HSBA ? <p className="subline hsba-period-hint">Kỳ báo cáo HSBA tự động theo ngày ra viện{dischargeDate ? ` (${dischargeDate.slice(0, 7)})` : ""}.</p> : null}

      <div className="hsba-check-grid">
        {INTERNAL_AUDIT_TYPES.filter((t) => t === currentType).map((type) => {
          const usesDocument = auditTypeUsesDocument(type);
          const options = templates.filter((t) => t.auditType === type);
          const template = templateOf(type);
          const section = sections[type];
          return (
            <section key={type} className={`hsba-check-card${enabled[type] ? " is-on" : ""}`}>
              <div className="hsba-check-head"><strong>{INTERNAL_AUDIT_TYPE_LABEL[type]}</strong></div>
              {enabled[type] ? (
                <div className="hsba-check-body">
                  <div className="hsba-check-template">
                    <select className="input" aria-label={`Bảng kiểm ${INTERNAL_AUDIT_TYPE_LABEL[type]}`} value={templateByType[type]} disabled={!!section.saved} onChange={(e) => { setTemplateByType((v) => ({ ...v, [type]: e.target.value })); setPickNotice((v) => ({ ...v, [type]: "" })); }}>
                      <option value="">{options.length ? "- Chọn bảng kiểm -" : "- Chưa có bảng kiểm đã phát hành -"}</option>
                      {options.map((t) => <option key={t.id} value={t.id}>{t.name} (v{t.versionNo}){t.fromByt ? ` · ${BYT_QTKT_BADGE}` : ""}{t.document ? ` · ${t.document.title}` : ""}</option>)}
                    </select>
                    {usesDocument && !section.saved ? (
                      <button type="button" className="button secondary small" onClick={() => setPickerOpen((v) => ({ ...v, [type]: !v[type] }))}>Tìm theo văn bản</button>
                    ) : null}
                  </div>
                  {usesDocument && pickerOpen[type] ? <HsbaDocumentPicker auditType={type} label="Văn bản đã ban hành cần giám sát" onPick={(doc) => pickDocument(type, doc)} /> : null}
                  {pickNotice[type] ? (
                    <div className="alert">{pickNotice[type]} <Link className="table-link" href={hsbaAuditHref(type, "checklist")}>Tạo bảng kiểm cho văn bản này</Link></div>
                  ) : null}
                  {template?.documentReviewNeeded ? <div className="alert">Văn bản này đã lên bản mới trong Thư viện, bảng kiểm chưa được rà lại. Vẫn chấm được; nên rà bảng kiểm ở tab Mẫu bảng kiểm. <Link className="table-link" href={hsbaAuditHref(type, "checklist")}>Rà bảng kiểm</Link></div> : null}
                  {template?.document ? <p className="subline">Giám sát văn bản: {template.document.title}{template.document.document_code ? ` (${template.document.document_code})` : ""}</p> : null}
                  {template ? (
                    <HsbaScoringList
                      auditType={type}
                      items={section.items}
                      groups={section.groups}
                      results={section.results}
                      notes={section.notes}
                      loading={section.loading || section.loadedVersionId !== template.versionId}
                      disabled={!!section.saved}
                      emptyText="Bảng kiểm này chưa có tiêu chí nào - vào tab Mẫu bảng kiểm để khai báo."
                      onResults={(results) => patchSection(type, { results })}
                      onNotes={(notes) => patchSection(type, { notes })}
                    />
                  ) : (
                    <div className="empty-state compact">
                      Chọn bảng kiểm để bắt đầu chấm. Chưa có? <Link className="table-link" href={hsbaAuditHref(type, "checklist")}>Tạo ở tab Mẫu bảng kiểm</Link>
                    </div>
                  )}
                  {section.saved ? <div className="alert success">{section.saved}</div> : null}
                </div>
              ) : null}
            </section>
          );
        })}
      </div>

      <div className="hsba-save-row">
        {error ? <div className="alert error">{error}</div> : null}
        {message ? <div className="alert success">{message}</div> : null}
        <button type="button" className="button primary" disabled={busy || !pendingTypes.length || !departmentId} onClick={() => void submit()}>
          {busy ? "Đang lưu..." : "Lưu lượt kiểm tra"}
        </button>
      </div>
    </section>
  );
}
