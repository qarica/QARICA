import writeXlsxFile from "write-excel-file/browser";
import { buildSheet, toXlsxName, type XlsxRows } from "./xlsx-rows";

/** Tải file .xlsx thật xuống từ trình duyệt. */
export async function downloadXlsx(filename: string, rows: XlsxRows, sheetName = "Dữ liệu", header = true): Promise<void> {
  const blob = await writeXlsxFile([buildSheet(rows, sheetName, header)]).toBlob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = toXlsxName(filename);
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

/** Tải file .xlsx nhiều sheet (mỗi sheet có dòng tiêu đề). */
export async function downloadXlsxSheets(filename: string, sheets: { name: string; rows: XlsxRows }[]): Promise<void> {
  const blob = await writeXlsxFile(sheets.map((s) => buildSheet(s.rows, s.name, true))).toBlob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = toXlsxName(filename);
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
