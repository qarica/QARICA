"use client";
import Link from "next/link";
import { hsbaAuditHref } from "@/lib/hsba-audit-routes";
import { INTERNAL_AUDIT_TYPE_LABEL, type InternalAuditType } from "@/lib/internal-audit-types";

export type HsbaTodayData = {
  monthAudits: number;
  monthRecords: number;
  monthPassRate: number | null;
  myFindings: number;
  openFindings: number;
  recurringFindings: number;
  reviewNeeded: { id: string; name: string; auditType: InternalAuditType }[];
  topDepartments: { name: string; count: number }[];
  recent: { id: string; recordReference: string; departmentName: string; auditType: InternalAuditType; overallResult: string; auditedAt: string }[];
};

const RESULT_LABEL: Record<string, { text: string; tone: string }> = {
  PASS: { text: "Đạt", tone: "success" },
  PARTIAL: { text: "Một phần", tone: "warning" },
  FAIL: { text: "Không đạt", tone: "danger" },
  PENDING: { text: "Chờ", tone: "muted" },
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit" }).format(new Date(value));
}

// Màn "Hôm nay": việc cần làm ngay, số liệu tháng và hồ sơ vừa kiểm - mở trang là biết hôm nay làm gì.
export function HsbaTodayPanel({ data, canManage }: { data: HsbaTodayData; canManage: boolean }) {
  const todo: { key: string; tone: string; text: string; href?: string }[] = [];
  if (data.myFindings) todo.push({ key: "mine", tone: "danger", text: `${data.myFindings} lỗi đang giao cho bạn xử lý`, href: hsbaAuditHref("HSBA") });
  if (data.recurringFindings) todo.push({ key: "recur", tone: "warning", text: `${data.recurringFindings} lỗi lặp lại (cùng khoa, cùng tiêu chí)`, href: hsbaAuditHref("HSBA") });
  for (const t of data.reviewNeeded) todo.push({ key: `review-${t.id}`, tone: "warning", text: `Văn bản đã lên bản mới - rà lại bảng kiểm "${t.name}"`, href: hsbaAuditHref(t.auditType, "checklist") });

  return (
    <section className="panel hsba-today">
      <div className="panel-title">
        <div>
          <h2>Hôm nay</h2>
          <p>Việc cần làm, số liệu tháng này và các hồ sơ vừa kiểm.</p>
        </div>
      </div>
      <div className="hsba-today-grid">
        <div className="hsba-today-card">
          <h3>Việc cần làm</h3>
          {todo.length ? (
            <ul className="hsba-today-list">
              {todo.map((item) => (
                <li key={item.key} className={`is-${item.tone}`}>
                  {item.href ? <Link href={item.href}>{item.text}</Link> : item.text}
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Không có việc tồn đọng.{canManage ? " Nhập hồ sơ cần kiểm ở khung bên dưới." : ""}</p>
          )}
          {data.topDepartments.length ? (
            <p className="subline">Khoa nhiều lỗi mở nhất: {data.topDepartments.map((d) => `${d.name} (${d.count})`).join(", ")}</p>
          ) : null}
        </div>
        <div className="hsba-today-card">
          <h3>Tháng này</h3>
          <div className="hsba-today-stats">
            <div><strong>{data.monthRecords}</strong><span>hồ sơ đã kiểm</span></div>
            <div><strong>{data.monthAudits}</strong><span>lượt kiểm tra</span></div>
            <div><strong>{data.monthPassRate === null ? "-" : `${data.monthPassRate}%`}</strong><span>lượt đạt</span></div>
            <div><strong>{data.openFindings}</strong><span>lỗi đang mở</span></div>
          </div>
        </div>
        <div className="hsba-today-card hsba-today-recent">
          <h3>Hồ sơ vừa kiểm</h3>
          {data.recent.length ? (
            <ul className="hsba-today-list">
              {data.recent.map((a) => {
                const result = RESULT_LABEL[a.overallResult] || RESULT_LABEL.PENDING;
                return (
                  <li key={a.id}>
                    <span><strong>{a.recordReference}</strong> · {a.departmentName} · {INTERNAL_AUDIT_TYPE_LABEL[a.auditType]}</span>
                    <span className={`status-badge ${result.tone}`}>{result.text}</span>
                    <span className="muted">{formatDate(a.auditedAt)}</span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="muted">Chưa có lượt kiểm tra nào.</p>
          )}
        </div>
      </div>
    </section>
  );
}
