"use client";

import Link from "next/link";
import { Fragment, useEffect, useMemo, useState, type ReactNode } from "react";
import { downloadXlsx } from "@/lib/xlsx-browser";
import type { XlsxCell } from "@/lib/xlsx-rows";
import { DATA_TABLE_CSS, type DataTableColumn, type DataTableServerPage } from "./data-table-shared";

/**
 * Bảng dùng chung: STT, cột mã nhỏ gọn, cột tiêu đề rộng, "Xem thêm" thay cho cuộn dài, xuất Excel (.xlsx).
 * Quy ước cột: kind "code" = mã (nhỏ, không bẻ dòng), "title" = tiêu đề (ưu tiên bề rộng), "num" = số (căn phải),
 * "icon" = cột chỉ chứa biểu tượng (hẹp, canh giữa), không khai báo = chữ thường. Chỉ trình bày; không đổi dữ liệu/quyền.
 */
export type { DataTableColumn, DataTableServerPage } from "./data-table-shared";

export function DataTable<T>({
  columns,
  rows: inputRows,
  rowKey,
  pageSize = 50,
  exportName,
  emptyText = "Chưa có dữ liệu.",
  pagination = "more",
  footer,
  expandedRow,
  serverPage,
  rowClassName,
}: {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  pageSize?: number;
  exportName?: string;
  emptyText?: string;
  /** "more" = nút Xem thêm (mặc định); "pages" = phân trang theo số trang như các danh sách module khác. */
  pagination?: "more" | "pages";
  /** Dòng tổng/ghi chú cuối bảng (đưa vào <tfoot>); bên gọi tự dựng <tr><td colSpan=...> (nhớ cộng 1 cột STT). */
  footer?: ReactNode;
  /** Dòng mở rộng dưới một dòng dữ liệu; trả về null nếu dòng đó không mở rộng. Bên gọi giữ trạng thái mở/đóng. */
  expandedRow?: (row: T) => ReactNode | null;
  /** Phân trang phía server (link `hrefBuilder`); khi có, bỏ qua pagination/pageSize nội bộ. */
  serverPage?: DataTableServerPage;
  rowClassName?: (row: T) => string | undefined;
}) {
  const [limit, setLimit] = useState(pageSize);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<{ key: string; dir: "asc" | "desc" } | null>(null);
  const sortedRows = useMemo(() => {
    const col = sort ? columns.find((c) => c.key === sort.key) : null;
    if (!sort || !col?.sortValue) return inputRows;
    const get = col.sortValue;
    const mul = sort.dir === "asc" ? 1 : -1;
    return inputRows
      .map((r, i) => ({ r, i, v: get(r) }))
      .sort((a, b) => {
        const av = a.v, bv = b.v;
        if (av == null || av === "") return bv == null || bv === "" ? a.i - b.i : 1;
        if (bv == null || bv === "") return -1;
        const c = typeof av === "number" && typeof bv === "number" ? av - bv : String(av).localeCompare(String(bv), "vi");
        return c ? c * mul : a.i - b.i;
      })
      .map((x) => x.r);
  }, [inputRows, sort, columns]);
  const rows = sortedRows;
  // Đặt lại về trang đầu khi tập dòng đổi (lọc/tìm). Dùng "chữ ký" (số dòng + khoá dòng đầu/cuối) thay vì
  // định danh mảng, để bên gọi không memo hoá mảng vẫn không bị nhảy về trang 1 mỗi lần render.
  const signature = `${rows.length}:${rows.length ? rowKey(rows[0]) : ""}:${rows.length ? rowKey(rows[rows.length - 1]) : ""}`;
  useEffect(() => { setLimit(pageSize); setPage(1); }, [signature, pageSize]);
  const byPages = !serverPage && pagination === "pages";
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visibleRows = serverPage ? rows : byPages ? rows.slice((currentPage - 1) * pageSize, currentPage * pageSize) : rows.slice(0, limit);
  const rowOffset = serverPage ? (serverPage.page - 1) * serverPage.pageSize : byPages ? (currentPage - 1) * pageSize : 0;
  function toggleSort(key: string) {
    setSort((cur) => (!cur || cur.key !== key ? { key, dir: "asc" } : cur.dir === "asc" ? { key, dir: "desc" } : null));
  }

  const serverPages = serverPage ? Math.max(1, Math.ceil(serverPage.total / serverPage.pageSize)) : 0;
  const exportable = columns.filter((c) => c.exportValue);
  const tableCols = columns.filter((c) => !c.detail);
  function exportExcel() {
    if (!exportName || !exportable.length || !rows.length) return;
    const data: XlsxCell[][] = [["STT", ...exportable.map((c) => c.label)], ...rows.map((r, i) => [i + 1, ...exportable.map((c) => c.exportValue!(r))])];
    void downloadXlsx(exportName, data, "Dữ liệu", true);
  }

  return (
    <div className="dt-root">
      <style>{DATA_TABLE_CSS}</style>
      {exportName && exportable.length ? (
        <div className="dt-bar">
          <span>{serverPage ? serverPage.total : rows.length} dòng</span>
          <button type="button" className="button secondary small" disabled={!rows.length} onClick={exportExcel}>Xuất Excel</button>
        </div>
      ) : null}
      {!(exportName && exportable.length) && (serverPage ? serverPage.total > 0 : (byPages || rows.length > limit) && rows.length > 0) ? <p className="result-count" role="status"><strong>{(serverPage ? serverPage.total : rows.length).toLocaleString("vi-VN")}</strong> kết quả</p> : null}
      <div className="table-wrap">
        <table className="dt-table">
          <thead>
            <tr>
              <th className="dt-stt" data-stt="1">STT</th>
              {tableCols.map((c) => {
                const active = sort?.key === c.key ? sort.dir : null;
                return (
                  <th key={c.key} className={c.kind ? `dt-${c.kind}` : undefined} aria-sort={active ? (active === "asc" ? "ascending" : "descending") : undefined}>
                    {c.sortValue ? <button type="button" className="dt-sort" onClick={() => toggleSort(c.key)} title="Bấm để sắp xếp">{c.label} <span aria-hidden="true">{active === "asc" ? "▲" : active === "desc" ? "▼" : "⇅"}</span></button> : c.label}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row, i) => {
              const extra = expandedRow ? expandedRow(row) : null;
              return (
                <Fragment key={rowKey(row)}>
                  <tr className={rowClassName?.(row)}>
                    <td className="dt-stt" data-stt="1" data-label="STT">{rowOffset + i + 1}</td>
                    {tableCols.map((c) => <td key={c.key} data-label={c.label || undefined} className={c.kind ? `dt-${c.kind}` : undefined}>{c.render(row)}</td>)}
                  </tr>
                  {extra ? <tr className="dt-expanded"><td colSpan={tableCols.length + 1} data-stt-span="">{extra}</td></tr> : null}
                </Fragment>
              );
            })}
            {!rows.length ? <tr><td colSpan={tableCols.length + 1} data-stt-span=""><div className="empty-state">{emptyText}</div></td></tr> : null}
          </tbody>
          {footer ? <tfoot>{footer}</tfoot> : null}
        </table>
      </div>
      {serverPage && serverPage.total > 0 ? (
        <div className="module-pagination">
          <span>Hiển thị {rowOffset + 1}-{rowOffset + visibleRows.length} của {serverPage.total} bản ghi</span>
          <div className="module-pagination-pages">
            {Array.from({ length: serverPages }, (_, i) => i + 1).map((pn) => (
              <Link key={pn} href={serverPage.hrefBuilder(pn)} className={`button small ${pn === serverPage.page ? "primary" : "secondary"}`} aria-current={pn === serverPage.page ? "page" : undefined}>{pn}</Link>
            ))}
          </div>
        </div>
      ) : null}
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
          <button type="button" className="umc-toggle" onClick={() => setLimit((n) => n + pageSize * 2)}>Xem thêm</button>
        </div>
      ) : null}
    </div>
  );
}
