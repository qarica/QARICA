import { EvidenceRecorder } from "./bhyt-rule-evidence";
import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";

/**
 * Nhân sự đăng ký KCB BHYT với cơ quan BHXH: mỗi dòng = một người × khoa × phạm vi chuyên môn × khung giờ/thứ × hiệu lực.
 * Dữ liệu đăng ký do bệnh viện nạp (không viết cứng). Căn cứ chung: QĐ 3556/QĐ-BYT (người thực hiện, mã khoa) và quy định đăng ký nhân sự
 * KCB BHYT với cơ quan BHXH; ngưỡng/ý nghĩa mã phạm vi chuyên môn do cơ quan BHXH quy định, hệ thống KHÔNG suy diễn ý nghĩa mã phạm vi.
 * Không tìm thấy bản đăng ký ≠ vi phạm: kết luận là "cần đối chiếu" (REVIEW), thiếu dữ liệu thì không kết luận.
 */
export type RegKind = "REGISTERED" | "ON_CALL" | "REINFORCE" | "ROTATION";
export type ListCompleteness = "FULL" | "PARTIAL" | "UNKNOWN";
export type StaffRegistration = {
  staff_code: string; license_number?: string | null; his_dept_code: string; scope_code?: string | null;
  daily_from?: string | null; daily_to?: string | null; weekdays: number[]; valid_from?: string | null; valid_to?: string | null;
  /** REGISTERED = đăng ký KCB BHYT thường xuyên; ON_CALL (trực) / REINFORCE (tăng cường) / ROTATION (luân chuyển) = ngoại lệ do BỆNH VIỆN khai kèm kỳ hiệu lực. Hệ thống không suy diễn quy định về các ngoại lệ này: chỉ áp dụng khi có dòng khai. */
  kind?: RegKind;
};
export const REG_KIND_LABEL: Record<RegKind, string> = { REGISTERED: "Đăng ký thường xuyên", ON_CALL: "Trực", REINFORCE: "Tăng cường", ROTATION: "Luân chuyển" };
export function parseRegKind(v: unknown): RegKind {
  const t = String(v ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z]+/g, " ").trim();
  if (/^truc\b|\btruc\b/.test(t)) return "ON_CALL";
  if (/tang cuong/.test(t)) return "REINFORCE";
  if (/luan chuyen|dieu dong|biet phai/.test(t)) return "ROTATION";
  return "REGISTERED";
}
const norm = (s: string | null | undefined) => String(s ?? "").trim().toLowerCase();

/** "0730-1630" | "07:30-16:30" | "0730" … → phút trong ngày; null nếu không đọc được. */
export function parseClock(v: unknown): number | null {
  const t = String(v ?? "").trim();
  const m = /^(\d{1,2}):?(\d{2})$/.exec(t);
  if (!m) return null;
  const h = Number(m[1]), mi = Number(m[2]);
  return h <= 24 && mi < 60 && h * 60 + mi <= 1440 ? h * 60 + mi : null;
}
export function parseTimeWindow(v: unknown): { from: number; to: number } | null {
  const m = /^\s*([0-9:]{3,5})\s*[-–]\s*([0-9:]{3,5})\s*$/.exec(String(v ?? ""));
  if (!m) return null;
  const a = parseClock(m[1]), b = parseClock(m[2]);
  return a !== null && b !== null && a !== b ? { from: a, to: b } : null;
}
/** "T2T3T4T5T6T7" / "T2,T3,CN" → thứ 1=Thứ hai … 7=Chủ nhật; rỗng → null (không xác định, KHÔNG suy là mọi ngày). */
export function parseWeekdays(v: unknown): number[] | null {
  const s = String(v ?? "").toUpperCase().replace(/\s+/g, "");
  if (!s) return null;
  const out = new Set<number>();
  for (const m of s.matchAll(/T([2-7])|CN/g)) out.add(m[0] === "CN" ? 7 : Number(m[1]) - 1);
  return out.size ? [...out].sort() : null;
}
/** Thứ của ngày ISO (1=Thứ hai … 7=Chủ nhật). */
export function isoWeekday(day: string): number | null {
  const t = Date.parse(`${day.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(t)) return null;
  const d = new Date(t).getUTCDay();
  return d === 0 ? 7 : d;
}
const minutesOf = (v: string | null | undefined): number | null => {
  if (!v || v.length <= 10) return null;
  const m = /[T ](\d{2}):(\d{2})/.exec(v);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};
const timeToMin = (v: string | null | undefined): number | null => { const m = /^(\d{2}):(\d{2})/.exec(String(v ?? "")); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };

export type StaffRegCoverage = { considered: number; assessed: number; noRegistrationData: boolean; byReason: Record<string, number>; exceptionApplied: number };
export type StaffRegDeps = {
  registrations: readonly StaffRegistration[];
  /** MA_KHOA của dòng (mã trong file) → mã khoa chuẩn hóa dùng để so với danh sách đăng ký; null nếu không xác định. */
  deptCodeOf: (l: ReviewLine) => string | null;
  /** Dòng cần người thực hiện đã đăng ký (dịch vụ kỹ thuật, khám). Mặc định: mọi dòng có người thực hiện. */
  needsStaff?: (l: ReviewLine) => boolean;
  /** Danh sách có ĐẦY ĐỦ nhân sự của cơ sở không. Chỉ FULL mới được kết luận "không có/không đúng khoa/ngoài giờ"; PARTIAL/UNKNOWN → không đủ dữ liệu (danh sách thiếu ≠ người chưa đăng ký). Mặc định UNKNOWN. */
  completeness?: ListCompleteness;
};
const RULES = {
  REF_STAFF_NOT_BHYT_REGISTERED: "Người thực hiện không có trong danh sách nhân sự đăng ký KCB BHYT tại ngày thực hiện",
  REF_STAFF_REG_DEPT_MISMATCH: "Người thực hiện đăng ký KCB BHYT ở khoa khác với khoa của dòng chi phí",
  REF_STAFF_REG_TIME_OUTSIDE: "Thực hiện ngoài khung giờ/ngày làm việc đã đăng ký KCB BHYT",
} as const;
export const STAFF_REGISTRATION_RULE_LABEL = RULES;

export function runStaffRegistrationChecks(lines: ReviewLine[], deps: StaffRegDeps, rec?: EvidenceRecorder): { findings: FindingDraft[]; coverage: StaffRegCoverage } {
  const findings: FindingDraft[] = [];
  const byReason: Record<string, number> = {};
  const R = rec ?? new EvidenceRecorder();
  const REG3 = Object.keys(RULES);
  R.ran(...REG3);
  const count = (r: string) => { byReason[r] = (byReason[r] ?? 0) + 1; for (const c of REG3) { if (r === "NO_REGISTRATION_DATA") R.noRef(c, "Chưa nạp danh sách nhân sự đăng ký KCB BHYT"); else R.noData(c, r === "LIST_INCOMPLETE" ? "Danh sách nhân sự chưa đầy đủ nên không kết luận" : r === "DEPT_UNRESOLVED" ? "Không xác định được khoa chuẩn của dòng" : r === "TIME_UNKNOWN" ? "Thiếu giờ/thứ thực hiện" : r === "SERVICE_DATE_MISSING" ? "Thiếu ngày thực hiện" : "Thiếu ngày thực hiện chính xác"); } };
  const reg = new Map<string, StaffRegistration[]>();
  for (const r of deps.registrations) { const k = norm(r.staff_code); reg.set(k, [...(reg.get(k) ?? []), r]); }
  const lic = new Map<string, StaffRegistration[]>();
  for (const r of deps.registrations) if (r.license_number) { const k = norm(r.license_number); lic.set(k, [...(lic.get(k) ?? []), r]); }
  const noData = deps.registrations.length === 0;
  const full = (deps.completeness ?? "UNKNOWN") === "FULL";
  let considered = 0, assessed = 0, exceptionApplied = 0;
  const needs = deps.needsStaff ?? (() => true);
  const mkF = (l: ReviewLine, rule: keyof typeof RULES, risk: FindingDraft["risk_level"], description: string, amount: number | null | undefined = undefined): FindingDraft => ({
    line_id: l.line_id ?? null, case_ref: l.case_ref, patient_code: l.patient_code ?? null, department: l.department, rule_code: rule, issue_type: "CAN_LAM_SANG_LAP", risk_level: risk,
    item_code: l.item_code, item_name: l.item_name, order_date: l.order_date, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff,
    amount_at_risk: amount !== undefined ? amount : l.amount ?? (l.unit_price !== null && l.quantity !== null ? l.unit_price * l.quantity : null), description,
  });
  for (const l of lines) {
    const staff = (l.performing_staff ?? "").trim();
    if (!staff || !needs(l)) continue;
    considered++;
    if (noData) { count("NO_REGISTRATION_DATA"); continue; }
    // THỜI ĐIỂM THỰC HIỆN = NGAY_TH_YL. Ngày/giờ chỉ định (NGAY_YL) KHÔNG được coi là giờ thực hiện: khi thiếu NGAY_TH_YL chỉ dùng ngày chỉ định làm ngày gần đúng cho các kiểm tra theo NGÀY
    // (không kết luận được khi nó quyết định kết quả) và tuyệt đối không dùng để kết luận theo giờ/thứ trong tuần.
    const execDay = l.exec_at ? l.exec_at.slice(0, 10) : l.exec_date ? l.exec_date.slice(0, 10) : null;
    const approxDay = !execDay;
    const day = execDay ?? (l.order_at ?? l.order_date)?.slice(0, 10) ?? null;
    if (!day) { count("SERVICE_DATE_MISSING"); continue; }
    const all = reg.get(norm(staff)) ?? lic.get(norm(staff)) ?? [];
    const valid = all.filter((r) => (!r.valid_from || day >= r.valid_from.slice(0, 10)) && (!r.valid_to || day <= r.valid_to.slice(0, 10)));
    if (!valid.length) {
      // Không thấy đăng ký hiệu lực: chỉ kết luận khi danh sách là ĐẦY ĐỦ; ngày thực hiện chỉ gần đúng thì chỉ chắc chắn khi người đó không có dòng nào.
      if (!full) { count("LIST_INCOMPLETE"); continue; }
      if (all.length === 0) { assessed++; REG3.forEach((c) => R.ok(c)); findings.push(mkF(l, "REF_STAFF_NOT_BHYT_REGISTERED", "MEDIUM", `${staff} không có trong danh sách nhân sự đăng ký KCB BHYT (danh sách đã khai là đầy đủ). Đối chiếu danh sách đã gửi BHXH, phân công thực tế và trường hợp trực, cấp cứu, huy động/điều động (khoản 3 Điều 36 Luật KCB) chưa khai. Chỉ cảnh báo, không tính tiền (bộ quy tắc v2.1).`, null)); continue; }
      if (approxDay) { count("EXEC_DATE_MISSING"); continue; }
      assessed++; REG3.forEach((c) => R.ok(c)); findings.push(mkF(l, "REF_STAFF_NOT_BHYT_REGISTERED", "MEDIUM", `${staff} có đăng ký KCB BHYT nhưng không hiệu lực vào ngày thực hiện ${day}. Đối chiếu trực, cấp cứu, huy động/điều động; chỉ cảnh báo, không tính tiền (bộ quy tắc v2.1).`, null)); continue;
    }
    const dept = deps.deptCodeOf(l);
    if (!dept) { count("DEPT_UNRESOLVED"); continue; }
    const inDept = valid.filter((r) => norm(r.his_dept_code) === norm(dept));
    if (!inDept.length) {
      if (!full) { count("LIST_INCOMPLETE"); continue; }
      assessed++; REG3.forEach((c) => R.ok(c)); findings.push({ ...mkF(l, "REF_STAFF_REG_DEPT_MISMATCH", "MEDIUM", `${staff} đăng ký KCB BHYT tại khoa ${[...new Set(valid.map((r) => r.his_dept_code))].join(", ")}; dòng chi phí ở khoa ${dept} (ngày ${day}). Đối chiếu luân chuyển/tăng cường/trực chưa khai. Chỉ cảnh báo, không tính tiền: Hỏi đáp nghiệp vụ BHYT 2026 Câu 76 chỉ kiểm có tên trong Mẫu 02/DM, thời gian và phạm vi hành nghề, không kiểm khoa.`), amount_at_risk: null }); continue;
    }
    // Khung giờ/thứ — chỉ theo thời điểm BẮT ĐẦU thực hiện (NGAY_TH_YL). Hỏi đáp nghiệp vụ BHYT 2026 Câu 77: bắt đầu trong giờ làm việc đã đăng ký mà kết thúc sau giờ thì KHÔNG từ chối, nên không dùng giờ kết thúc/giờ trả kết quả. Dòng ngoại lệ (trực/tăng cường/luân chuyển) không khai khung giờ nghĩa là cho phép trong kỳ hiệu lực của chính dòng đó.
    const wd = approxDay ? null : isoWeekday(day);
    const at = minutesOf(l.exec_at ?? undefined);
    const evalRow = (r: StaffRegistration): boolean | null => {
      const exception = (r.kind ?? "REGISTERED") !== "REGISTERED";
      const dayOk = r.weekdays.length ? (wd === null ? null : r.weekdays.includes(wd)) : exception ? true : null;
      const from = timeToMin(r.daily_from), to = timeToMin(r.daily_to);
      const clockOk = from === null || to === null ? (exception ? true : null) : at === null ? null : (from < to ? at >= from && at <= to : at >= from || at <= to);
      if (dayOk === false || clockOk === false) return false;
      if (dayOk === null || clockOk === null) return null;
      return true;
    };
    const rows = inDept.map((r) => ({ r, ok: evalRow(r) }));
    const hit = rows.find((x) => x.ok === true);
    if (hit) { assessed++; REG3.forEach((c) => R.ok(c)); if ((hit.r.kind ?? "REGISTERED") !== "REGISTERED" && !rows.some((x) => x.ok === true && (x.r.kind ?? "REGISTERED") === "REGISTERED")) exceptionApplied++; continue; }
    if (rows.some((x) => x.ok === null)) { count("TIME_UNKNOWN"); continue; }
    if (!full) { count("LIST_INCOMPLETE"); continue; }
    assessed++; REG3.forEach((c) => R.ok(c));
    findings.push(mkF(l, "REF_STAFF_REG_TIME_OUTSIDE", "LOW", `${staff} thực hiện ${l.exec_at ?? day} ngoài khung ngày/giờ đăng ký KCB BHYT tại khoa ${dept} (xét theo giờ bắt đầu; bắt đầu trong giờ mà kết thúc sau giờ không bị từ chối, Hỏi đáp nghiệp vụ BHYT 2026 Câu 77). Có thể do trực (Câu 78: giờ trực không phải khai ở Mẫu 02/DM, quỹ không từ chối), cấp cứu (khoản 3 Điều 36 Luật KCB), tăng cường/luân chuyển chưa khai; đối chiếu lịch trực, phân công và đăng ký bổ sung. Chỉ cảnh báo, không tính tiền (bộ quy tắc v2.1).`, null));
  }
  return { findings, coverage: { considered, assessed, noRegistrationData: noData, byReason, exceptionApplied } };
}

const hnorm = (s: unknown) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
const HEAD: Record<string, string[]> = {
  dept: ["ma_khoa"], staff: ["ma_bhxh", "ma_nhan_vien", "ma_bac_si", "ma_nv"], license: ["macchn", "ma_cchn", "so_cchn", "cchn"],
  scope: ["phamvi_cmcb", "pham_vi_cmcb", "ma_pham_vi", "phamvi_cm"], time: ["thoigian_ngay", "thoi_gian_ngay"], week: ["thoigian_tuan", "thoi_gian_tuan"],
  from: ["tu_ngay", "tungay"], to: ["den_ngay", "denngay"], kind: ["loai_dang_ky", "loai_nhan_su", "hinh_thuc", "loai"],
};
const isoDate = (v: unknown): string | null => {
  const t = String(v ?? "").trim().replace(/\.0+$/, "");
  const m = /^(\d{4})(\d{2})(\d{2})$/.exec(t) ?? /^(\d{4})-(\d{2})-(\d{2})/.exec(t);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
};
/**
 * Đọc bảng danh sách nhân sự KCB BHYT (cột: MA_KHOA, MA_BHXH, MACCHN, PHAMVI_CMCB, THOIGIAN_NGAY, THOIGIAN_TUAN, TU_NGAY, DEN_NGAY).
 * CHỈ lấy mã định danh nghề nghiệp — bỏ qua họ tên và mọi cột cá nhân khác. Trả về dòng hợp lệ + số dòng bị bỏ và lý do.
 */
export function parseStaffRegistrationRows(rows: unknown[][]): { items: StaffRegistration[]; skipped: { row: number; reason: string }[]; headerFound: boolean } {
  const h = rows.findIndex((r) => (r ?? []).some((c) => HEAD.dept.includes(hnorm(c))) && (r ?? []).some((c) => HEAD.staff.includes(hnorm(c)) || HEAD.license.includes(hnorm(c))));
  if (h < 0) return { items: [], skipped: [], headerFound: false };
  const header = (rows[h] ?? []).map(hnorm);
  const at = (names: string[]) => header.findIndex((x) => names.includes(x));
  const c = { dept: at(HEAD.dept), staff: at(HEAD.staff), license: at(HEAD.license), scope: at(HEAD.scope), time: at(HEAD.time), week: at(HEAD.week), from: at(HEAD.from), to: at(HEAD.to), kind: at(HEAD.kind) };
  const items: StaffRegistration[] = []; const skipped: { row: number; reason: string }[] = [];
  for (let i = h + 1; i < rows.length; i++) {
    const r = rows[i] ?? [];
    if (!r.some((x) => String(x ?? "").trim())) continue;
    const cell = (k: number) => (k >= 0 ? String(r[k] ?? "").trim() : "");
    const dept = cell(c.dept), staff = cell(c.staff) || cell(c.license);
    if (!dept || !staff) { skipped.push({ row: i + 1, reason: !dept ? "Thiếu MA_KHOA" : "Thiếu mã nhân sự (MA_BHXH/MACCHN)" }); continue; }
    const tw = c.time >= 0 && cell(c.time) ? parseTimeWindow(cell(c.time)) : null;
    if (c.time >= 0 && cell(c.time) && !tw) { skipped.push({ row: i + 1, reason: `Khung giờ "${cell(c.time)}" không đọc được` }); continue; }
    const wd = c.week >= 0 ? parseWeekdays(cell(c.week)) : null;
    const vf = isoDate(cell(c.from)), vt = isoDate(cell(c.to));
    if (vf && vt && vf > vt) { skipped.push({ row: i + 1, reason: "Hiệu lực đảo ngược (từ ngày > đến ngày)" }); continue; }
    const fmt = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
    items.push({ staff_code: staff, license_number: cell(c.license) || null, his_dept_code: dept, scope_code: cell(c.scope) || null, daily_from: tw ? fmt(tw.from) : null, daily_to: tw ? fmt(tw.to) : null, weekdays: wd ?? [], valid_from: vf, valid_to: vt, kind: c.kind >= 0 ? parseRegKind(cell(c.kind)) : "REGISTERED" });
  }
  return { items, skipped, headerFound: true };
}
