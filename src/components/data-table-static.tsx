import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { DATA_TABLE_CSS, type DataTableColumn, type DataTableServerPage } from "./data-table-shared";

/**
 * Bản dành cho trang server (không hook, không xuất Excel/sắp xếp client): cùng markup STT/cột mã/cột tiêu đề,
 * dòng mở rộng, dòng tổng và phân trang phía server như DataTable. Chỉ trình bày; không đổi dữ liệu/quyền.
 */
export function StaticDataTable<T>({
  columns,
  rows,
  rowKey,
  emptyText = "Chưa có dữ liệu.",
  footer,
  expandedRow,
  serverPage,
  rowClassName,
  paginationNote,
}: {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  emptyText?: string;
  footer?: ReactNode;
  expandedRow?: (row: T) => ReactNode | null;
  serverPage?: DataTableServerPage;
  rowClassName?: (row: T) => string | undefined;
  /** Ghi chú nối sau số bản ghi ở thanh phân trang (ví dụ "(tối đa 300 gần nhất)"). */
  paginationNote?: string;
}) {
  const offset = serverPage ? (serverPage.page - 1) * serverPage.pageSize : 0;
  const pages = serverPage ? Math.max(1, Math.ceil(serverPage.total / serverPage.pageSize)) : 0;
  return (
    <div className="dt-root">
      <style>{DATA_TABLE_CSS}</style>
      {serverPage && serverPage.total > 0 ? <p className="result-count" role="status"><strong>{serverPage.total.toLocaleString("vi-VN")}</strong> kết quả{paginationNote ? ` ${paginationNote}` : ""}</p> : null}
      <div className="table-wrap">
        <table className="dt-table">
          <thead>
            <tr>
              <th className="dt-stt" data-stt="1">STT</th>
              {columns.map((c) => <th key={c.key} className={c.kind ? `dt-${c.kind}` : undefined}>{c.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => {
              const extra = expandedRow ? expandedRow(row) : null;
              return (
                <Fragment key={rowKey(row)}>
                  <tr className={rowClassName?.(row)}>
                    <td className="dt-stt" data-stt="1" data-label="STT">{offset + i + 1}</td>
                    {columns.map((c) => <td key={c.key} data-label={c.label || undefined} className={c.kind ? `dt-${c.kind}` : undefined}>{c.render(row)}</td>)}
                  </tr>
                  {extra ? <tr className="dt-expanded"><td colSpan={columns.length + 1} data-stt-span="">{extra}</td></tr> : null}
                </Fragment>
              );
            })}
            {!rows.length ? <tr><td colSpan={columns.length + 1} data-stt-span=""><div className="empty-state">{emptyText}</div></td></tr> : null}
          </tbody>
          {footer ? <tfoot>{footer}</tfoot> : null}
        </table>
      </div>
      {serverPage && serverPage.total > 0 ? (
        <div className="module-pagination">
          <span>Hiển thị {offset + 1}-{offset + rows.length} của {serverPage.total} bản ghi{paginationNote ? ` ${paginationNote}` : ""}</span>
          <div className="module-pagination-pages">
            {Array.from({ length: pages }, (_, i) => i + 1).map((pn) => (
              <Link key={pn} href={serverPage.hrefBuilder(pn)} className={`button small ${pn === serverPage.page ? "primary" : "secondary"}`} aria-current={pn === serverPage.page ? "page" : undefined}>{pn}</Link>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
