import { normHeader } from "./technique-sources";
import { csvToRows } from "./xlsx-rows";
import { aliasColumns, findLinesHeader, itemCodeColumns, itemNameColumns, departmentColumns, locateColumns, LINE_ALIASES } from "./bhyt-review-engine";
import { locateXmlColumns } from "./bhyt-xml-standard";

// Đọc file xuất từ HIS ngay trên trình duyệt rồi gửi lên theo từng phần nhỏ: file lớn (hàng chục nghìn dòng) vượt giới hạn 4,5 MB
// của máy chủ nếu gửi nguyên file (lỗi 413 FUNCTION_PAYLOAD_TOO_LARGE). Mọi hàm ở đây thuần (không đụng DOM) để kiểm thử.

/** Giải mã byte của file văn bản: UTF-16 (BOM), UTF-8, rồi Windows-1258/1252 (CSV xuất từ Excel/HIS cũ không phải UTF-8). */
export function decodeText(buf: ArrayBuffer): string {
  const b = new Uint8Array(buf);
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder("utf-16le").decode(b.subarray(2));
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder("utf-16be").decode(b.subarray(2));
  try { return new TextDecoder("utf-8", { fatal: true }).decode(b); } catch { /* không phải UTF-8 */ }
  for (const label of ["windows-1258", "windows-1252"]) { try { return new TextDecoder(label).decode(b); } catch { /* thử bảng mã kế tiếp */ } }
  return new TextDecoder("utf-8").decode(b);
}

/** Dấu phân cách CSV: HIS Việt Nam thường xuất ";" hoặc Tab (Excel vùng Việt Nam dùng ";") chứ không chỉ ",". */
export function detectDelimiter(text: string): string {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim()).slice(0, 8);
  let best = ",", bestScore = 0;
  for (const d of [",", ";", "\t", "|"]) {
    const counts = lines.map((l) => l.split(d).length - 1);
    const min = Math.min(...counts, Infinity);
    if (!Number.isFinite(min)) continue;
    const score = min > 0 ? min * 1000 + counts.reduce((a, c) => a + c, 0) : 0;
    if (score > bestScore) { best = d; bestScore = score; }
  }
  return best;
}

export function readCsvRows(buf: ArrayBuffer): unknown[][] {
  const text = decodeText(buf);
  return csvToRows(text, true, detectDelimiter(text)) as unknown[][];
}

/** Workbook nhiều sheet: chọn sheet có bảng dòng dịch vụ (nhiều cột nhận dạng nhất), không mặc định sheet đầu. */
export function pickLinesSheet(sheets: { sheet?: string; data: unknown[][] }[]): unknown[][] {
  let best: unknown[][] = sheets[0]?.data ?? [], score = -1;
  for (const s of sheets) {
    const h = findLinesHeader(s.data);
    const sc = Object.keys(locateColumns(s.data[h] ?? [])).length;
    if (sc > score) { best = s.data; score = sc; }
  }
  return best;
}

/** Chia thành các phần (mỗi phần lặp lại dòng tiêu đề), KHÔNG cắt ngang một ca: các quy tắc theo ca/ngày cần đủ dòng của ca. */
export function chunkRows(rows: unknown[][], opts: { maxRows?: number; maxBytes?: number } = {}): unknown[][][] {
  const maxRows = opts.maxRows ?? 4000, maxBytes = opts.maxBytes ?? 2_500_000;
  const h = findLinesHeader(rows);
  const header = rows.slice(0, h + 1);
  const cols = locateColumns(rows[h] ?? []);
  // Có mã người bệnh: gom mọi lượt của cùng một người vào một lô (để dò khoảng cách giữa các lần khám); không thì gom theo ca.
  const caseIdx = cols.patient_code ?? cols.case_ref;
  const refIdx = cols.case_ref;
  const chunks: unknown[][][] = [];
  let cur: unknown[][] = [], bytes = 0;
  const caseOf = (r: unknown[]) => (caseIdx === undefined ? "" : String(r?.[caseIdx] ?? "").trim());
  let body = rows.slice(h + 1);
  if (cols.patient_code !== undefined) body = body.map((r, i) => ({ r, i, k: caseOf(r ?? []) })).sort((a, b) => (a.k < b.k ? -1 : a.k > b.k ? 1 : a.i - b.i)).map((x) => x.r);
  for (const r of body) {
    if (!r || !r.some((c) => String(c ?? "").trim())) continue;
    const size = JSON.stringify(r).length;
    const prev = cur[cur.length - 1];
    const overflow = cur.length >= maxRows || bytes + size > maxBytes;
    const hardOverflow = cur.length >= maxRows * 3 || bytes + size > maxBytes * 2; // một ca quá lớn: buộc phải cắt
    // Cắt cứng (một người bệnh quá lớn) vẫn không được cắt ngang MỘT CA (MA_LK): chỉ cắt ở ranh giới ca.
    const sameRef = !!prev && refIdx !== undefined && String(prev[refIdx] ?? "").trim() === String(r[refIdx] ?? "").trim();
    if (cur.length && ((overflow && (!prev || caseOf(prev) !== caseOf(r))) || (hardOverflow && !sameRef))) { chunks.push([...header, ...cur]); cur = []; bytes = 0; }
    cur.push(r); bytes += size;
  }
  if (cur.length) chunks.push([...header, ...cur]);
  return chunks;
}

/** Bỏ các cột mà bộ quy tắc không đọc (file XML3 của BHXH có ~107 cột, chỉ ~20 cột được dùng): payload gửi lên nhỏ hơn nhiều lần nên ít phần hơn, tải lên nhanh hơn. Giữ nguyên mọi cột nhận diện được (dòng dịch vụ, mã, chuẩn XML), nên kết quả rà soát không đổi. */
export function pruneUnusedColumns(rows: unknown[][]): unknown[][] {
  const h = findLinesHeader(rows);
  const header = rows[h] ?? [];
  const keep = new Set<number>([...Object.values(locateColumns(header)), ...itemCodeColumns(header), ...departmentColumns(header), ...itemNameColumns(header), ...aliasColumns(header, LINE_ALIASES.performing_staff), ...aliasColumns(header, LINE_ALIASES.ordering_staff), ...Object.values(locateXmlColumns(header))].filter((i): i is number => typeof i === "number"));
  if (!keep.size || keep.size >= header.length) return rows;
  const idx = [...keep].sort((a, b) => a - b);
  return rows.map((r) => (r ? idx.map((i) => r[i] ?? null) : r));
}

/** Trình duyệt: đọc .xlsx/.csv thành dòng ô. */
export async function readHisFile(file: File): Promise<unknown[][]> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".csv") || name.endsWith(".txt") || name.endsWith(".tsv")) return readCsvRows(await file.arrayBuffer());
  if (!name.endsWith(".xlsx")) throw new Error("Chỉ đọc được file .xlsx hoặc .csv (file .xls cũ: mở bằng Excel rồi Lưu thành .xlsx).");
  const { default: readXlsxFile } = await import("read-excel-file/browser");
  const sheets = (await readXlsxFile(file)) as unknown as { sheet: string; data: unknown[][] }[];
  return pickLinesSheet(sheets);
}

/** Cắt các cột trống ở cuối (sheet xuất từ công cụ có thể khai báo hàng chục nghìn cột). */
export function trimTrailingEmptyCols(rows: unknown[][]): unknown[][] {
  let width = 0;
  for (const r of rows) { for (let i = (r?.length ?? 0) - 1; i >= width; i--) { if (String(r[i] ?? "").trim()) { width = i + 1; break; } } }
  return rows.map((r) => (r ?? []).slice(0, width));
}

/** Trình duyệt: đọc mọi sheet (mỗi sheet là một chuyên đề) — dùng cho file BHXH nêu sai sót cần giải trình. */
export async function readHisSheets(file: File): Promise<{ sheet: string; rows: unknown[][] }[]> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".csv") || name.endsWith(".txt") || name.endsWith(".tsv")) return [{ sheet: file.name.replace(/\.[^.]+$/, ""), rows: trimTrailingEmptyCols(readCsvRows(await file.arrayBuffer())) }];
  if (!name.endsWith(".xlsx")) throw new Error("Chỉ đọc được file .xlsx hoặc .csv (file .xls cũ: mở bằng Excel rồi Lưu thành .xlsx).");
  const { default: readXlsxFile } = await import("read-excel-file/browser");
  const sheets = (await readXlsxFile(file)) as unknown as { sheet: string; data: unknown[][] }[];
  return sheets.map((s) => ({ sheet: s.sheet, rows: trimTrailingEmptyCols(s.data) })).filter((s) => s.rows.length > 1);
}

const IDENTIFIER_HEADERS = new Set(["ho ten", "ma the", "dia chi", "so cccd", "cccd", "ma so bhxh", "dien thoai", "sdt", "ho ten cha me", "ma the tam", "gt the tu", "gt the den"]);
/** Xóa nội dung các cột định danh người bệnh (họ tên, số thẻ, địa chỉ…; GIỮ cột ngày sinh để quy tắc theo tuổi tự tính tuổi) ngay trên trình duyệt: không gửi lên máy chủ. */
export function redactIdentifiers(rows: unknown[][]): unknown[][] {
  const h = findLinesHeader(rows);
  const drop = new Set<number>();
  (rows[h] ?? []).forEach((c, i) => { if (IDENTIFIER_HEADERS.has(normHeader(String(c ?? "")))) drop.add(i); });
  if (!drop.size) return rows;
  return rows.map((r, ri) => (ri <= h ? r : (r ?? []).map((c, i) => (drop.has(i) ? "" : c))));
}
