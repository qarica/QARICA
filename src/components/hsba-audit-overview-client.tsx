"use client";
import Link from "next/link";

import { useEffect, useState } from "react";
import { INTERNAL_AUDIT_TYPE_LABEL, type InternalAuditType } from "@/lib/internal-audit-types";

import { VnDateInput } from "@/components/vn-date-input";
import { WorkspaceFlowBar } from "@/components/workspace-flow-bar";
type Department = { id: string; name: string };
type ChecklistItem = { id: string; content: string; category: string | null; is_active: boolean; group_id: string | null; create_finding_on_partial: boolean };
type ChecklistGroup = { id: string; name: string; sort_order: number; is_active: boolean };
type ChecklistTemplateOption = { id: string; name: string; versionId: string; versionNo: number };
type Finding = {
  id: string;
  audit_id: string;
  department_id: string;
  owner_user_id: string | null;
  owner_name: string | null;
  description: string;
  status: "OPEN" | "SENT_TO_DEPT" | "DEPT_ACKNOWLEDGED" | "DEPT_DISPUTED" | "HEAD_APPROVED" | "RESOLVED";
  department_response: string | null;
  head_decision: "UPHELD" | "WAIVED" | null;
  created_at: string;
};

const STATUS_LABEL: Record<string, string> = {
  OPEN: "Chưa gửi khoa",
  SENT_TO_DEPT: "Đã gửi khoa - chờ phản hồi",
  DEPT_ACKNOWLEDGED: "Khoa đã đồng thuận",
  DEPT_DISPUTED: "Khoa giải trình - chờ TP quyết định",
  HEAD_APPROVED: "TP đã quyết định",
  RESOLVED: "Đã xử lý xong",
};

function today() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
}
function currentPeriod() {
  return today().slice(0, 7);
}

export function HsbaAuditOverviewClient({
  auditType,
  departments,
  templates,
  initialFindings,
  canManage,
  attention,
}: {
  auditType: InternalAuditType;
  departments: Department[];
  templates: ChecklistTemplateOption[];
  initialFindings: Finding[];
  canManage: boolean;
  // Bộ lọc từ thanh "Cần xử lý" (khuôn Kho hóa chất): chỉ lọc danh sách "Lỗi cần xử lý", không đổi dữ liệu.
  attention?: "open" | "sent" | "disputed" | "confirm";
}) {
  const [departmentId, setDepartmentId] = useState(departments[0]?.id || "");
  const [templateId, setTemplateId] = useState(templates[0]?.id || "");
  const [checklistItems, setChecklistItems] = useState<ChecklistItem[]>([]);
  const [checklistGroups, setChecklistGroups] = useState<ChecklistGroup[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [recordReference, setRecordReference] = useState("");
  const [period, setPeriod] = useState(currentPeriod());
  // HSBA: báo cáo tháng phải tính theo tháng hồ sơ RA VIỆN (audit thường làm
  // sau khi bệnh nhân đã ra viện, có thể rơi sang tháng sau) - period cho
  // HSBA luôn được suy ra từ dischargeDate, không cho chọn tay, để tránh 2
  // nguồn sự thật lệch nhau cho "hồ sơ thuộc tháng nào". Phác đồ điều trị/
  // QTKT nội trú không gắn với ngày ra viện nên vẫn dùng period chọn tay.
  const [dischargeDate, setDischargeDate] = useState("");
  const effectivePeriod = auditType === "HSBA" ? dischargeDate.slice(0, 7) : period;
  // Chỉ HSBA giữ đúng 2 mức Đạt/Không đạt như cũ - Phác đồ điều trị và QTKT
  // nội trú là kiểm bổ sung, cần 4 mức: Đạt/Đạt 1 phần/Không đạt/Không áp
  // dụng (yêu cầu tường minh của người dùng). type vẫn khai báo chung 1 union
  // vì cùng 1 state - nhánh render theo auditType quyết định thực tế có hiện
  // PARTIAL/NA hay không, HSBA không bao giờ set 2 giá trị đó.
  const [resultsByItem, setResultsByItem] = useState<Record<string, "PASS" | "FAIL" | "PARTIAL" | "NA">>({});
  const [notesByItem, setNotesByItem] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [findings, setFindings] = useState(initialFindings);
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [responseText, setResponseText] = useState("");
  const [staffByDept, setStaffByDept] = useState<Record<string, { id: string; name: string }[]>>({});

  const selectedTemplate = templates.find((t) => t.id === templateId) || null;

  useEffect(() => {
    setTemplateId(templates[0]?.id || "");
  }, [templates]);

  useEffect(() => {
    if (!selectedTemplate) {
      setChecklistItems([]);
      return;
    }
    let cancelled = false;
    setLoadingItems(true);
    fetch(`/api/hsba-audit/checklist-items?checklist_version_id=${selectedTemplate.versionId}`)
      .then((r) => r.json())
      .then((res) => {
        if (cancelled) return;
        setChecklistItems(res.ok ? (res.items || []).filter((i: ChecklistItem) => i.is_active) : []);
        setChecklistGroups(res.ok ? (res.groups || []).filter((g: ChecklistGroup) => g.is_active) : []);
      })
      .finally(() => {
        if (!cancelled) setLoadingItems(false);
      });
    setResultsByItem({});
    setNotesByItem({});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTemplate?.versionId]);

  // Switching audit_type (via the workspace nav) re-runs the server page with
  // new initialFindings props but keeps this same client component instance
  // mounted - resync local state so the list actually reflects the new type.
  useEffect(() => {
    setFindings(initialFindings);
  }, [auditType, initialFindings]);

  const departmentName = (id: string) => departments.find((d) => d.id === id)?.name || "-";

  // Danh sách nhân viên để gán "phụ trách" (owner_user_id) chỉ cần tải 1 lần
  // cho mỗi khoa/phòng có lỗi - nạp lười theo từng khoa thay vì tải hết nhân
  // sự toàn viện cùng lúc.
  useEffect(() => {
    if (!canManage) return;
    const deptIds = Array.from(new Set(findings.map((f) => f.department_id))).filter((id) => !staffByDept[id]);
    if (!deptIds.length) return;
    deptIds.forEach((deptId) => {
      fetch(`/api/hsba-audit/department-staff?department_id=${deptId}`)
        .then((r) => r.json())
        .then((res) => {
          if (res?.ok) setStaffByDept((prev) => ({ ...prev, [deptId]: res.staff }));
        })
        .catch(() => {});
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canManage, findings]);

  async function assignOwner(finding: Finding, ownerUserId: string) {
    setError("");
    const res = await fetch(`/api/hsba-audit/findings/${finding.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "ASSIGN_OWNER", owner_user_id: ownerUserId || null }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(body.error || "Không gán được nhân viên phụ trách.");
      return;
    }
    const newOwnerName = ownerUserId ? (staffByDept[finding.department_id] || []).find((s) => s.id === ownerUserId)?.name || null : null;
    setFindings((v) => v.map((f) => (f.id === finding.id ? { ...f, owner_user_id: body.finding.owner_user_id, owner_name: newOwnerName } : f)));
  }

  function setResult(itemId: string, result: "PASS" | "FAIL" | "PARTIAL" | "NA") {
    setResultsByItem((v) => ({ ...v, [itemId]: result }));
  }

  // QTKT dùng đúng nhãn biểu mẫu giấy Có / Không / Sai (lưu vẫn là PASS / FAIL / PARTIAL của engine audit).
  const labels = auditType === "QTKT_NOI_TRU"
    ? { options: [{ value: "PASS", label: "Có" }, { value: "FAIL", label: "Không" }, { value: "PARTIAL", label: "Sai" }] as const, passAll: "Chấm Có cho mục còn trống", passGroup: "Có cả nhóm" }
    : { options: [{ value: "PASS", label: "Đạt" }, { value: "PARTIAL", label: "Đạt một phần" }, { value: "FAIL", label: "Không đạt" }, { value: "NA", label: "Không áp dụng" }] as const, passAll: "Chấm Đạt cho mục còn trống", passGroup: "Đạt cả nhóm" };
  const gradedCount = checklistItems.filter((i) => resultsByItem[i.id]).length;
  const failCount = checklistItems.filter((i) => resultsByItem[i.id] === "FAIL" || resultsByItem[i.id] === "PARTIAL").length;
  // "Chấm đạt hết": chỉ điền các tiêu chí còn trống, giữ nguyên mục đã chấm (kể cả ngoại lệ đã ghi lỗi).
  function passAll(items: ChecklistItem[]) {
    setResultsByItem((v) => {
      const next = { ...v };
      for (const item of items) if (!next[item.id]) next[item.id] = "PASS";
      return next;
    });
  }
  function clearAll() {
    setResultsByItem({});
    setNotesByItem({});
  }

  // Structural grouping uses group_id only. category is auxiliary metadata.
  const groupedItems = (() => {
    const byGroup = new Map<string | null, ChecklistItem[]>();
    for (const item of checklistItems) byGroup.set(item.group_id, [...(byGroup.get(item.group_id) || []), item]);
    const rows = checklistGroups
      .map((group) => ({ id: group.id, name: group.name, items: byGroup.get(group.id) || [] }))
      .filter((group) => group.items.length);
    const ungrouped = byGroup.get(null) || [];
    if (ungrouped.length) rows.push({ id: "__ungrouped__", name: "Chưa phân nhóm", items: ungrouped });
    return rows;
  })();
  const showGroupHeaders = checklistGroups.length > 0;

  async function submitAudit() {
    const results = checklistItems
      .filter((i) => resultsByItem[i.id])
      .map((i) => ({ checklist_item_id: i.id, result: resultsByItem[i.id], note: notesByItem[i.id] || "" }));
    if (!selectedTemplate) {
      setError("Chưa chọn mẫu bảng kiểm.");
      return;
    }
    if (!recordReference.trim()) {
      setError("Chưa nhập mã/số hồ sơ.");
      return;
    }
    if (auditType === "HSBA" && !dischargeDate) {
      setError("Chưa nhập ngày ra viện.");
      return;
    }
    if (!results.length) {
      setError("Chưa chấm tiêu chí nào.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    const res = await fetch("/api/hsba-audit/audits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        department_id: departmentId,
        record_reference: recordReference.trim(),
        period,
        discharge_date: auditType === "HSBA" ? dischargeDate : null,
        results,
        audit_type: auditType,
        checklist_version_id: selectedTemplate.versionId,
      }),
    });
    const body = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(body.error || "Không lưu được lượt kiểm tra.");
      return;
    }
    // Chỉ HSBA mới có "lỗi gửi khoa"; Phác đồ/QTKT là kiểm bổ sung không bắt
    // buộc, Không đạt chỉ được ghi nhận vào báo cáo, không trả về khoa.
    setMessage(
      auditType === "HSBA"
        ? `Đã lưu lượt kiểm tra "${recordReference.trim()}" - kỳ báo cáo ${effectivePeriod} (theo ngày ra viện) - ${body.findings_created || 0} lỗi được tạo và gửi khoa.`
        : `Đã ghi nhận kết quả chấm "${recordReference.trim()}" - ${body.failed_count || 0}/${results.length} tiêu chí không đạt (chỉ tính vào báo cáo, không gửi khoa).`,
    );
    setRecordReference("");
    setDischargeDate("");
    setResultsByItem({});
    setNotesByItem({});
    if (auditType === "HSBA" && body.findings_created) {
      const refreshed = await fetch(`/api/hsba-audit/findings?audit_type=${auditType}`).then((r) => r.json()).catch(() => null);
      if (refreshed?.ok) setFindings(refreshed.findings.filter((f: Finding) => f.status !== "RESOLVED"));
    }
  }

  async function act(finding: Finding, action: string, extra: Record<string, unknown> = {}) {
    setError("");
    const res = await fetch(`/api/hsba-audit/findings/${finding.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...extra }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(body.error || "Không thực hiện được thao tác.");
      return;
    }
    if (body.finding.status === "RESOLVED") {
      setFindings((v) => v.filter((f) => f.id !== finding.id));
    } else {
      setFindings((v) => v.map((f) => (f.id === finding.id ? { ...f, ...body.finding } : f)));
    }
    setRespondingId(null);
    setResponseText("");
  }

  const ATTENTION_STATUSES: Record<string, Finding["status"][]> = { open: ["OPEN"], sent: ["SENT_TO_DEPT"], disputed: ["DEPT_DISPUTED"], confirm: ["DEPT_ACKNOWLEDGED", "HEAD_APPROVED"] };
  const ATTENTION_LABEL: Record<string, string> = { open: "Lỗi chưa gửi khoa", sent: "Lỗi chờ khoa phản hồi", disputed: "Lỗi khoa phản đối - chờ quyết định", confirm: "Lỗi chờ xác nhận khắc phục xong" };
  const countOf = (key: string) => findings.filter((f) => ATTENTION_STATUSES[key].includes(f.status)).length;
  const attentionHref = (key: string) => `/hsba-audit?type=${auditType}&attention=${key}`;
  const shownFindings = attention ? findings.filter((f) => ATTENTION_STATUSES[attention].includes(f.status)) : findings;
  return (
    <div className="hsba-audit-overview">
      {auditType === "HSBA" ? <WorkspaceFlowBar ariaLabel="Cần xử lý · Quản lý HSBA" tabs={[]} active="" emptyText="Không có lỗi hồ sơ nào cần xử lý." chips={[
        { n: countOf("disputed"), tone: "danger", text: `${countOf("disputed")} lỗi khoa phản đối - chờ quyết định`, href: attentionHref("disputed") },
        { n: countOf("sent"), tone: "warning", text: `${countOf("sent")} lỗi chờ khoa phản hồi`, href: attentionHref("sent") },
        { n: countOf("open"), tone: "warning", text: `${countOf("open")} lỗi chưa gửi khoa`, href: attentionHref("open") },
        { n: countOf("confirm"), tone: "info", text: `${countOf("confirm")} lỗi chờ xác nhận khắc phục xong`, href: attentionHref("confirm") },
      ]} /> : null}
      {auditType === "HSBA" && attention ? <div className="scope-note">Đang lọc: <strong>{ATTENTION_LABEL[attention]}</strong> · <Link className="table-link" href={`/hsba-audit?type=${auditType}`}>Bỏ lọc</Link></div> : null}
      {canManage ? (
        <section className="panel hsba-form-panel">
          <div className="panel-title">
            <div>
              <h2>Tạo lượt kiểm tra mới</h2>
              <p>Chấm theo bảng kiểm - tiêu chí chưa đạt sẽ tự tạo lỗi gửi khoa.</p>
            </div>
          </div>
          <div className="hsba-form-row">
            <select className="input" value={templateId} onChange={(e) => setTemplateId(e.target.value)} disabled={!templates.length}>
              {templates.length ? null : <option value="">- Chưa có mẫu bảng kiểm đã phát hành -</option>}
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} (v{t.versionNo})
                </option>
              ))}
            </select>
            <select className="input" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} disabled={!departments.length}>
              {departments.length ? null : <option value="">- Chưa có khoa/phòng nào -</option>}
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            <input className="input" placeholder="Mã/số hồ sơ (PID)" value={recordReference} onChange={(e) => setRecordReference(e.target.value)} />
            {auditType === "HSBA" ? (
              <VnDateInput className="input" aria-label="Ngày ra viện" max={today()} value={dischargeDate} onChange={(e) => setDischargeDate(e.target.value)} />
            ) : (
              <input className="input" type="month" value={period} onChange={(e) => setPeriod(e.target.value)} />
            )}
          </div>
          {auditType === "HSBA" ? (
            <p className="subline hsba-period-hint">Kỳ báo cáo: {effectivePeriod || "-"} (tự động theo ngày ra viện, không chọn tay).</p>
          ) : null}
          <div className="hsba-score" aria-busy={loadingItems}>
            {checklistItems.length ? (
              <div className="hsba-score-toolbar">
                <div className="hsba-score-progress" role="status">
                  <strong>{gradedCount}/{checklistItems.length}</strong> tiêu chí đã chấm
                  {failCount ? <span className="hsba-score-fail-count"> · {failCount} chưa đạt</span> : null}
                  <span className="hsba-score-bar" aria-hidden="true"><span style={{ width: `${Math.round((gradedCount / checklistItems.length) * 100)}%` }} /></span>
                </div>
                <div className="hsba-score-actions">
                  <button type="button" className="button small primary" onClick={() => passAll(checklistItems)} disabled={gradedCount === checklistItems.length}>
                    {labels.passAll}
                  </button>
                  <button type="button" className="button small secondary" onClick={clearAll} disabled={!gradedCount}>
                    Xóa chấm
                  </button>
                </div>
              </div>
            ) : null}
            {loadingItems ? <div className="empty-state compact">Đang tải tiêu chí...</div> : null}
            {!loadingItems && groupedItems.map((group) => {
              const groupGraded = group.items.filter((i) => resultsByItem[i.id]).length;
              return (
                <section className="hsba-score-group" key={group.id}>
                  {showGroupHeaders ? (
                    <div className="hsba-score-group-head">
                      <strong>{group.name}</strong>
                      <span className="hsba-score-group-count">{groupGraded}/{group.items.length}</span>
                      <button type="button" className="button small secondary" onClick={() => passAll(group.items)} disabled={groupGraded === group.items.length}>
                        {labels.passGroup}
                      </button>
                    </div>
                  ) : null}
                  {group.items.map((item, index) => {
                    const current = resultsByItem[item.id];
                    return (
                      <div className={`hsba-score-item${current ? ` is-${current.toLowerCase()}` : ""}`} key={item.id}>
                        <div className="hsba-score-title"><span className="hsba-score-no">{index + 1}</span><span>{item.content}</span></div>
                        <div className="hsba-score-buttons" role="group" aria-label={`Kết quả: ${item.content}`}>
                          {labels.options.map((option) => (
                            <button
                              type="button"
                              key={option.value}
                              className={`hsba-score-btn is-${option.value.toLowerCase()}${current === option.value ? " active" : ""}`}
                              aria-pressed={current === option.value}
                              onClick={() => setResult(item.id, option.value)}
                            >
                              {option.label}
                            </button>
                          ))}
                        </div>
                        {current === "FAIL" || current === "PARTIAL" ? (
                          <input
                            className="input hsba-score-note"
                            placeholder="Mô tả lỗi cụ thể..."
                            aria-label={`Ghi chú lỗi: ${item.content}`}
                            value={notesByItem[item.id] || ""}
                            onChange={(e) => setNotesByItem((v) => ({ ...v, [item.id]: e.target.value }))}
                          />
                        ) : null}
                      </div>
                    );
                  })}
                </section>
              );
            })}
            {!loadingItems && !checklistItems.length ? (
              <div className="empty-state compact">
                {!templates.length
                  ? canManage
                    ? 'Chưa có mẫu bảng kiểm nào đã phát hành - vào tab "Bảng kiểm" để tạo và phát hành.'
                    : 'Chưa có mẫu bảng kiểm nào đã phát hành. Liên hệ quản trị viên.'
                  : canManage
                    ? 'Mẫu bảng kiểm này chưa có tiêu chí nào - vào tab "Bảng kiểm" để khai báo.'
                    : 'Chưa có tiêu chí nào. Việc khai báo cần quyền "Quản lý kiểm tra chất lượng HSBA" - liên hệ quản trị viên.'}
              </div>
            ) : null}
          </div>
          <div className="hsba-save-row">
            {error ? <div className="alert error">{error}</div> : null}
            {message ? <div className="alert success">{message}</div> : null}
            <button className="button primary" disabled={busy || !checklistItems.length || !departmentId || !selectedTemplate} onClick={() => void submitAudit()}>
              Lưu lượt kiểm tra
            </button>
          </div>
        </section>
      ) : null}

      {auditType === "HSBA" ? (
      <section className="panel">
        <div className="panel-title">
          <div>
            <h2>Lỗi cần xử lý</h2>
            <p>Theo dõi lỗi từ khi phát hiện đến khi khắc phục xong.</p>
          </div>
        </div>
        <div className="work-list">
          {shownFindings.map((f) => (
            <div className="work-row" key={f.id}>
              <div className="work-main">
                <strong>{f.description}</strong>
                <small>
                  {departmentName(f.department_id)} · {STATUS_LABEL[f.status] || f.status}
                  {f.department_response ? ` · Phản hồi: ${f.department_response}` : ""}
                </small>
                {canManage ? (
                  <label className="hsba-owner-pick">
                    <span>Nhân viên phụ trách:</span>
                    <select
                      className="input"
                      value={f.owner_user_id || ""}
                      onChange={(e) => void assignOwner(f, e.target.value)}
                    >
                      <option value="">- Chưa gán -</option>
                      {/* Người đã gán trước đó có thể đã ngưng hoạt động hoặc đổi
                          khoa/phòng - vẫn phải hiện đúng tên hiện lưu trong DB,
                          không để dropdown trông như "chưa gán" một cách sai lệch. */}
                      {f.owner_user_id && !(staffByDept[f.department_id] || []).some((s) => s.id === f.owner_user_id) ? (
                        <option value={f.owner_user_id}>{f.owner_name || f.owner_user_id} (đã ngưng hoạt động/đổi khoa)</option>
                      ) : null}
                      {(staffByDept[f.department_id] || []).map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}
                {respondingId === f.id ? (
                  <div className="hsba-respond">
                    <textarea className="input" rows={2} placeholder="Nội dung phản hồi của khoa..." value={responseText} onChange={(e) => setResponseText(e.target.value)} />
                    <div className="hsba-respond-actions">
                      <button className="button primary small" onClick={() => void act(f, "ACK", { department_response: responseText })}>
                        Đồng thuận, sẽ khắc phục
                      </button>
                      <button className="button secondary small" onClick={() => void act(f, "DISPUTE", { department_response: responseText })}>
                        Giải trình / phản đối
                      </button>
                      <button className="button tertiary small" onClick={() => setRespondingId(null)}>
                        Hủy
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
              <div className="hsba-actions">
                {canManage && f.status === "OPEN" ? (
                  <button className="button secondary small" onClick={() => void act(f, "SEND")}>
                    Gửi khoa
                  </button>
                ) : null}
                {f.status === "SENT_TO_DEPT" && respondingId !== f.id ? (
                  <button className="button secondary small" onClick={() => setRespondingId(f.id)}>
                    Khoa phản hồi
                  </button>
                ) : null}
                {canManage && f.status === "DEPT_DISPUTED" ? (
                  <>
                    <button className="button secondary small" onClick={() => void act(f, "DECIDE", { head_decision: "UPHELD" })}>
                      Giữ nguyên lỗi
                    </button>
                    <button className="button tertiary small" onClick={() => void act(f, "DECIDE", { head_decision: "WAIVED" })}>
                      Miễn lỗi
                    </button>
                  </>
                ) : null}
                {canManage && (f.status === "DEPT_ACKNOWLEDGED" || f.status === "HEAD_APPROVED") ? (
                  <button className="button primary small" onClick={() => void act(f, "RESOLVE")}>
                    Đóng lỗi
                  </button>
                ) : null}
              </div>
            </div>
          ))}
          {!findings.length ? <div className="empty-state compact">Không có lỗi nào cần xử lý.</div> : null}
        </div>
      </section>
      ) : (
        <section className="panel">
          <div className="panel-title">
            <div>
              <h2>Kết quả chấm</h2>
              <p>
                {INTERNAL_AUDIT_TYPE_LABEL[auditType]} là kiểm bổ sung không bắt buộc - kết quả Không đạt chỉ được ghi nhận vào báo cáo tháng, không tạo lỗi gửi khoa xử lý như bảng kiểm Hồ sơ bệnh án.
              </p>
            </div>
          </div>
        </section>
      )}
      <style jsx>{`
        .hsba-audit-overview {
          display: grid;
          gap: 16px;
        }
        .hsba-form-row {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr 160px;
          gap: 8px;
          padding: 0 12px 12px;
        }
        .hsba-save-row {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          flex-wrap: wrap;
          gap: 10px;
          padding: 12px;
        }
        .hsba-save-row .alert {
          margin-right: auto;
        }
        .hsba-result-toggle {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
        }
        .hsba-owner-pick {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-top: 6px;
          font-size: 11px;
          color: #64748b;
        }
        .hsba-owner-pick select {
          width: auto;
          min-height: 30px;
          font-size: 11px;
          padding: 3px 6px;
        }
        .hsba-category-row td {
          background: #f8fafb;
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: #475569;
        }
        .hsba-respond {
          display: grid;
          gap: 6px;
          margin-top: 6px;
        }
        .hsba-respond-actions {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }
        .hsba-actions {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
          align-items: flex-start;
        }
        @media (max-width: 760px) {
          .hsba-form-row {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}
