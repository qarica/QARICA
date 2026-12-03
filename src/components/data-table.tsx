"use client";

import { useEffect, useState, type ReactNode } from "react";
import { downloadXlsx } from "@/lib/xlsx-browser";
import type { XlsxCell } from "@/lib/xlsx-rows";

/**
 * Bảng dùng chung: STT, cột mã nhỏ gọn, cột tiêu đề rộng, "Xem thêm" thay cho cuộn dài, xuất Excel (.xlsx).
 * Quy ước cột: kind "code" = mã (nhỏ, không bẻ dòng), "title" = tiêu đề (ưu tiên bề rộng), "num" = số (căn phải),
 * không khai báo = chữ thường. Chỉ trình bày; không đổi dữ liệu/quyền.
 */
export type DataTableColumn<T> = {
  key: string;
  label: string;
  kind?: "code" | "title" | "num";
  render: (row: T) => ReactNode;
  /** Giá trị khi xuất Excel; mặc định không xuất cột này nếu bỏ trống. */
  exportValue?: (row: T) => XlsxCell;
};

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  pageSize = 50,
  exportName,
  emptyText = "Chưa có dữ liệu.",
  pagination = "more",
}: {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  pageSize?: number;
  exportName?: string;
  emptyText?: string;
  /** "more" = nút Xem thêm (mặc định); "pages" = phân trang theo số trang như các danh sách module khác. */
  pagination?: "more" | "pages";
}) {
  const [limit, setLimit] = useState(pageSize);
  const [page, setPage] = useState(1);
  // Đặt lại về trang đầu khi tập dòng đổi (lọc/tìm). Dùng "chữ ký" (số dòng + khoá dòng đầu/cuối) thay vì
  // định danh mảng, để bên gọi không memo hoá mảng vẫn không bị nhảy về trang 1 mỗi lần render.
  const signature = `${rows.length}:${rows.length ? rowKey(rows[0]) : ""}:${rows.length ? rowKey(rows[rows.length - 1]) : ""}`;
  useEffect(() => { setLimit(pageSize); setPage(1); }, [signature, pageSize]);
  const byPages = pagination === "pages";
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visibleRows = byPages ? rows.slice((currentPage - 1) * pageSize, currentPage * pageSize) : rows.slice(0, limit);
  const rowOffset = byPages ? (currentPage - 1) * pageSize : 0;

  const exportable = columns.filter((c) => c.exportValue);
  function exportExcel() {
    if (!exportName || !exportable.length || !rows.length) return;
    const data: XlsxCell[][] = [["STT", ...exportable.map((c) => c.label)], ...rows.map((r, i) => [i + 1, ...exportable.map((c) => c.exportValue!(r))])];
    void downloadXlsx(exportName, data, "Dữ liệu", true);
  }

  return (
    <div className="dt-root">
      <style>{`
        .workspace-app .dt-root .dt-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin:0 0 8px;font-size:13px;color:#64748b}
        .workspace-app .dt-root table.dt-table :is(th,td).dt-stt{width:56px;white-space:nowrap;text-align:center}
        .workspace-app .dt-root table.dt-table :is(th,td).dt-code{width:1%;white-space:nowrap;font-size:12px;font-weight:500}
        .workspace-app .dt-root table.dt-table td.dt-title{min-width:240px}
        .workspace-app .dt-root table.dt-table :is(th,td).dt-num{text-align:right;white-space:nowrap}
        .workspace-app .dt-root .dt-more{display:flex;justify-content:center;align-items:center;gap:12px;padding:12px 0}
        @media(max-width:900px){.workspace-app .dt-root table.dt-table td.dt-title{min-width:0}}
      `}</style>
      {exportName && exportable.length ? (
        <div className="dt-bar">
          <span>{rows.length} dòng</span>
          <button type="button" className="button secondary small" disabled={!rows.length} onClick={exportExcel}>Xuất Excel</button>
        </div>
      ) : null}
      <div className="table-wrap">
        <table className="dt-table">
          <thead>
            <tr>
              <th className="dt-stt" data-stt="1">STT</th>
              {columns.map((c) => <th key={c.key} className={c.kind ? `dt-${c.kind}` : undefined}>{c.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row, i) => (
              <tr key={rowKey(row)}>
                <td className="dt-stt" data-stt="1">{rowOffset + i + 1}</td>
                {columns.map((c) => <td key={c.key} data-label={c.label || undefined} className={c.kind ? `dt-${c.kind}` : undefined}>{c.render(row)}</td>)}
              </tr>
            ))}
            {!rows.length ? <tr><td colSpan={columns.length + 1} data-stt-span=""><div className="empty-state">{emptyText}</div></td></tr> : null}
          </tbody>
        </table>
      </div>
      {byPages && rows.length ? (
        <div className="module-pagination">
          <span>Hiển thị {(currentPage - 1) * pageSize + 1}-{Math.min(currentPage * pageSize, rows.length)} của {rows.length} bản ghi</span>
          <div className="module-pagination-pages">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pn) => (
              <button type="button" key={pn} className={`button small ${pn === currentPage ? "primary" : "secondary"}`} onClick={() => setPage(pn)}>{pn}</button>
            ))}
          </div>
        </div>
      ) : null}
      {!byPages && rows.length > limit ? (
        <div className="dt-more">
          <span className="muted">Hiển thị {limit}/{rows.length} dòng</span>
          <button type="button" className="button secondary small" onClick={() => setLimit((n) => n + pageSize * 2)}>Xem thêm</button>
        </div>
      ) : null}
    </div>
  );
}
