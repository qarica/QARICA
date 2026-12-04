import writeXlsxFile from "write-excel-file/node";
import { buildSheet, toXlsxName, XLSX_MIME, type XlsxRows } from "./xlsx-rows";

/** Phản hồi tải .xlsx thật từ route API (Node). */
export async function xlsxResponse(rows: XlsxRows, filename: string, sheetName = "Dữ liệu", header = true): Promise<Response> {
  const buffer = await writeXlsxFile([buildSheet(rows, sheetName, header)]).toBuffer();
  const name = toXlsxName(filename).replace(/[^A-Za-z0-9._-]+/g, "_");
  return new Response(new Uint8Array(buffer), { headers: { "Content-Type": XLSX_MIME, "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "no-store" } });
}
