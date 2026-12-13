import { normHeader } from "./technique-sources";
import { csvToRows } from "./xlsx-rows";
import { aliasColumns, findLinesHeader, itemCodeColumns, itemNameColumns, departmentColumns, limitMatches, locateColumns, LINE_ALIASES, SRC_ROW_HEADER, type ReviewLimit } from "./bhyt-review-engine";
import type { CrossFamily } from "./bhyt-coverage";
import { maNhomKind } from "./bhyt-ma-nhom";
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

/**
 * Tập dòng cần cho các quy tắc LIÊN NGƯỜI BỆNH (giường ghép/công suất giường, nhân sự trùng giờ, công suất khám): dòng có người thực hiện/chỉ định,
 * dòng thuộc nhóm giường/khám theo MA_NHOM, dòng có mã giường hoặc tên chứa "giường"/"khám". Chọn dư còn hơn thiếu: quy tắc phía máy chủ tự quyết định.
 * Trả null nếu tập quá lớn để gửi trong MỘT lần (khi đó phải báo rõ là chưa đánh giá toàn file).
 */
export function selectCrossRows(allRows: unknown[][][], maxBytes = 3_500_000): unknown[][] | null {
  const first = allRows.find((c) => c.length);
  if (!first) return null;
  const h = findLinesHeader(first); const header = first.slice(0, h + 1);
  const hdr = first[h] ?? []; const cols = locateColumns(hdr);
  const staff = [...aliasColumns(hdr, LINE_ALIASES.performing_staff), ...aliasColumns(hdr, LINE_ALIASES.ordering_staff)];
  const names = itemNameColumns(hdr);
  const out: unknown[][] = []; let bytes = 0;
  for (const c of allRows) for (const r of c.slice(findLinesHeader(c) + 1)) {
    if (!r) continue;
    const g = cols.group_code === undefined ? "" : maNhomKind(r[cols.group_code]);
    const bedish = g === "BED" || g === "EXAM" || (cols.bed_code !== undefined && String(r[cols.bed_code] ?? "").trim() !== "") || names.some((i) => /giuong|kham/.test(normHeader(String(r[i] ?? ""))));
    const hasStaff = staff.some((i) => String(r[i] ?? "").trim() !== "");
    if (!bedish && !hasStaff) continue;
    bytes += JSON.stringify(r).length; if (bytes > maxBytes) return null;
    out.push(r);
  }
  return [...header, ...out];
}

export type CrossRequest = { family: CrossFamily; rows: unknown[][] };
/**
 * Dựng các lượt gọi "liên người bệnh" theo từng họ quy tắc, mỗi lượt có dòng tiêu đề + các nhóm dòng ĐỘC LẬP về mặt nghiệp vụ nên kết quả không phụ thuộc
 * cách chia lô hay thứ tự dòng:
 *  - staff: chia theo người thực hiện (không giới hạn tổng kích thước; mỗi lượt ≤ maxBytes; một người có quá nhiều dòng để gửi trong một lượt → ghi "skipped").
 *  - bedexam: toàn bộ dòng giường/khám (một lượt; quá lớn → skipped, KHÔNG gửi thiếu).
 *  - limit: dòng khớp giới hạn TOÀN VIỆN (facilityLimits) — một lượt.
 * `skipped` liệt kê họ không gửi đủ để máy chủ ghi INSUFFICIENT_DATA rõ ràng (không bỏ qua âm thầm).
 */
export function buildCrossRequests(allRows: unknown[][][], opts: { facilityLimits?: ReviewLimit[]; maxBytes?: number } = {}): { requests: CrossRequest[]; skipped: { family: CrossFamily; reason: string }[] } {
  const maxBytes = opts.maxBytes ?? 3_500_000;
  const first = allRows.find((c) => c.length);
  if (!first) return { requests: [], skipped: [] };
  const h = findLinesHeader(first); const header = first.slice(0, h + 1);
  const hdr = first[h] ?? []; const cols = locateColumns(hdr);
  const perf = aliasColumns(hdr, LINE_ALIASES.performing_staff);
  const staff = [...perf, ...aliasColumns(hdr, LINE_ALIASES.ordering_staff)];
  const names = itemNameColumns(hdr); const codeCols = itemCodeColumns(hdr);
  const cell = (r: unknown[], idx: number[]) => { for (const i of idx) { const v = String(r[i] ?? "").trim(); if (v) return v; } return ""; };
  const limits = opts.facilityLimits ?? [];
  const bed: unknown[][] = []; const lim: unknown[][] = []; const byStaff = new Map<string, unknown[][]>();
  for (const c of allRows) for (const r of c.slice(findLinesHeader(c) + 1)) {
    if (!r) continue;
    const g = cols.group_code === undefined ? "" : maNhomKind(r[cols.group_code]);
    const bedish = g === "BED" || g === "EXAM" || (cols.bed_code !== undefined && String(r[cols.bed_code] ?? "").trim() !== "") || names.some((i) => /giuong|kham/.test(normHeader(String(r[i] ?? ""))));
    if (bedish) bed.push(r);
    if (limits.length) { const line = { item_code: cell(r, codeCols), item_name: cell(r, names) || null }; if (line.item_code && limits.some((l) => limitMatches(l, line))) lim.push(r); }
    const p = cell(r, perf).toLowerCase();
    if (p && staff.length) byStaff.set(p, [...(byStaff.get(p) ?? []), r]);
  }
  const requests: CrossRequest[] = []; const skipped: { family: CrossFamily; reason: string }[] = [];
  const size = (rows: unknown[][]) => rows.reduce((n, r) => n + JSON.stringify(r).length, 0);
  const single = (family: CrossFamily, rows: unknown[][], what: string) => {
    if (!rows.length) return;
    if (size(rows) > maxBytes) skipped.push({ family, reason: `${what} vượt ${Math.round(maxBytes / 1_000_000)} MB, không gửi đủ trong một lượt` });
    else requests.push({ family, rows: [...header, ...rows] });
  };
  single("bedexam", bed, "Dòng giường/công khám");
  single("limit", lim, "Dòng thuộc giới hạn toàn viện");
  // staff: gom các nhóm theo người vào lượt ≤ maxBytes
  let cur: unknown[][] = []; let curBytes = 0;
  const flush = () => { if (cur.length) requests.push({ family: "staff", rows: [...header, ...cur] }); cur = []; curBytes = 0; };
  for (const [, rows] of [...byStaff].sort((a, b) => a[0].localeCompare(b[0]))) {
    const b = size(rows);
    if (b > maxBytes) { skipped.push({ family: "staff", reason: "Một người thực hiện có quá nhiều dòng để gửi trong một lượt" }); continue; }
    if (curBytes + b > maxBytes) flush();
    cur.push(...rows); curBytes += b;
  }
  flush();
  return { requests, skipped };
}

/** Bỏ các cột mà bộ quy tắc không đọc (file XML3 của BHXH có ~107 cột, chỉ ~20 cột được dùng): payload gửi lên nhỏ hơn nhiều lần nên ít phần hơn, tải lên nhanh hơn. Giữ nguyên mọi cột nhận diện được (dòng dịch vụ, mã, chuẩn XML), nên kết quả rà soát không đổi. */
export function pruneUnusedColumns(rows: unknown[][]): unknown[][] {
  const h = findLinesHeader(rows);
  const header = rows[h] ?? [];
  const srcIdx = header.findIndex((c) => String(c ?? "").trim() === SRC_ROW_HEADER);
  const keep = new Set<number>([...(srcIdx >= 0 ? [srcIdx] : []), ...Object.values(locateColumns(header)), ...itemCodeColumns(header), ...departmentColumns(header), ...itemNameColumns(header), ...aliasColumns(header, LINE_ALIASES.performing_staff), ...aliasColumns(header, LINE_ALIASES.ordering_staff), ...Object.values(locateXmlColumns(header))].filter((i): i is number => typeof i === "number"));
  if (!keep.size || keep.size >= header.length) return rows;
  const idx = [...keep].sort((a, b) => a - b);
  return rows.map((r) => (r ? idx.map((i) => r[i] ?? null) : r));
}

/** Gắn số thứ tự dòng GỐC của file vào cột kỹ thuật (trước redact/prune/chia lô) để mỗi dòng chi phí có định danh ổn định, không phụ thuộc cách chia lô. `sheetKey` phân biệt nhiều sheet. */
export function tagSourceRows(rows: unknown[][], sheetKey: string | number = 0): unknown[][] {
  const h = findLinesHeader(rows);
  return rows.map((r, i) => (i < h ? r : i === h ? [...(r ?? []), SRC_ROW_HEADER] : r ? [...r, r.some((c) => String(c ?? "").trim()) ? `${sheetKey}.${i + 1}` : ""] : r));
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
