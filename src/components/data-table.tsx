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
}: {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  pageSize?: number;
  exportName?: string;
  emptyText?: string;
}) {
  const [limit, setLimit] = useState(pageSize);
  useEffect(() => { setLimit(pageSize); }, [rows, pageSize]);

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
            {rows.slice(0, limit).map((row, i) => (
              <tr key={rowKey(row)}>
                <td className="dt-stt" data-stt="1">{i + 1}</td>
                {columns.map((c) => <td key={c.key} className={c.kind ? `dt-${c.kind}` : undefined}>{c.render(row)}</td>)}
              </tr>
            ))}
            {!rows.length ? <tr><td colSpan={columns.length + 1} data-stt-span=""><div className="empty-state">{emptyText}</div></td></tr> : null}
          </tbody>
        </table>
      </div>
      {rows.length > limit ? (
        <div className="dt-more">
          <span className="muted">Hiển thị {limit}/{rows.length} dòng</span>
          <button type="button" className="button secondary small" onClick={() => setLimit((n) => n + pageSize * 2)}>Xem thêm</button>
        </div>
      ) : null}
    </div>
  );
}
