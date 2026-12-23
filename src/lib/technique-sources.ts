// Nguồn đối chiếu danh mục kỹ thuật theo Thông tư 23/2024/TT-BYT: Phụ lục 1 (danh mục cũ), Phụ lục 2 (danh mục mới),
// ánh xạ mã cũ -> mới, và 3 nguồn theo bệnh viện (BYT đã phê duyệt, cổng giám định BHYT, HIS kèm giá).
export const SOURCE_TARGETS = ["PL1", "PL2", "MAPPING", "SHARED_CODES", "BYT_APPROVED", "BHYT_PORTAL", "HIS", "NQ_PRICE", "PRACTICE_SCOPE"] as const;
export type SourceTarget = (typeof SOURCE_TARGETS)[number];
export const SOURCE_TARGET_LABEL: Record<SourceTarget, string> = {
  PL1: "Phụ lục 1 TT23 (danh mục cũ)",
  PL2: "Phụ lục 2 TT23 (danh mục mới)",
  MAPPING: "Ánh xạ mã Phụ lục 1 → Phụ lục 2",
  SHARED_CODES: "Danh mục mã dịch vụ kỹ thuật dùng chung (QĐ 2010/QĐ-BYT)",
  BYT_APPROVED: "Kỹ thuật BYT đã phê duyệt cho bệnh viện",
  BHYT_PORTAL: "Kỹ thuật đã áp cổng giám định BHYT",
  HIS: "Kỹ thuật đã tạo trên HIS (kèm giá)",
  NQ_PRICE: "Bảng giá thanh toán BHYT theo Nghị quyết (Phụ lục III.1)",
  PRACTICE_SCOPE: "Phạm vi hành nghề theo TT 32/2023 (Phụ lục V–XVIII)",
};
export const REFERENCE_TARGETS: SourceTarget[] = ["PL1", "PL2", "MAPPING", "SHARED_CODES", "PRACTICE_SCOPE"];
export const MAX_SOURCE_ROWS = 20000;

export const normHeader = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const text = (v: unknown) => (v instanceof Date ? "" : String(v ?? "").trim());

const ALIASES: Record<string, string[]> = {
  code: ["ma", "ma ky thuat", "ma dich vu", "ma dvkt", "ma dich vu ky thuat", "ma noi bo", "ma his", "code", "ma tt23", "ma phu luc"],
  name: ["ten ky thuat tt23 pl1", "dich vu", "ten dvkt phe duyet", "ten", "ten ky thuat", "ten dich vu", "ten dvkt", "ten dich vu ky thuat", "ten ky thuat tt43 2013", "name"],
  chapter: ["chuong", "ten chuong", "nhom", "chuyen khoa", "nhom ky thuat"],
  technique_class: ["loai", "phan loai", "loai pttt", "loai phau thuat thu thuat", "loai ky thuat"],
  pl1_code: ["ma phu luc 1", "ma pl1", "ma pl 1", "ma cu", "ma ky thuat cu", "pl1"],
  pl2_code: ["ma phu luc 2", "ma pl2", "ma pl 2", "ma moi", "ma ky thuat moi", "pl2"],
  ref_code: ["ma tt23", "ma bhyt", "ma tuong duong", "ma tuong duong tt23", "ma tuong duong con hieu luc", "ma ky thuat tt23", "ma dvkt tt23", "ma phu luc", "ma pl2", "ma pl1", "ma theo tt23"],
  price_bhyt: ["gia bhyt", "gia bao hiem", "gia bao hiem y te", "don gia bhyt", "gia thanh toan bhyt", "gia theo nq pl iii 1 muc a"],
  price_fee: ["don gia con hieu luc", "gia chuan", "gia vien phi", "gia thu vien phi", "gia dich vu", "gia thu", "don gia vien phi", "gia thu phi"],
  decision_ref: ["so quyet dinh", "quyet dinh", "so qd", "so van ban", "so cong van"],
  decision_date: ["ngay quyet dinh", "ngay qd", "ngay phe duyet", "ngay day cong", "ngay ap dung", "ngay hieu luc"],
  department_name: ["khoa", "khoa phong", "ten khoa"],
};

// Danh mục mã dùng chung (QĐ 2010/QĐ-BYT): mã dịch vụ (MA_DICH_VU) nối với mã kỹ thuật Phụ lục 1 TT23 và mã tương đương trên cổng BHYT.
const SHARED_ALIASES: Record<string, string[]> = {
  ma_dich_vu: ["ma dvkt dung chung ma dich vu", "ma dich vu", "ma dung chung"],
  equiv_code: ["ma tuong duong"],
  pl1_code: ["ma ky thuat theo tt23 2024", "ma ky thuat"],
  chapter: ["ten chuong theo tt 23 2024 tt byt"],
  name_tt23: ["ten dich vu ky thuat theo thong tu 23 2024 tt byt", "ten ky thuat theo tt23 2024 tt byt"],
  name_price: ["ten dich vu phe duyet gia"],
  name_tt43: ["ten theo danh muc ky thuat tai thong tu 43 50 21"],
  pttt_class: ["phan loai pttt"],
};

export function parseNumber(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) && v >= 0 ? v : null;
  let s = text(v).replace(/[^\d.,-]/g, "");
  if (!s) return null;
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, "");
  else s = s.replace(",", ".");
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Ngày giờ đầy đủ "YYYY-MM-DDTHH:MM" (giờ treo tường, không đổi múi giờ) hoặc "YYYY-MM-DD" nếu nguồn không có giờ.
 * Nhận: Date, "yyyymmddHHMM" (XML 130/3176/3556), "yyyymmdd", "yyyy-mm-dd[ T]HH:MM[:SS]", "dd/mm/yyyy[ HH:MM[:SS]]". */
export function parseDateTime(v: unknown): string | null {
  if (v instanceof Date && !Number.isNaN(v.getTime())) {
    const iso = v.toISOString();
    return iso.slice(11, 16) === "00:00" ? iso.slice(0, 10) : iso.slice(0, 16);
  }
  const s = text(v);
  const ok = (y: string, mo: string, d: string, h?: string, mi?: string) => {
    const mm = Number(mo), dd = Number(d);
    if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return null;
    const date = `${y}-${mo.padStart(2, "0")}-${d.padStart(2, "0")}`;
    if (h === undefined || mi === undefined) return date;
    if (Number(h) > 23 || Number(mi) > 59) return date;
    return `${date}T${h.padStart(2, "0")}:${mi.padStart(2, "0")}`;
  };
  let m = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(s);
  if (m) return ok(m[1], m[2], m[3], m[4], m[5]);
  m = /^(\d{4})(\d{2})(\d{2})$/.exec(s);
  if (m) return ok(m[1], m[2], m[3]);
  m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?/.exec(s);
  if (m) return ok(m[1], m[2], m[3], m[4], m[5]);
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})(?:[ T]+(\d{1,2}):(\d{2}))?/.exec(s);
  if (m) return ok(m[3], m[2], m[1], m[4], m[5]);
  return null;
}

/** Số phút giữa hai mốc từ parseDateTime (b − a); null nếu thiếu giờ ở một trong hai (chỉ có ngày thì không đủ để tính giờ). */
export function minutesBetween(a: string | null | undefined, b: string | null | undefined): number | null {
  const re = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
  if (!a || !b || !re.test(a) || !re.test(b)) return null;
  return Math.round((Date.parse(`${b}:00Z`) - Date.parse(`${a}:00Z`)) / 60000);
}

export function parseDate(v: unknown): string | null {
  if (v instanceof Date && !Number.isNaN(v.getTime())) return v.toISOString().slice(0, 10);
  const s = text(v);
  const compact = /^(\d{4})(\d{2})(\d{2})(?:\d{4})?$/.exec(s);
  if (compact && Number(compact[2]) >= 1 && Number(compact[2]) <= 12 && Number(compact[3]) >= 1 && Number(compact[3]) <= 31) return `${compact[1]}-${compact[2]}-${compact[3]}`;
  let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  return null;
}

export function findColumns(header: unknown[], fields: string[], aliases: Record<string, string[]> = ALIASES) {
  const h = header.map((c) => normHeader(text(c)));
  const col: Record<string, number> = {};
  for (const f of fields) {
    // Theo thứ tự ưu tiên của danh sách tên cột (vd tên theo TT23 PL1 được ưu tiên hơn tên theo TT43/2013).
    for (const alias of aliases[f]) {
      const idx = h.indexOf(alias);
      if (idx >= 0 && !Object.values(col).includes(idx)) { col[f] = idx; break; }
    }
  }
  return col;
}

export type ParsedSource = { records: Record<string, unknown>[]; skipped: number; columns: string[]; error?: string };

// Đọc dòng thô (hàng 1 là tiêu đề) thành bản ghi chuẩn cho từng loại nguồn. Tiêu đề không phân biệt dấu/hoa thường.
// Tìm hàng tiêu đề trong 20 hàng đầu (nhiều file có dòng tiêu đề/ghi chú phía trên bảng): hàng nhận diện được nhiều cột nhất.
export function findHeaderRow(rows: unknown[][], fields: string[], aliases: Record<string, string[]> = ALIASES): number {
  let best = 0, bestScore = -1;
  for (let i = 0; i < Math.min(rows.length, 20); i++) {
    const score = Object.keys(findColumns(rows[i] ?? [], fields, aliases)).length;
    if (score > bestScore) { best = i; bestScore = score; }
  }
  return best;
}

// Một ô mã trên cổng BHYT có thể chứa nhiều mã tương đương cách nhau bằng dấu chấm phẩy ("01.0101.0125; 01.0101.0125_TT");
// hậu tố biến thể "_TT", "_GT" chỉ là biến thể giá của cùng một mã. Tách thành từng mã, bỏ hậu tố, bỏ trùng.
export function splitCodes(value: unknown): string[] {
  const out: string[] = [];
  for (const part of text(value).split(";")) {
    const raw = part.trim();
    // Chỉ bỏ hậu tố của mã dạng TT23 (CC.NNNN[.XXXX]_XX), không đụng tới mã nội bộ HIS có dấu gạch dưới.
    const code = /^\d{1,2}\.\d+(\.\d+)?_[A-Za-z]+$/.test(raw) ? raw.replace(/_[A-Za-z]+$/, "") : raw;
    if (code && !out.some((c) => c.toLowerCase() === code.toLowerCase())) out.push(code);
  }
  return out;
}

// Bảng giá BHYT theo Nghị quyết HĐND (Phụ lục III.1): mã dòng = mã tương đương CC.NNNN.XXXX, ref_code = mã kỹ thuật TT23 ghi trong file
// (cột này có thể bị Excel làm hỏng dạng số, 1.10 thành 1.1, nên khớp theo mã tương đương), giá = "Mức giá". Chỉ lấy mục A
// (dịch vụ do quỹ BHYT thanh toán); mục B (không thuộc quỹ BHYT) bị cắt, không có giá BHYT.
const NQ_ALIASES: Record<string, string[]> = {
  code: ["ma tuong duong"],
  ref_code: ["ma ky thuat tt23 2024", "ma ky thuat"],
  name: ["ten dich vu ky thuat tt23 2024", "ten dich vu ky thuat cu the", "ten dich vu ky thuat"],
  price_bhyt: ["muc gia", "gia thanh toan bhyt", "gia bhyt"],
};
function parseNqRows(allRows: unknown[][]): ParsedSource {
  const fields = Object.keys(NQ_ALIASES);
  const rows = allRows.slice(findHeaderRow(allRows, fields, NQ_ALIASES));
  const col = findColumns(rows[0] ?? [], fields, NQ_ALIASES);
  const columns = Object.keys(col);
  const missing = ["code", "price_bhyt"].filter((f) => col[f] === undefined);
  if (missing.length) return { records: [], skipped: Math.max(0, rows.length - 1), columns, error: `Thiếu cột bắt buộc: ${missing.join(", ")}. Cần cột "Mã tương đương" và "Mức giá" (Phụ lục III.1).` };
  const records: Record<string, unknown>[] = [];
  const seen = new Set<string>();
  let skipped = 0;
  for (const row of rows.slice(1)) {
    if (/^B\./i.test(text(row[0]))) break;
    const rec: Record<string, unknown> = {};
    for (const f of columns) rec[f] = f === "price_bhyt" ? parseNumber(row[col[f]]) : text(row[col[f]]) || null;
    const key = String(rec.code ?? "").toLowerCase();
    if (!rec.code || !(Number(rec.price_bhyt) > 0) || seen.has(key)) { skipped++; continue; }
    seen.add(key);
    records.push(rec);
  }
  return { records, skipped, columns };
}

function parseSharedRows(allRows: unknown[][]): ParsedSource {
  const fields = Object.keys(SHARED_ALIASES);
  const rows = allRows.slice(findHeaderRow(allRows, fields, SHARED_ALIASES));
  const col = findColumns(rows[0] ?? [], fields, SHARED_ALIASES);
  const columns = Object.keys(col);
  const missing = ["ma_dich_vu", "pl1_code"].filter((f) => col[f] === undefined);
  if (missing.length) return { records: [], skipped: Math.max(0, rows.length - 1), columns, error: `Thiếu cột bắt buộc: ${missing.join(", ")}. Kiểm tra hàng tiêu đề của file.` };
  const records: Record<string, unknown>[] = [];
  const seen = new Set<string>();
  let skipped = 0;
  for (const row of rows.slice(1)) {
    const rec: Record<string, unknown> = {};
    for (const f of columns) rec[f] = text(row[col[f]]) || null;
    const key = String(rec.ma_dich_vu ?? "").toLowerCase();
    if (!rec.ma_dich_vu || !rec.pl1_code || seen.has(key)) { skipped++; continue; }
    seen.add(key);
    records.push(rec);
  }
  return { records, skipped, columns };
}

export function parseSourceRows(target: SourceTarget, allRows: unknown[][]): ParsedSource {
  if (!allRows.length) return { records: [], skipped: 0, columns: [], error: "File không có dữ liệu." };
  if (target === "SHARED_CODES") return parseSharedRows(allRows);
  if (target === "NQ_PRICE") return parseNqRows(allRows);
  const headerFields = target === "MAPPING" ? ["pl1_code", "pl2_code"] : ["code", "name", "ref_code", "price_bhyt", "price_fee", "chapter"];
  const rows = allRows.slice(findHeaderRow(allRows, headerFields));
  const wanted = target === "MAPPING" ? ["pl1_code", "pl2_code"]
    : target === "PL1" || target === "PL2" ? ["code", "name", "chapter", "technique_class"]
    : ["code", "name", "ref_code", "price_bhyt", "price_fee", "decision_ref", "decision_date", "department_name"];
  // Với nguồn có cả "mã" và "mã TT23": cột trùng tiêu đề chỉ gán cho một trường, ưu tiên ref_code nếu tiêu đề nói rõ TT23.
  const ordered = target === "PL1" || target === "PL2" || target === "MAPPING" ? wanted : ["ref_code", ...wanted.filter((f) => f !== "ref_code")];
  const col = findColumns(rows[0], ordered);
  const required = target === "MAPPING" ? ["pl1_code", "pl2_code"] : target === "PL1" || target === "PL2" ? ["code", "name"] : ["code"];
  // Nguồn chỉ có cột "Mã TT23" (không có cột mã riêng): dùng chính mã đó làm mã dòng.
  if (col.code === undefined && col.ref_code !== undefined && target !== "MAPPING" && target !== "PL1" && target !== "PL2") col.code = col.ref_code;
  const columns = Object.keys(col);
  const missing = required.filter((f) => col[f] === undefined);
  if (missing.length) return { records: [], skipped: rows.length - 1, columns, error: `Thiếu cột bắt buộc: ${missing.join(", ")}. Kiểm tra hàng tiêu đề của file.` };
  const records: Record<string, unknown>[] = [];
  const seenCodes = new Set<string>();
  let skipped = 0;
  for (const row of rows.slice(1)) {
    const rec: Record<string, unknown> = {};
    for (const f of columns) {
      const v = row[col[f]];
      rec[f] = f === "price_bhyt" || f === "price_fee" ? parseNumber(v) : f === "decision_date" ? parseDate(v) : text(v) || null;
    }
    if (required.some((f) => !rec[f])) { skipped++; continue; }
    if (target === "PL1" || target === "PL2" || target === "MAPPING") { records.push(rec); continue; }
    // Nguồn BYT/cổng BHYT/HIS: tách ô nhiều mã thành từng bản ghi (cùng tên, giá, ngày).
    const atoms = splitCodes(rec.code);
    const refSameAsCode = rec.ref_code === rec.code;
    for (const atom of atoms) {
      if (seenCodes.has(atom.toLowerCase())) continue;
      seenCodes.add(atom.toLowerCase());
      records.push({ ...rec, code: atom, ...(refSameAsCode && rec.ref_code ? { ref_code: atom } : {}) });
    }
    if (!atoms.length) skipped++;
  }
  return { records, skipped, columns };
}
