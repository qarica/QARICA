"use client";
import Link from "next/link";

import { useEffect, useState } from "react";
import { INTERNAL_AUDIT_TYPE_LABEL, type InternalAuditType } from "@/lib/internal-audit-types";

import { HsbaTodayPanel, type HsbaTodayData } from "@/components/hsba-today-panel";
import { HsbaRecordAuditClient, type RecordTemplateOption } from "@/components/hsba-record-audit-client";
import { WorkspaceFlowBar } from "@/components/workspace-flow-bar";
type Department = { id: string; name: string };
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
  recurrence_count?: number;
};

const STATUS_LABEL: Record<string, string> = {
  OPEN: "Chưa gửi khoa",
  SENT_TO_DEPT: "Đã gửi khoa - chờ phản hồi",
  DEPT_ACKNOWLEDGED: "Khoa đã đồng thuận",
  DEPT_DISPUTED: "Khoa giải trình - chờ TP quyết định",
  HEAD_APPROVED: "TP đã quyết định",
  RESOLVED: "Đã xử lý xong",
};

export function HsbaAuditOverviewClient({
  auditType,
  departments,
  templates,
  initialFindings,
  canManage,
  attention,
  today,
}: {
  auditType: InternalAuditType;
  departments: Department[];
  templates: RecordTemplateOption[];
  initialFindings: Finding[];
  canManage: boolean;
  today: HsbaTodayData;
  // Bộ lọc từ thanh "Cần xử lý" (khuôn Kho hóa chất): chỉ lọc danh sách "Lỗi cần xử lý", không đổi dữ liệu.
  attention?: "open" | "sent" | "disputed" | "confirm";
}) {
  const [error, setError] = useState("");
  const [findings, setFindings] = useState(initialFindings);
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [responseText, setResponseText] = useState("");
  const [staffByDept, setStaffByDept] = useState<Record<string, { id: string; name: string }[]>>({});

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

  // Sau khi lưu một phép kiểm HSBA có lỗi: nạp lại danh sách lỗi cần xử lý.
  async function afterRecordSaved(savedType: InternalAuditType, result: { findingsCreated: number }) {
    if (savedType === "HSBA" && result.findingsCreated && auditType === "HSBA") {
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
      <HsbaTodayPanel data={today} canManage={canManage} />
      {canManage ? (
        <HsbaRecordAuditClient currentType={auditType} departments={departments} templates={templates} onSaved={afterRecordSaved} />
      ) : null}

      {auditType === "HSBA" ? (
      <section className="panel">
        <div className="panel-title">
          <div>
            <h2>Lỗi cần xử lý</h2>
            <p>Theo dõi lỗi từ khi phát hiện đến khi khắc phục xong.</p>
          </div>
        </div>
        {error ? <div className="alert error">{error}</div> : null}
        <div className="work-list">
          {shownFindings.map((f) => (
            <div className="work-row" key={f.id}>
              <div className="work-main">
                <strong>{f.description}{(f.recurrence_count || 1) > 1 ? <span className="status-badge warning hsba-recur-badge">Lặp lại {f.recurrence_count} lần</span> : null}</strong>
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
