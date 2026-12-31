import type { StaffRegistration } from "./bhyt-staff-registration";

/**
 * Nạp nhân sự từ PHỤ LỤC HỢP ĐỒNG KCB BHYT (Phụ lục số 04/HĐ "Danh sách người hành nghề", kèm Phụ lục số 02/HĐ "Khoa/bộ phận chuyên môn")
 * — đúng file bệnh viện ký với BHXH, không phải nhập lại theo mẫu khác.
 * - Chỉ giữ số CCHN/GPHĐ (mã định danh nghề nghiệp, cũng là MA_BAC_SI/NGUOI_THUC_HIEN trong XML). Họ tên, chức danh và cột cá nhân khác không đọc ra khỏi hàm này.
 * - Tên khoa → mã khoa: ưu tiên mã khoa HIS đã lưu trong Cấu hình (mã thật trong file XML), không có thì dùng mã ở Phụ lục 02 cùng file. Không khớp chắc chắn → bỏ dòng và báo.
 * - Lịch làm việc ghi bằng chữ ("Từ thứ 2 đến thứ 7 (7h30-16h30)", "CN: 07h30-07h30", "17h30-06h00 từ thứ 2 đến thứ 7"…): đọc thứ và khung giờ; ca qua đêm giữ nguyên (giờ bắt đầu > giờ kết thúc).
 *   Không ghi thứ → để trống thứ (không suy diễn), có cảnh báo. Không đọc được → bỏ dòng và báo.
 * - Ngày hiệu lực chỉ lấy khi lịch ghi rõ "Từ dd/mm/yyyy"; không suy từ cột khác.
 */
const fold = (s: unknown) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/\s+/g, " ").trim();
const words = (s: unknown) => fold(s).replace(/[^a-z0-9]+/g, " ").trim();

export type DeptRef = { code: string; name: string; kind?: string | null };
export type AppendixIssue = { row: number; severity: "SKIP" | "WARN"; reason: string };
export type AppendixResult = {
  found: boolean; sheet?: string; items: StaffRegistration[]; issues: AppendixIssue[]; unmappedDepts: string[];
  summary: { rows: number; people: number; skipped: number; warnings: number; windows: number; deptFromSaved: number; deptFromAppendix: number };
};

// ---------- Lịch làm việc ----------
export type AppendixWindow = { weekdays: number[]; from: string; to: string };
const DAYNUM: Record<string, number> = { "2": 1, hai: 1, "3": 2, ba: 2, "4": 3, tu: 3, "5": 4, nam: 4, "6": 5, sau: 5, "7": 6, bay: 6 };
const D = "(2|3|4|5|6|7|hai|ba|tu|nam|sau|bay)";
const CN = "(?:chu nhat|t?cn)";
const RANGE = new RegExp(`(?:tu )?(?:thu|t) ?${D} ?(?:den|->|-|–|—) ?(?:thu |t ?)?${D}`, "y");
const DN = "(?:2|3|4|5|6|7|hai|ba|tu|nam|sau|bay)";
const LIST = new RegExp(`(?:tu )?(?:thu|t) ?${D}((?: ?(?:,|va) ?(?:thu |t ?)?${DN})*)((?: ?(?:,|va) ?${CN}))?`, "y");
const CNRE = new RegExp(`${CN}\\b`, "y");
const DAILY = /hang ngay|moi ngay|tat ca cac ngay/y;
const TIME = /(\d{1,2})(?:(h|:)(\d{2})?)?\s*(?:->|-|–|—|den)\s*(\d{1,2})(?:(h|:)(\d{2})?)?/y;
const pad = (h: number, m: number) => `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;

/** Lịch chữ → các khung (thứ 1=Thứ Hai … 7=Chủ nhật). null nếu không đọc chắc chắn. */
export function parseAppendixSchedule(text: unknown): { windows: AppendixWindow[]; validFrom: string | null } | null {
  let f = fold(text);
  if (!f) return null;
  let validFrom: string | null = null;
  const dm = /(?:^|\s)tu(?: ngay)? (\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(f);
  if (dm) { const [y, mo, d] = [Number(dm[3]), Number(dm[2]), Number(dm[1])]; const dt = new Date(Date.UTC(y, mo - 1, d)); if (dt.getUTCDate() === d && dt.getUTCMonth() === mo - 1) validFrom = `${y}-${pad(mo, d).replace(":", "-")}`; }
  f = f.replace(/\d{1,2}\/\d{1,2}\/\d{4}/g, " ").replace(/[()]/g, " ").replace(/\s+/g, " ");
  const windows: AppendixWindow[] = [];
  // Dạng viết gọn "CN0730-2359;T20000-0630" (thứ + giờ 4 chữ số).
  const compact = [...f.matchAll(/\b(cn|t[2-7])(\d{2})(\d{2})-(\d{2})(\d{2})\b/g)];
  if (compact.length && f.replace(/\b(cn|t[2-7])\d{4}-\d{4}\b/g, "").replace(/[;,\s]/g, "") === "") {
    for (const m of compact) { const d = m[1] === "cn" ? 7 : Number(m[1][1]) - 1; const [h1, m1, h2, m2] = [m[2], m[3], m[4], m[5]].map(Number); if (h1 > 23 || h2 > 23 || m1 > 59 || m2 > 59) return null; windows.push({ weekdays: [d], from: pad(h1, m1), to: pad(h2, m2) }); }
    return { windows, validFrom };
  }
  let last: number[] | null = null; let pending: [string, string][] = [];
  const setDays = (days: number[]) => { last = [...new Set(days)].sort((a, b) => a - b); if (pending.length) { for (const [a, b] of pending) windows.push({ weekdays: last, from: a, to: b }); pending = []; } };
  let i = 0;
  while (i < f.length) {
    const at = (re: RegExp) => { re.lastIndex = i; const m = re.exec(f); return m; };
    // Không bắt "t" lẻ giữa từ (vd. "toan thoi gian").
    const wordStart = i === 0 || /[^a-z0-9]/.test(f[i - 1]);
    let m: RegExpExecArray | null;
    if (wordStart && (m = at(RANGE))) { const a = DAYNUM[m[1]], b = DAYNUM[m[2]]; if (a > b) return null; setDays(Array.from({ length: b - a + 1 }, (_, k) => a + k)); i = RANGE.lastIndex; continue; }
    if (wordStart && (m = at(LIST))) { const ds = [DAYNUM[m[1]], ...[...(m[2] ?? "").matchAll(/(2|3|4|5|6|7|hai|ba|tu|nam|sau|bay)/g)].map((x) => DAYNUM[x[1]])]; if (m[3]) ds.push(7); setDays(ds); i = LIST.lastIndex; continue; }
    if (wordStart && (m = at(CNRE))) { setDays([7]); i = CNRE.lastIndex; continue; }
    if (wordStart && (m = at(DAILY))) { setDays([1, 2, 3, 4, 5, 6, 7]); i = DAILY.lastIndex; continue; }
    if (wordStart && (m = at(TIME)) && (m[2] || m[5])) {
      const h1 = Number(m[1]), m1 = Number(m[3] ?? 0), h2 = Number(m[4]), m2 = Number(m[6] ?? 0);
      if (h1 > 24 || h2 > 24 || m1 > 59 || m2 > 59) return null;
      let a = pad(h1 % 24, m1), b = pad(h2 === 24 ? 23 : h2, h2 === 24 ? 59 : m2);
      if (a === b) { a = "00:00"; b = "23:59"; } // "07h30-07h30" = trực 24 giờ
      if (last) windows.push({ weekdays: last, from: a, to: b }); else pending.push([a, b]);
      i = TIME.lastIndex; continue;
    }
    i++;
  }
  for (const [a, b] of pending) windows.push({ weekdays: [], from: a, to: b });
  return windows.length ? { windows, validFrom } : null;
}

// ---------- Tên khoa → mã khoa ----------
const SYN: [RegExp, string][] = [
  [/\btong quat\b/g, "tong hop"], [/\bdong y\b/g, "y hoc co truyen"], [/\byhct\b/g, "y hoc co truyen"], [/\bhstc ?cd\b/g, "hoi suc tich cuc chong doc"],
  [/\bvltl ?phcn\b/g, "vat ly tri lieu phuc hoi chuc nang"], [/\bkiem soat nhiem khuan\b/g, "chong nhiem khuan"], [/\bcdha\b/g, "chan doan hinh anh"],
  [/\btmh\b/g, "tai mui hong"], [/\brhm\b/g, "rang ham mat"], [/\bpt ?gmhs\b/g, "phau thuat gay me hoi suc"], [/\bctch\b/g, "chan thuong chinh hinh"], [/\bchan doanh\b/g, "chan doan"],
];
const norm = (s: string) => { let w = ` ${words(s)} `; for (const [re, to] of SYN) w = w.replace(re, to); return w.replace(/\b(va|thuoc|cac)\b/g, " ").replace(/\s+/g, " ").trim(); };
const base = (s: string) => norm(s).replace(/^(khoa|don vi|to|bo phan|phong|lien chuyen khoa)\s+/, "").trim();
const isSub = (a: string[], b: string[]) => a.length > 0 && a.every((t) => b.includes(t));
const containsSeq = (hay: string[], needle: string[]) => { for (let i = 0; i + needle.length <= hay.length; i++) if (needle.every((t, k) => hay[i + k] === t)) return true; return false; };

type Book = { refs: DeptRef[]; byBase: Map<string, DeptRef[]> };
const book = (refs: DeptRef[]): Book => { const byBase = new Map<string, DeptRef[]>(); for (const r of refs) { const k = base(r.name); if (k) byBase.set(k, [...(byBase.get(k) ?? []), r]); } return { refs, byBase }; };
const pick = (list: DeptRef[], explicitKhoa: boolean) => { const k = list.filter((r) => r.kind === "KHOA"); return explicitKhoa && k.length ? k : list; };

function matchOne(seg: string, b: Book): DeptRef[] {
  const explicit = /^khoa\b/.test(norm(seg));
  const key = base(seg); if (!key) return [];
  const exact = b.byBase.get(key); if (exact) return pick(exact, explicit);
  const kt = key.split(" ");
  // Tên ngắn nằm trọn trong đúng một tên khoa (vd. "Sản" ⊂ "Phụ sản", "Cấp cứu" ⊂ "Hồi sức cấp cứu").
  const sub = [...b.byBase.keys()].filter((k) => isSub(kt, k.split(" ")));
  if (sub.length === 1) return pick(b.byBase.get(sub[0])!, explicit);
  const inside = [...b.byBase.keys()].filter((k) => containsSeq(kt, k.split(" "))).sort((x, y) => y.split(" ").length - x.split(" ").length);
  // Tên ghép từ nhiều khoa đã lưu (vd. "Hồi sức tích cực và Chống độc" = K48 + K49): các tên khoa phủ kín, không chồng lên nhau.
  if (inside.length > 1) {
    const used = new Array(kt.length).fill(false); const chosen: string[] = [];
    for (const k of inside) { const n = k.split(" "); for (let i = 0; i + n.length <= kt.length; i++) if (n.every((t, j) => kt[i + j] === t && !used[i + j])) { n.forEach((_, j) => (used[i + j] = true)); chosen.push(k); break; } }
    if (chosen.length > 1 && used.every(Boolean)) return chosen.flatMap((k) => pick(b.byBase.get(k)!, explicit));
  }
  // Câu dài có nhắc tên khoa (vd. "Tổ Nội soi thuộc Khoa Ngoại tổng quát") → lấy tên khoa dài nhất xuất hiện liền mạch.
  if (inside.length && (inside.length === 1 || inside[0].split(" ").length > inside[1].split(" ").length)) return pick(b.byBase.get(inside[0])!, true);
  return [];
}
/** Một ô khoa (có thể nhiều khoa ";" và tên ghép "A - B", "Liên chuyên khoa (Mắt, TMH, RHM)") → các mã khoa. */
export function mapAppendixDepts(cell: unknown, saved: DeptRef[], appendix: DeptRef[]): { codes: string[]; unmapped: string[]; fromSaved: boolean } {
  const S = book(saved), A = book(appendix);
  const codes = new Set<string>(); const unmapped: string[] = []; let fromSaved = true;
  const segs = String(cell ?? "").split(/[;\n]+/).map((x) => x.trim()).filter(Boolean);
  for (const seg of segs) {
    const tryBook = (bk: Book): string[] => {
      const whole = matchOne(seg, bk); if (whole.length) return whole.map((r) => r.code);
      const paren = /\(([^)]+)\)/.exec(seg)?.[1];
      const parts = (paren ? paren.split(/,/) : seg.split(/\s[-–—]\s|\s+va\s+|\/|,/i)).map((x) => x.trim()).filter(Boolean);
      if (parts.length < 2) return [];
      const got = parts.flatMap((p) => matchOne(p, bk).map((r) => r.code));
      return got;
    };
    let got = tryBook(S);
    if (!got.length && appendix.length) { got = tryBook(A); if (got.length) fromSaved = false; }
    if (got.length) got.forEach((c) => codes.add(c)); else unmapped.push(seg);
  }
  return { codes: [...codes], unmapped, fromSaved };
}

// ---------- Đọc file ----------
const isLicenseHead = (s: string) => /so (cchn|gphd|gphn|chung chi)/.test(s) || /cchn ?\/ ?gph/.test(s);
/** Tìm sheet Phụ lục 04 (có cột "Số CCHN/GPHĐ" + "Thời gian đăng ký làm việc" + "Khoa/phòng chuyên môn" ở dòng tiêu đề hoặc dòng tiêu đề phụ). */
function locatePL4(rows: unknown[][]): { start: number; lic: number; sched: number; dept: number } | null {
  for (let i = 0; i < Math.min(rows.length, 30); i++) {
    const h = (rows[i] ?? []).map(words);
    const lic = h.findIndex(isLicenseHead);
    const sched = h.findIndex((x) => /thoi gian dang ky/.test(x));
    if (lic < 0 || sched < 0) continue;
    for (const j of [i, i + 1, i + 2]) {
      const dept = (rows[j] ?? []).map(words).findIndex((x) => /^khoa ?(\/ ?)?phong|khoa phong chuyen mon|^khoa$/.test(x));
      if (dept >= 0) return { start: j + 1, lic, sched, dept };
    }
  }
  return null;
}
/** Tìm danh sách khoa ở Phụ lục 02 (cột "Tên khoa…" + "Mã khoa"). */
export function readAppendixDepts(sheets: { sheet: string; rows: unknown[][] }[]): DeptRef[] {
  for (const s of sheets) {
    for (let i = 0; i < Math.min(s.rows.length, 30); i++) {
      const h = (s.rows[i] ?? []).map(words);
      const n = h.findIndex((x) => /^ten khoa/.test(x)), c = h.findIndex((x) => /^ma khoa/.test(x));
      if (n < 0 || c < 0) continue;
      const out: DeptRef[] = [];
      for (const r of s.rows.slice(i + 1)) { const name = String(r?.[n] ?? "").trim(), code = String(r?.[c] ?? "").trim(); if (name && /^[A-Za-z]{0,3}\d[\w.]*$/.test(code)) out.push({ code, name, kind: "KHOA" }); }
      if (out.length) return out;
    }
  }
  return [];
}

export function adaptContractAppendix(sheets: { sheet: string; rows: unknown[][] }[], opt: { savedDepts: DeptRef[]; manualMap?: Record<string, string> }): AppendixResult {
  const empty: AppendixResult = { found: false, items: [], issues: [], unmappedDepts: [], summary: { rows: 0, people: 0, skipped: 0, warnings: 0, windows: 0, deptFromSaved: 0, deptFromAppendix: 0 } };
  const pl4 = sheets.map((s) => ({ s, loc: locatePL4(s.rows) })).find((x) => x.loc);
  if (!pl4?.loc) return empty;
  const { s, loc } = pl4;
  const manual: DeptRef[] = Object.entries(opt.manualMap ?? {}).map(([name, code]) => ({ name, code, kind: null }));
  const saved = [...manual, ...opt.savedDepts];
  const appendix = readAppendixDepts(sheets);
  const items: StaffRegistration[] = []; const issues: AppendixIssue[] = []; const unmapped = new Set<string>();
  let rows = 0, skipped = 0, warnings = 0, fromSaved = 0, fromApp = 0;
  const skip = (row: number, reason: string) => { skipped++; issues.push({ row, severity: "SKIP", reason }); };
  const warn = (row: number, reason: string) => { warnings++; issues.push({ row, severity: "WARN", reason }); };
  for (let i = loc.start; i < s.rows.length; i++) {
    const r = s.rows[i] ?? [];
    const lic = String(r[loc.lic] ?? "").replace(/\s+/g, "").toUpperCase();
    const schedText = String(r[loc.sched] ?? "").trim(), deptText = String(r[loc.dept] ?? "").trim();
    if (!lic && !schedText && !deptText) continue;
    if (r.every((x) => x === null || x === undefined || String(x).trim() === "" || /^\d{1,2}$/.test(String(x).trim()))) continue; // dòng đánh số cột (1, 2, 3…)
    if (!lic || !/[\/-]/.test(lic) || lic.length < 5) { if (schedText || deptText) { rows++; skip(i + 1, "Không có số CCHN/GPHĐ hợp lệ"); } continue; }
    rows++;
    const dm = mapAppendixDepts(deptText, saved, appendix);
    if (!dm.codes.length) { dm.unmapped.forEach((u) => unmapped.add(u)); skip(i + 1, `Khoa "${deptText.slice(0, 60) || "(trống)"}" chưa khớp mã khoa`); continue; }
    if (dm.unmapped.length) { dm.unmapped.forEach((u) => unmapped.add(u)); warn(i + 1, `Một phần khoa chưa khớp mã: ${dm.unmapped.join(", ").slice(0, 60)}`); }
    const sch = parseAppendixSchedule(schedText);
    if (!sch) { skip(i + 1, `Lịch "${schedText.replace(/\s+/g, " ").slice(0, 40)}" không đọc chắc chắn được`); continue; }
    if (dm.fromSaved) fromSaved++; else fromApp++;
    if (sch.windows.some((w) => !w.weekdays.length)) warn(i + 1, "Lịch không ghi thứ: chỉ đối chiếu khung giờ khi có thứ, phần này để chưa kết luận");
    const dept = dm.codes.join(";");
    for (const w of sch.windows) items.push({ staff_code: lic, license_number: lic, his_dept_code: dept, scope_code: null, daily_from: w.from, daily_to: w.to, weekdays: w.weekdays, valid_from: sch.validFrom, valid_to: null, kind: "REGISTERED" });
  }
  return { found: true, sheet: s.sheet, items, issues, unmappedDepts: [...unmapped], summary: { rows, people: new Set(items.map((x) => x.staff_code)).size, skipped, warnings, windows: items.length, deptFromSaved: fromSaved, deptFromAppendix: fromApp } };
}
