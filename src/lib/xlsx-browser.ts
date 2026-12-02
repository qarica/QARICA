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
