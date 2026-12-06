import type { ReactNode } from "react";
import type { XlsxCell } from "@/lib/xlsx-rows";

/** Định nghĩa cột và CSS dùng chung cho DataTable (client) và StaticDataTable (server). Chỉ trình bày. */
export type DataTableColumn<T> = {
  key: string;
  label: string;
  kind?: "code" | "title" | "num" | "icon";
  render: (row: T) => ReactNode;
  /** Giá trị khi xuất Excel; mặc định không xuất cột này nếu bỏ trống. */
  exportValue?: (row: T) => XlsxCell;
  /** Có giá trị này thì tiêu đề cột bấm để sắp xếp (tăng, giảm, bỏ sắp xếp) ở phía client (chỉ DataTable). */
  sortValue?: (row: T) => string | number | null | undefined;
  /** true = không là cột của bảng (DataTable): chỉ dùng cho xuất Excel và phần chi tiết bên gọi tự dựng bằng expandedRow. */
  detail?: boolean;
};

/** Phân trang phía server: `rows` chỉ là các dòng của trang hiện tại; STT tính theo (page-1)*pageSize. */
export type DataTableServerPage = { page: number; pageSize: number; total: number; hrefBuilder: (page: number) => string };

export const DATA_TABLE_CSS = `
  .workspace-app .dt-root .dt-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin:0 0 8px;font-size:13px;color:#64748b}
  .workspace-app .dt-root table.dt-table :is(th,td).dt-stt{width:56px;white-space:nowrap;text-align:center}
  .workspace-app .dt-root table.dt-table :is(th,td).dt-code{width:1%;white-space:nowrap;font-size:12px;font-weight:500}
  .workspace-app .dt-root table.dt-table td.dt-title{min-width:240px}
  .workspace-app .dt-root table.dt-table :is(th,td).dt-icon{width:56px;text-align:center}
  .workspace-app .dt-root table.dt-table :is(th,td).dt-num{text-align:right;white-space:nowrap}
  .workspace-app .dt-root button.dt-sort{background:none;border:0;padding:0;margin:0;font:inherit;color:inherit;cursor:pointer;text-align:left;min-height:0;width:auto;text-transform:inherit;letter-spacing:inherit}
  .workspace-app .dt-root tr.dt-expanded>td{background:#f8fafc;text-align:left}
  .workspace-app .dt-root .dt-more{display:flex;justify-content:center;align-items:center;gap:12px;padding:12px 0}
  @media(max-width:900px){.workspace-app .dt-root table.dt-table td.dt-title{min-width:0}}
`;
