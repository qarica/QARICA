import type { StaffRegistration } from "./bhyt-staff-registration";

/**
 * Bộ chuyển đổi file "Quản lý người hành nghề" (mẫu nội bộ: Khoa / Phòng bằng TÊN, lịch tuần/khung giờ bằng chữ tiếng Việt, số CCHN/GPHN,
 * ngày cấp, hết hiệu lực…) sang dòng đăng ký KCB BHYT mà importer hiện có (`StaffRegistration`) dùng.
 * - KHÔNG hard-code khoa nào: ánh xạ tên khoa → mã khoa HIS do tổ chức khai (`deptMap`); khoa chưa ánh xạ → bỏ dòng và báo rõ.
 * - Họ tên và mọi cột cá nhân khác KHÔNG được đọc ra khỏi hàm này; chỉ mã định danh nghề nghiệp (số CCHN/GPHN) được giữ.
 * - Không suy ngày hiệu lực từ ngày cấp; ô hết hiệu lực trống = "chưa có dữ liệu hiệu lực" (valid_to null), có cảnh báo, không phải kết luận.
 * - Phạm vi hành nghề dạng chữ không phải mã phạm vi của BHXH nên KHÔNG đưa vào scope_code (hệ thống không suy diễn mã phạm vi).
 */
const fold = (s: unknown) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/\s+/g, " ").trim();
const hkey = (s: unknown) => fold(s).replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

export type ScheduleWindow = { weekdays: number[]; from: string; to: string };
const DAY: [RegExp, number][] = [[/thu hai|\bt2\b/, 1], [/thu ba\b|\bt3\b/, 2], [/thu tu|\bt4\b/, 3], [/thu nam|\bt5\b/, 4], [/thu sau|\bt6\b/, 5], [/thu bay|\bt7\b/, 6], [/chu nhat|\bcn\b/, 7]];
const dayIndex = (s: string): number | null => { for (const [re, n] of DAY) if (re.test(s)) return n; return null; };

/** "Thứ Hai–Thứ Sáu: 07:30–11:30; 13:00–17:00" | "T2, T4, T6: 8h-12h" | "Hằng ngày: 07:30–16:30" → các khung (mỗi khung một cặp giờ). null nếu không đọc chắc chắn. */
export function parseVnSchedule(text: unknown): ScheduleWindow[] | null {
  const raw = String(text ?? "").trim();
  if (!raw) return null;
  const f = fold(raw);
  const idx = f.indexOf(":");
  if (idx < 0) return null;
  const dayPart = f.slice(0, idx), timePart = raw.slice(raw.indexOf(":") + 1);
  let weekdays: number[] = [];
  if (/hang ngay|moi ngay/.test(dayPart)) weekdays = [1, 2, 3, 4, 5, 6, 7];
  else {
    const range = /(.+?)\s*(?:-|–|—|den)\s*(.+)/.exec(dayPart);
    const single = dayPart.split(/[,;]| va /).map((x) => x.trim()).filter(Boolean);
    if (range && single.length === 1) {
      const a = dayIndex(range[1]), b = dayIndex(range[2]);
      if (a === null || b === null || a > b) return null;
      for (let d = a; d <= b; d++) weekdays.push(d);
    } else {
      for (const part of single) { const d = dayIndex(part); if (d === null) return null; weekdays.push(d); }
    }
  }
  if (!weekdays.length) return null;
  const wins: ScheduleWindow[] = [];
  for (const seg of timePart.split(/[;,]/)) {
    const t = seg.trim();
    if (!t) continue;
    const m = /^(\d{1,2})(?:[:h](\d{2})?)?\s*(?:-|–|—)\s*(\d{1,2})(?:[:h](\d{2})?)?$/.exec(t);
    if (!m) return null;
    const h1 = Number(m[1]), m1 = Number(m[2] ?? 0), h2 = Number(m[3]), m2 = Number(m[4] ?? 0);
    if (h1 > 24 || h2 > 24 || m1 > 59 || m2 > 59 || h1 * 60 + m1 === h2 * 60 + m2) return null;
    const p = (h: number, mi: number) => `${String(h).padStart(2, "0")}:${String(mi).padStart(2, "0")}`;
    wins.push({ weekdays: [...new Set(weekdays)].sort(), from: p(h1, m1), to: p(h2, m2) });
  }
  return wins.length ? wins : null;
}

/** dd/mm/yyyy | d/m/yyyy | yyyy-mm-dd → yyyy-mm-dd (kiểm tra ngày có thật); không đọc được → null. */
export function parseVnDate(v: unknown): string | null {
  const t = String(v ?? "").trim();
  const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(t) ?? /^(\d{4})-(\d{2})-(\d{2})/.exec(t);
  if (!m) return null;
  const [y, mo, d] = t.includes("-") && m[1].length === 4 ? [Number(m[1]), Number(m[2]), Number(m[3])] : [Number(m[3]), Number(m[2]), Number(m[1])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d ? `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}` : null;
}

const COL = {
  dept: ["khoa_phong", "khoa", "ten_khoa"],
  schedule: ["thoi_gian_dang_ky_hanh_nghe", "lich_dang_ky", "thoi_gian_lam_viec"],
  license: ["so_cchn_gphn", "so_cchn", "so_gphn"],
  issued: ["ngay_cap_cchn_gphn", "ngay_cap"],
  r1: ["ngay_gia_han_lan_1"], r2: ["ngay_gia_han_lan_2"], r5: ["ngay_gia_han_lan_5"],
  expiry: ["ngay_het_hieu_luc_theo_ho_so", "ngay_het_hieu_luc"],
  status: ["tinh_trang_lam_viec", "tinh_trang"],
  note: ["ghi_chu"],
};
export type RosterIssue = { row: number; severity: "SKIP" | "WARN"; reason: string };
export type RosterAdaptResult = {
  headerFound: boolean; items: StaffRegistration[]; issues: RosterIssue[]; unmappedDepts: string[];
  summary: { rows: number; imported: number; skipped: number; warnings: number; windows: number };
};

export type AdaptOptions = {
  /** Tên khoa (trong file) → mã khoa HIS. Khóa so khớp không phân biệt hoa/thường/dấu. */
  deptMap: Record<string, string>;
  /** Ngày đối chiếu hiệu lực giấy phép (yyyy-mm-dd) — mặc định không kiểm hết hạn nếu không truyền. */
  asOf?: string;
};

export function adaptRosterRows(rows: unknown[][], opt: AdaptOptions): RosterAdaptResult {
  const empty: RosterAdaptResult = { headerFound: false, items: [], issues: [], unmappedDepts: [], summary: { rows: 0, imported: 0, skipped: 0, warnings: 0, windows: 0 } };
  const h = rows.findIndex((r) => { const k = (r ?? []).map(hkey); return k.some((x) => COL.dept.includes(x)) && k.some((x) => COL.license.includes(x)) && k.some((x) => COL.schedule.includes(x)); });
  if (h < 0) return empty;
  const header = (rows[h] ?? []).map(hkey);
  const at = (names: string[]) => header.findIndex((x) => names.includes(x));
  const c = Object.fromEntries(Object.entries(COL).map(([k, v]) => [k, at(v)])) as Record<keyof typeof COL, number>;
  const map = new Map<string, string>(Object.entries(opt.deptMap).map(([k, v]): [string, string] => [fold(k), String(v).trim()]).filter(([, v]) => v));
  const items: StaffRegistration[] = []; const issues: RosterIssue[] = []; const unmapped = new Set<string>();
  let dataRows = 0, skipped = 0, warnings = 0;
  const warn = (row: number, reason: string) => { warnings++; issues.push({ row, severity: "WARN", reason }); };
  const skip = (row: number, reason: string) => { skipped++; issues.push({ row, severity: "SKIP", reason }); };
  for (let i = h + 1; i < rows.length; i++) {
    const r = rows[i] ?? [];
    const cell = (k: number) => (k >= 0 ? String(r[k] ?? "").trim() : "");
    const license = cell(c.license), deptName = cell(c.dept);
    if (!r.some((x) => String(x ?? "").trim()) || (!license && !deptName)) continue;
    dataRows++;
    const rowNo = i + 1;
    if (!license) { skip(rowNo, "Thiếu số CCHN/GPHN (không có mã định danh nghề nghiệp)"); continue; }
    const status = fold(cell(c.status));
    if (status && !/dang lam viec|dang cong tac/.test(status)) { skip(rowNo, `Tình trạng làm việc "${cell(c.status)}" — không nạp vào đăng ký đang hiệu lực`); continue; }
    const code = map.get(fold(deptName));
    if (!code) { unmapped.add(deptName || "(trống)"); skip(rowNo, `Khoa "${deptName || "(trống)"}" chưa có ánh xạ sang mã khoa HIS`); continue; }
    const wins = parseVnSchedule(cell(c.schedule));
    if (!wins) { skip(rowNo, `Lịch/khung giờ "${cell(c.schedule).slice(0, 40)}" không đọc chắc chắn được`); continue; }
    const issued = parseVnDate(cell(c.issued));
    const expiry = parseVnDate(cell(c.expiry));
    if (cell(c.expiry) && !expiry) { skip(rowNo, "Ngày hết hiệu lực không đúng định dạng"); continue; }
    const renewals = [c.r1, c.r2, c.r5].map((k) => parseVnDate(cell(k))).filter((x): x is string => !!x);
    const note = cell(c.note);
    const start = /đăng ký[^.]*?\btừ\s+(\d{1,2}\/\d{1,2}\/\d{4})/i.exec(note)?.[1];
    const validFrom = start ? parseVnDate(start) : null;
    if (!expiry) warn(rowNo, "Chưa có ngày hết hiệu lực theo hồ sơ — không suy từ ngày cấp; hiệu lực để trống (không giới hạn)");
    if (expiry && opt.asOf && expiry < opt.asOf) warn(rowNo, `Giấy phép hết hiệu lực ${expiry} (< ngày đối chiếu ${opt.asOf})`);
    if (issued && opt.asOf && issued > opt.asOf) warn(rowNo, "Ngày cấp sau ngày đối chiếu");
    if (issued && expiry && issued > expiry) { skip(rowNo, "Ngày cấp sau ngày hết hiệu lực"); continue; }
    if (renewals.length && issued && renewals.some((d) => d < issued)) warn(rowNo, "Có ngày gia hạn trước ngày cấp");
    if (validFrom && expiry && validFrom > expiry) { skip(rowNo, "Ngày bắt đầu đăng ký sau ngày hết hiệu lực"); continue; }
    for (const w of wins) items.push({ staff_code: license, license_number: license, his_dept_code: code, scope_code: null, daily_from: w.from, daily_to: w.to, weekdays: w.weekdays, valid_from: validFrom, valid_to: expiry, kind: "REGISTERED" });
  }
  // Cùng người, khác khoa, trùng thứ + giờ → cảnh báo chồng lịch (không loại dòng).
  const m = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  const byStaff = new Map<string, StaffRegistration[]>();
  for (const it of items) byStaff.set(it.staff_code, [...(byStaff.get(it.staff_code) ?? []), it]);
  for (const [staff, list] of byStaff) for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) {
    const x = list[a], y = list[b];
    if (x.his_dept_code === y.his_dept_code) continue;
    if (x.weekdays.some((d) => y.weekdays.includes(d)) && m(x.daily_from!) < m(y.daily_to!) && m(y.daily_from!) < m(x.daily_to!)) { warn(0, `Một người đăng ký hai khoa (${x.his_dept_code}/${y.his_dept_code}) trùng thứ và giờ (mã …${staff.slice(-3)})`); }
  }
  return { headerFound: true, items, issues, unmappedDepts: [...unmapped], summary: { rows: dataRows, imported: new Set(items.map((x) => x.staff_code)).size, skipped, warnings, windows: items.length } };
}

/** Văn bản "Tên khoa = MÃ" (mỗi dòng một khoa) → bảng ánh xạ. Dòng sai cú pháp bị bỏ. */
export function parseDeptMapText(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of text.split(/\r?\n/)) { const m = /^\s*(.+?)\s*[=:;\t]\s*([A-Za-z0-9._-]{1,50})\s*$/.exec(line); if (m) out[m[1]] = m[2]; }
  return out;
}
