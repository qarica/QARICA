import { normHeader } from "./technique-sources";
import { csvToRows } from "./xlsx-rows";
import { CROSS_MAX_ROWS, planCross, type CrossIndexEntry } from "./bhyt-cross-partition";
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

const utf8Encoder = new TextEncoder();
const jsonBytes = (value: unknown) => utf8Encoder.encode(JSON.stringify(value)).byteLength;

/** Chia thành các phần (mỗi phần lặp lại dòng tiêu đề), KHÔNG cắt ngang một ca: các quy tắc theo ca/ngày cần đủ dòng của ca. */
export function chunkRows(rows: unknown[][], opts: { maxRows?: number; maxBytes?: number } = {}): unknown[][][] {
  const maxRows = opts.maxRows ?? 4000, maxBytes = opts.maxBytes ?? 2_500_000;
  const h = findLinesHeader(rows);
  const header = rows.slice(0, h + 1);
  const cols = locateColumns(rows[h] ?? []);
  // Có mã người bệnh: gom mọi lượt của cùng một người vào một lô (để dò khoảng cách giữa các lần khám); không thì gom theo ca.
  const refIdx = cols.case_ref;
  const chunks: unknown[][][] = [];
  // MA_LK có thể xen kẽ, kể cả khi MA_BN chỉ được điền ở dòng đầu.
  // Gom ca trước rồi mới xếp theo người bệnh, giữ thứ tự dòng gốc trong ca.
  const groups = new Map<string | number, { patient: string; rows: unknown[][] }>();
  for (let i = h + 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || !r.some((c) => String(c ?? "").trim())) continue;
    const ref = refIdx === undefined ? "" : String(r[refIdx] ?? "").trim();
    const patient = cols.patient_code === undefined ? "" : String(r[cols.patient_code] ?? "").trim();
    const key = ref || i;
    let group = groups.get(key);
    if (!group) {
      group = { patient, rows: [] };
      groups.set(key, group);
    }
    if (!group.patient) group.patient = patient;
    group.rows.push(r);
  }
  const headerBytes = jsonBytes(header);
  const rowLimit = crossRowLimit(header);
  const byteLimit = 3_500_000;
  let cur: unknown[][] = [], bytes = headerBytes, previous = "";
  const ordered = Array.from(groups.values());
  if (cols.patient_code !== undefined) ordered.sort((a, b) => a.patient < b.patient ? -1 : a.patient > b.patient ? 1 : 0);
  for (const group of ordered) {
    const size = group.rows.reduce((n, row) => n + jsonBytes(row) + 1, 0);
    if (group.rows.length > rowLimit || headerBytes + size > byteLimit) {
      throw new Error("Một ca vượt giới hạn gửi (" + rowLimit + " dòng hoặc 3,5 MB kể cả tiêu đề). Hãy kiểm tra mã ca và các cột dữ liệu trước khi nhập lại.");
    }
    const samePatient = !!group.patient && previous === group.patient;
    const overflow = cur.length + group.rows.length > maxRows || bytes + size > maxBytes;
    const hardOverflow = cur.length + group.rows.length > Math.min(rowLimit, maxRows * 3) || bytes + size > Math.min(byteLimit, maxBytes * 2);
    if (cur.length && (hardOverflow || (overflow && !samePatient))) {
      chunks.push([...header, ...cur]);
      cur = []; bytes = headerBytes;
    }
    for (const row of group.rows) cur.push(row);
    bytes += size;
    previous = group.patient;
  }
  if (cur.length) chunks.push([...header, ...cur]);
  return chunks;
}

/**
 * Tập dòng cần cho các quy tắc LIÊN NGƯỜI BỆNH (giường ghép/công suất giường, nhân sự trùng giờ, công suất khám): dòng có người thực hiện/chỉ định,
 * dòng thuộc nhóm giường/khám theo MA_NHOM, dòng có mã giường hoặc tên chứa "giường"/"khám". Chọn dư còn hơn thiếu: quy tắc phía máy chủ tự quyết định.
 * Trả null nếu tập quá lớn để gửi trong MỘT lần (khi đó phải báo rõ là chưa đánh giá toàn file).
 */
function crossRowLimit(header: unknown[][]): number { return Math.min(CROSS_MAX_ROWS, CROSS_MAX_ROWS + 20 - header.length); }

export function selectCrossRows(allRows: unknown[][][], maxBytes = 3_500_000): unknown[][] | null {
  const first = allRows.find((c) => c.length);
  if (!first) return null;
  const h = findLinesHeader(first); const header = first.slice(0, h + 1);
  const hdr = first[h] ?? []; const cols = locateColumns(hdr);
  const staff = [...aliasColumns(hdr, LINE_ALIASES.performing_staff), ...aliasColumns(hdr, LINE_ALIASES.ordering_staff)];
  const names = itemNameColumns(hdr);
  const out: unknown[][] = []; let bytes = jsonBytes(header);
  for (const c of allRows) for (const r of c.slice(findLinesHeader(c) + 1)) {
    if (!r) continue;
    const g = cols.group_code === undefined ? "" : maNhomKind(r[cols.group_code]);
    const bedish = g === "BED" || g === "EXAM" || (cols.bed_code !== undefined && String(r[cols.bed_code] ?? "").trim() !== "") || names.some((i) => /giuong|kham/.test(normHeader(String(r[i] ?? ""))));
    const hasStaff = staff.some((i) => String(r[i] ?? "").trim() !== "");
    if (!bedish && !hasStaff) continue;
    bytes += (jsonBytes(r) + 1); if (bytes > maxBytes || out.length + 1 > crossRowLimit(header)) return null;
    out.push(r);
  }
  return [...header, ...out];
}

export type CrossRequest = { family: CrossFamily; rows: unknown[][]; own?: { from: string; to: string } };
/**
 * Lượt gọi "liên người bệnh" theo người thực hiện (họ staff): mỗi nhóm một người độc lập; mỗi lượt ≤ maxBytes; một người quá nhiều dòng → skipped (ghi rõ, không bỏ lặng).
 * Các họ giường/công suất/công khám/hạn mức dùng `buildPartitionRequests` với chỉ mục khóa do máy chủ trả về.
 */
/** Cắt các dòng của MỘT người theo ngày: mỗi phần ≤ maxBytes, mang theo ngày liền trước; null nếu một ngày (cùng ngày liền trước) vẫn quá lớn hoặc không có cột ngày. */
export function splitStaffByDay(rows: unknown[][], dateIdx: number | undefined, maxBytes: number, maxRows = CROSS_MAX_ROWS): unknown[][][] | null {
  if (dateIdx === undefined) return null;
  const sz = (r: unknown[]) => (jsonBytes(r) + 1);
  const byDay = new Map<string, unknown[][]>();
  for (const r of rows) { const raw = String(r[dateIdx] ?? "").trim(); const d = /^\d{8,14}$/.test(raw) ? raw.slice(0, 8) : raw.slice(0, 10); if (!d) return null; const group = byDay.get(d) ?? []; group.push(r); byDay.set(d, group); }
  const days = [...byDay.keys()].sort();
  const parts: unknown[][][] = []; let cur: unknown[][] = []; let bytes = 0; let prevDay: unknown[][] = [];
  for (const d of days) {
    const rs = byDay.get(d)!; const b = rs.reduce((n, r) => n + sz(r), 0);
    const pb = prevDay.reduce((n, r) => n + sz(r), 0);
    if (b + pb > maxBytes || rs.length + prevDay.length > maxRows) return null;
    if (cur.length && (bytes + b > maxBytes || cur.length + rs.length > maxRows)) { parts.push(cur); cur = [...prevDay]; bytes = pb; }
    cur.push(...rs); bytes += b; prevDay = rs;
  }
  if (cur.length) parts.push(cur);
  return parts;
}

export function buildCrossRequests(allRows: unknown[][][], opts: { maxBytes?: number } = {}): { requests: CrossRequest[]; skipped: { family: CrossFamily; reason: string }[] } {
  const first = allRows.find((c) => c.length);
  if (!first) return { requests: [], skipped: [] };
  const h = findLinesHeader(first); const header = first.slice(0, h + 1);
  const maxBytes = (opts.maxBytes ?? 3_500_000) - jsonBytes(header);
  const maxRows = crossRowLimit(header);
  const hdr = first[h] ?? [];
  const cols = locateColumns(hdr);
  const perf = aliasColumns(hdr, LINE_ALIASES.performing_staff);
  const cell = (r: unknown[], idx: number[]) => { for (const i of idx) { const v = String(r[i] ?? "").trim(); if (v) return v; } return ""; };
  const byStaff = new Map<string, unknown[][]>();
  for (const c of allRows) for (const r of c.slice(findLinesHeader(c) + 1)) {
    if (!r) continue;
    const p = cell(r, perf).toLowerCase();
    if (p) { const group = byStaff.get(p) ?? []; group.push(r); byStaff.set(p, group); }
  }
  const requests: CrossRequest[] = []; const skipped: { family: CrossFamily; reason: string }[] = [];
  const size = (rows: unknown[][]) => rows.reduce((n, r) => n + (jsonBytes(r) + 1), 0);
  let cur: unknown[][] = []; let curBytes = 0;
  const flush = () => { if (cur.length) requests.push({ family: "staff", rows: [...header, ...cur] }); cur = []; curBytes = 0; };
  for (const [, rows] of [...byStaff].sort((a, b) => a[0].localeCompare(b[0]))) {
    const b = size(rows);
    if (b > maxBytes || rows.length > maxRows) {
      // Quy tắc theo người thực hiện (trùng giờ/công suất) chỉ so sánh trong cùng ngày hoặc ngày liền kề → cắt theo ngày, mỗi phần mang theo ngày liền trước (phát hiện trùng giữa các phần được khử trùng ở máy chủ).
      const parts = splitStaffByDay(rows, cols.order_date ?? cols.exec_date, maxBytes, maxRows);
      if (!parts) { skipped.push({ family: "staff", reason: "Không thể chia đủ dữ liệu một người thực hiện theo ngày và ngày trước trong giới hạn một lượt" }); continue; }
      flush(); for (const pr of parts) requests.push({ family: "staff", rows: [...header, ...pr] });
      continue;
    }
    if (curBytes + b > maxBytes || cur.length + rows.length > maxRows) flush();
    cur.push(...rows); curBytes += b;
  }
  flush();
  return { requests, skipped };
}

/** Dựng các lượt giường/công suất/công khám/hạn mức từ chỉ mục khóa của máy chủ (`index` gộp từ các lượt local). Dòng thiếu mã dòng gốc không thể ánh xạ → báo skipped. */
export function buildPartitionRequests(allRows: unknown[][][], index: CrossIndexEntry[], opts: { maxBytes?: number } = {}): { requests: CrossRequest[]; skipped: { family: CrossFamily; reason: string }[] } {
  const first = allRows.find((c) => c.length);
  if (!first) return { requests: [], skipped: [] };
  const header = first.slice(0, findLinesHeader(first) + 1);
  const maxBytes = (opts.maxBytes ?? 3_500_000) - jsonBytes(header);
  const maxRows = crossRowLimit(header);
  const bySrc = new Map<string, unknown[]>(); const sizeOf = new Map<string, number>();
  for (const c of allRows) {
    const hh = findLinesHeader(c); const src = (c[hh] ?? []).findIndex((x) => String(x ?? "").trim() === SRC_ROW_HEADER);
    if (src < 0) continue;
    for (const r of c.slice(hh + 1)) { const k = String(r?.[src] ?? "").trim(); if (k) { bySrc.set(k, r); sizeOf.set(k, (jsonBytes(r) + 1)); } }
  }
  const plan = planCross(index, (k) => sizeOf.get(k) ?? 0, maxBytes, maxRows);
  const requests: CrossRequest[] = plan.items.map((it) => ({ family: it.family, own: it.own, rows: [...header, ...it.srcs.map((k) => bySrc.get(k)).filter((r): r is unknown[] => !!r)] }));
  return { requests, skipped: plan.skipped };
}

/** Bỏ các cột mà bộ quy tắc không đọc (file XML3 của BHXH có ~107 cột, chỉ ~20 cột được dùng): payload gửi lên nhỏ hơn nhiều lần nên ít phần hơn, tải lên nhanh hơn. Giữ nguyên mọi cột nhận diện được (dòng dịch vụ, mã, chuẩn XML), nên kết quả rà soát không đổi. */
export function pruneUnusedColumns(rows: unknown[][]): unknown[][] {
  const h = findLinesHeader(rows);
  const header = rows[h] ?? [];
  const srcIdx = header.findIndex((c) => String(c ?? "").trim() === SRC_ROW_HEADER);
  const altIdx = header.flatMap((c, i) => (String(c ?? "").startsWith("__ALT:") ? [i] : []));
  const keep = new Set<number>([...(srcIdx >= 0 ? [srcIdx] : []), ...altIdx, ...Object.values(locateColumns(header)), ...itemCodeColumns(header), ...departmentColumns(header), ...itemNameColumns(header), ...aliasColumns(header, LINE_ALIASES.performing_staff), ...aliasColumns(header, LINE_ALIASES.ordering_staff), ...Object.values(locateXmlColumns(header))].filter((i): i is number => typeof i === "number"));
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

const IDENTIFIER_HEADERS = new Set(["ho ten cha", "ho ten me", "ma cha", "ma me", "nguoi giam ho", "hoten nguoi ht", "ho ten nguoi ht", "so luu tru", "so hoso", "so ho so", "ma yte", "so chuyentuyen", "so chuyen tuyen", "ten bs", "ho ten", "ma the", "dia chi", "so cccd", "cccd", "ma so bhxh", "ma bhxh", "dien thoai", "sdt", "ho ten cha me", "ma the tam", "gt the tu", "gt the den"]);
/** Xóa nội dung các cột định danh người bệnh (họ tên, số thẻ, địa chỉ…; GIỮ cột ngày sinh để quy tắc theo tuổi tự tính tuổi) ngay trên trình duyệt: không gửi lên máy chủ. */
export function redactIdentifiers(rows: unknown[][]): unknown[][] {
  const h = findLinesHeader(rows);
  const drop = new Set<number>();
  (rows[h] ?? []).forEach((c, i) => { if (IDENTIFIER_HEADERS.has(normHeader(String(c ?? "")))) drop.add(i); });
  if (!drop.size) return rows;
  return rows.map((r, ri) => (ri <= h ? r : (r ?? []).map((c, i) => (drop.has(i) ? "" : c))));
}
