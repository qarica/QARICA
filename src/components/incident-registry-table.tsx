"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { DataTable } from "@/components/data-table";
import { Icon } from "@/components/icon";
import { StatusBadge } from "@/components/status-badge";
import { formatDate } from "@/lib/format";

export type IncidentRegistryRow = {
  id: string;
  route: string;
  code: string;
  title: string;
  domainLabel: string;
  department: string;
  occurredAt: string | null;
  status: string;
  harmLabel: string;
  harmTone: "red" | "amber" | "blue" | "slate";
  reporterLabel: string;
  // Gộp từ danh sách "Hồ sơ cần chú ý" cũ: bước cần làm tiếp và cờ sự cố nghiêm trọng (bảng đã xếp theo mức cần chú ý).
  nextStep?: string;
  serious?: boolean;
  kind?: "incident" | "feedback";
};

const PAGE_SIZE = 10;

function HarmBadge({ label, tone }: { label: string; tone: IncidentRegistryRow["harmTone"] }) {
  return <span className={`incident-registry-harm ${tone}`}>{label}</span>;
}

export function IncidentRegistryTable({ rows, title = "Danh sách sự cố & phản ánh", headerExtra, showKind = false, mode = "incident" }: { rows: IncidentRegistryRow[]; title?: string; headerExtra?: React.ReactNode; showKind?: boolean; mode?: "incident" | "feedback" | "mixed" }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("ALL");
  const [domain, setDomain] = useState("ALL");
  const [department, setDepartment] = useState("ALL");

  const statusOptions = useMemo(() => Array.from(new Set(rows.map((r) => r.status))).sort(), [rows]);
  const domainOptions = useMemo(() => Array.from(new Set(rows.map((r) => r.domainLabel).filter(Boolean))).sort(), [rows]);
  const departmentOptions = useMemo(() => Array.from(new Set(rows.map((r) => r.department).filter(Boolean))).sort(), [rows]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter((r) =>
      (!needle || `${r.code} ${r.title} ${r.department}`.toLowerCase().includes(needle)) &&
      (status === "ALL" || r.status === status) &&
      (domain === "ALL" || r.domainLabel === domain) &&
      (department === "ALL" || r.department === department)
    );
  }, [rows, q, status, domain, department]);



  return <section className="panel module-list-panel incident-registry-panel" id="incident-registry">
    <div className="head incident-registry-head"><div><h2>{title}</h2></div>{headerExtra}</div>
    <div className="incident-registry-toolbar">
      <input value={q} onChange={(e) => { setQ(e.target.value); }} placeholder="Tìm mã, tiêu đề, khoa/phòng..." />
      <select value={status} onChange={(e) => { setStatus(e.target.value); }}>
        <option value="ALL">Tất cả trạng thái</option>
        {statusOptions.map((s) => <option value={s} key={s}>{s}</option>)}
      </select>
      <select value={domain} onChange={(e) => { setDomain(e.target.value); }}>
        <option value="ALL">Tất cả lĩnh vực</option>
        {domainOptions.map((s) => <option value={s} key={s}>{s}</option>)}
      </select>
      <select value={department} onChange={(e) => { setDepartment(e.target.value); }}>
        <option value="ALL">Tất cả khoa/phòng</option>
        {departmentOptions.map((s) => <option value={s} key={s}>{s}</option>)}
      </select>
    </div>
    <div className="module-list-summary"><strong>{filtered.length}</strong> / {rows.length} hồ sơ</div>
    <DataTable
      rows={filtered}
      rowKey={(r) => r.id}
      pageSize={PAGE_SIZE}
      pagination="pages"
      emptyText="Không có hồ sơ phù hợp."
      columns={[
        { key: "code", label: "Mã hồ sơ", kind: "code", render: (r) => <span className="record-code-pill">{r.code}</span> },
        ...(showKind ? [{ key: "kind", label: "Loại", render: (r: IncidentRegistryRow) => <span className={`status-badge ${r.kind === "feedback" ? "warning" : "muted"}`}>{r.kind === "feedback" ? "Phản ánh" : "Sự cố"}</span> }] : []),
        ...(mode === "incident" ? [{ key: "domain", label: "Lĩnh vực", render: (r: IncidentRegistryRow) => r.domainLabel || "-" }] : []),
        { key: "title", label: "Tiêu đề", kind: "title", render: (r) => <><Link className="record-title-link" href={r.route}>{r.title}</Link>{r.serious ? <span className="incident-serious-flag">⚠ Nghiêm trọng</span> : null}</> },
        { key: "next", label: "Việc tiếp theo", render: (r) => r.nextStep ? <Link className={`button small ${r.serious ? "danger" : "secondary"}`} href={r.route}>{r.nextStep}</Link> : <span className="empty-inline">-</span> },
        { key: "dept", label: "Khoa/phòng", render: (r) => r.department },
        { key: "date", label: mode === "feedback" ? "Ngày tiếp nhận" : mode === "mixed" ? "Ngày xảy ra / tiếp nhận" : "Ngày xảy ra", render: (r) => r.occurredAt ? formatDate(r.occurredAt) : "-" },
        { key: "status", label: "Trạng thái", render: (r) => <StatusBadge status={r.status} /> },
        ...(mode === "feedback" ? [] : [{ key: "harm", label: mode === "mixed" ? "Mức tổn hại / Loại phản ánh" : "Mức tổn hại", render: (r: IncidentRegistryRow) => <HarmBadge label={r.harmLabel} tone={r.harmTone} /> }]),
        ...(mode === "feedback" ? [{ key: "reporter", label: "Kênh tiếp nhận", render: (r: IncidentRegistryRow) => r.reporterLabel }] : mode === "mixed" ? [] : [{ key: "reporter", label: "Người báo cáo", render: (r: IncidentRegistryRow) => r.reporterLabel }]),
        { key: "act", label: "Thao tác", render: (r) => <Link className="umc-detail-btn incident-registry-view" href={r.route} title="Xem chi tiết">Chi tiết <span aria-hidden="true">▾</span></Link> },
      ]}
    />
  </section>;
}
