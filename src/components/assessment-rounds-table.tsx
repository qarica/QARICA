"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { DataTable } from "@/components/data-table";
import { Icon } from "@/components/icon";
import { StatusBadge } from "@/components/status-badge";
import { formatDate } from "@/lib/format";

export type AssessmentRoundRow = {
  id: string;
  route: string;
  code: string;
  title: string;
  roundType: string;
  department: string;
  startDate: string | null;
  deadline: string | null;
  status: string;
  resultLabel: string;
  resultTone: "green" | "red" | "amber" | "slate";
};

const PAGE_SIZE = 10;

function ResultBadge({ label, tone }: { label: string; tone: AssessmentRoundRow["resultTone"] }) {
  return <span className={`av2-result-badge ${tone}`}>{label}</span>;
}

export function AssessmentRoundsTable({ rows }: { rows: AssessmentRoundRow[] }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("ALL");
  const [roundType, setRoundType] = useState("ALL");
  const [department, setDepartment] = useState("ALL");

  const statusOptions = useMemo(() => Array.from(new Set(rows.map((r) => r.status))).sort(), [rows]);
  const roundTypeOptions = useMemo(() => Array.from(new Set(rows.map((r) => r.roundType).filter(Boolean))).sort(), [rows]);
  const departmentOptions = useMemo(() => Array.from(new Set(rows.map((r) => r.department).filter(Boolean))).sort(), [rows]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter((r) =>
      (!needle || `${r.code} ${r.title} ${r.department}`.toLowerCase().includes(needle)) &&
      (status === "ALL" || r.status === status) &&
      (roundType === "ALL" || r.roundType === roundType) &&
      (department === "ALL" || r.department === department)
    );
  }, [rows, q, status, roundType, department]);



  return <section className="panel module-list-panel av2-rounds-panel" id="assessment-rounds">
    <div className="av2-head"><h2>Danh sách đợt đánh giá</h2><p>Toàn bộ đợt tự đánh giá trong năm, lọc theo trạng thái/loại đợt/đơn vị và tìm theo mã, tên hoặc đơn vị phụ trách.</p></div>
    <div className="av2-rounds-toolbar">
      <input value={q} onChange={(e) => { setQ(e.target.value); }} placeholder="Tìm mã, tên đợt đánh giá, đơn vị..." />
      <select value={status} onChange={(e) => { setStatus(e.target.value); }}>
        <option value="ALL">Tất cả trạng thái</option>
        {statusOptions.map((s) => <option value={s} key={s}>{s}</option>)}
      </select>
      <select value={roundType} onChange={(e) => { setRoundType(e.target.value); }}>
        <option value="ALL">Tất cả loại đánh giá</option>
        {roundTypeOptions.map((s) => <option value={s} key={s}>{s}</option>)}
      </select>
      <select value={department} onChange={(e) => { setDepartment(e.target.value); }}>
        <option value="ALL">Tất cả đơn vị</option>
        {departmentOptions.map((s) => <option value={s} key={s}>{s}</option>)}
      </select>
    </div>
    <div className="module-list-summary"><strong>{filtered.length}</strong> / {rows.length} đợt đánh giá</div>
    <DataTable
      rows={filtered}
      rowKey={(r) => r.id}
      pageSize={PAGE_SIZE}
      pagination="pages"
      emptyText="Không có đợt đánh giá phù hợp."
      columns={[
        { key: "code", label: "Mã đợt", kind: "code", render: (r) => <span className="record-code-pill">{r.code}</span> },
        { key: "title", label: "Tên đợt đánh giá", kind: "title", render: (r) => <Link className="record-title-link" href={r.route}>{r.title}</Link> },
        { key: "type", label: "Loại đánh giá", render: (r) => r.roundType || "-" },
        { key: "dept", label: "Đơn vị", render: (r) => r.department },
        { key: "time", label: "Thời gian", render: (r) => <>{r.startDate ? formatDate(r.startDate) : "-"}{r.deadline ? ` - ${formatDate(r.deadline)}` : ""}</> },
        { key: "status", label: "Trạng thái", render: (r) => <StatusBadge status={r.status} /> },
        { key: "result", label: "Kết quả", render: (r) => <ResultBadge label={r.resultLabel} tone={r.resultTone} /> },
        { key: "act", label: "Thao tác", render: (r) => <Link className="umc-detail-btn av2-round-view" href={r.route} title="Xem chi tiết">Chi tiết <span aria-hidden="true">▾</span></Link> },
      ]}
    />
  </section>;
}
