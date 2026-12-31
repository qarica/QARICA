import { EvidenceRecorder } from "./bhyt-rule-evidence";
import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";
import { DEPT_MAP_RULE, normGroup, parsePractitionerIds } from "./bhyt-technique-dept";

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
  /** MA_KHOA của XML3 (mã khoa thực hiện, KHÔNG lấy MA_KHOA_XML1); null nếu dòng không có. */
  deptCodeOf: (l: ReviewLine) => string | null;
  /** Mã khoa (đã chuẩn hóa bằng normDeptCode) của Khoa Khám bệnh. */
  examDeptCodes?: ReadonlySet<string>;
  /** Dòng cần người thực hiện đã đăng ký (dịch vụ kỹ thuật, khám). Mặc định: mọi dòng có người thực hiện. */
  needsStaff?: (l: ReviewLine) => boolean;
  /** Danh sách khai PARTIAL/UNKNOWN (chưa chắc đủ nhân sự) thì không kết luận "không có trong Mẫu 02/DM". Sai khoa/ngoài giờ vẫn xét vì người đó có trong danh sách. */
  completeness?: ListCompleteness;
  /** Tên khoa theo mã (đã chuẩn hóa) để lời cảnh báo ghi tên khoa, không chỉ mã. */
  deptNameOf?: (normCode: string) => string | null;
};
const RULES = {
  REF_STAFF_NOT_BHYT_REGISTERED: "Người thực hiện không có trong danh sách nhân sự đăng ký KCB BHYT (Mẫu 02/DM) hoặc ngoài hiệu lực đăng ký tại ngày thực hiện",
  REF_STAFF_REG_DEPT_MISMATCH: "Người thực hiện đăng ký KCB BHYT ở khoa khác với khoa thực hiện trên XML3",
  REF_STAFF_REG_TIME_OUTSIDE: "Thời điểm thực hiện ngoài khung giờ đăng ký KCB BHYT",
} as const;
export const STAFF_REGISTRATION_RULE_LABEL = RULES;

/** Chuẩn hóa mã khoa để so (đặc tả norm_dept): chữ hoa, bỏ số 0 đầu của từng đoạn ("02.13" ≡ "2.13", "K01" giữ nguyên). */
export function normDeptCode(v: string | null | undefined): string {
  return String(v ?? "").trim().toUpperCase().split(".").map((p) => p.replace(/^([A-Z]*)0+(\d+)$/, "$1$2")).join(".");
}
/** Các khoa đăng ký của một dòng Mẫu 02/DM (đặc tả parse_staff_depts): MA_KHOA có thể nhiều mã cách nhau ';'. */
export function parseStaffDepts(v: string | null | undefined): string[] {
  return String(v ?? "").split(";").map((x) => normDeptCode(x)).filter(Boolean);
}
/** MA_DOITUONG_KCB = 2: cấp cứu. */
const isEmergency = (l: ReviewLine) => /^0?2(\.|$)/.test(String(l.kcb_object_code ?? "").trim());
const CLS = new Set(["1", "2", "3"]);

export function runStaffRegistrationChecks(lines: ReviewLine[], deps: StaffRegDeps, rec?: EvidenceRecorder): { findings: FindingDraft[]; coverage: StaffRegCoverage } {
  const findings: FindingDraft[] = [];
  const byReason: Record<string, number> = {};
  const R = rec ?? new EvidenceRecorder();
  const REG3 = Object.keys(RULES);
  R.ran(...REG3, DEPT_MAP_RULE);
  const WHY: Record<string, string> = {
    LIST_INCOMPLETE: "Danh sách nhân sự khai là chưa đầy đủ nên không kết luận người thực hiện chưa đăng ký",
    DEPT_UNRESOLVED: "Dòng không có MA_KHOA của XML3",
    TIME_UNKNOWN: "Dòng thiếu giờ thực hiện hoặc khung giờ đăng ký không đủ để so",
    SERVICE_DATE_MISSING: "Thiếu ngày thực hiện",
  };
  const count = (r: string, rule?: string) => {
    byReason[r] = (byReason[r] ?? 0) + 1;
    for (const c of rule ? [rule] : REG3) { if (r === "NO_REGISTRATION_DATA") R.noRef(c, "Chưa nạp danh sách nhân sự đăng ký KCB BHYT (Mẫu 02/DM)"); else R.noData(c, WHY[r] ?? r); }
  };
  const reg = new Map<string, StaffRegistration[]>();
  for (const r of deps.registrations) { const k = norm(r.staff_code); reg.set(k, [...(reg.get(k) ?? []), r]); }
  for (const r of deps.registrations) if (r.license_number) { const k = norm(r.license_number); if (!reg.has(k)) reg.set(k, []); const arr = reg.get(k)!; if (!arr.includes(r)) arr.push(r); }
  const noData = deps.registrations.length === 0;
  const partial = deps.completeness === "PARTIAL" || deps.completeness === "UNKNOWN";
  let considered = 0, assessed = 0, exceptionApplied = 0;
  const needs = deps.needsStaff ?? (() => true);
  const mkF = (l: ReviewLine, rule: string, risk: FindingDraft["risk_level"], description: string): FindingDraft => ({
    line_id: l.line_id ?? null, case_ref: l.case_ref, patient_code: l.patient_code ?? null, department: l.department, rule_code: rule, issue_type: rule === DEPT_MAP_RULE ? "SAI_MA_DICH_VU" : "CAN_LAM_SANG_LAP", risk_level: risk,
    item_code: l.item_code, item_name: l.item_name, order_date: l.order_date, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff,
    amount_at_risk: 0, description,
  });
  const deptLabel = (code: string | null) => { const c = code ?? ""; const n = deps.deptNameOf?.(normDeptCode(c)); return n ? `${n} (${c})` : c; };
  const who = (id: string) => id.toUpperCase();
  for (const l of lines) {
    const staffRaw = (l.performing_staff ?? "").trim();
    if (!staffRaw || !needs(l)) continue;
    considered++;
    if (noData) { count("NO_REGISTRATION_DATA"); continue; }
    const code = l.item_code ?? "";
    const isK = /\.K\./i.test(code), isKC = /\.[KC]\./i.test(code);
    const ids = parsePractitionerIds(staffRaw);
    // Ngày thực hiện = NGAY_TH_YL; trống thì NGAY_YL (đặc tả REF_STAFF_NOT_BHYT_REGISTERED).
    const day = (l.exec_at ?? l.exec_date ?? l.order_at ?? l.order_date)?.slice(0, 10) ?? null;
    const validAt = (rows: StaffRegistration[]) => (day ? rows.filter((r) => (!r.valid_from || day >= r.valid_from.slice(0, 10)) && (!r.valid_to || day <= r.valid_to.slice(0, 10))) : []);

    // 1) REF_STAFF_NOT_BHYT_REGISTERED (CAO, 0 đ). Bỏ dịch vụ chuyển gửi CLS (.K.): XML3 không bắt buộc người thực hiện.
    if (!isK) {
      if (!day) count("SERVICE_DATE_MISSING", "REF_STAFF_NOT_BHYT_REGISTERED");
      else {
        let hit: string | null = null;
        let skipped = false;
        for (const id of ids) {
          const rows = reg.get(id) ?? [];
          if (!rows.length) { if (partial) { skipped = true; continue; } hit = `Người thực hiện ${who(id)} không có trong Mẫu 02/DM.`; break; }
          if (!validAt(rows).length) { hit = `Người thực hiện ${who(id)} không nằm trong hiệu lực đăng ký tại ngày ${day}.`; break; }
        }
        if (hit) { assessed++; R.ok("REF_STAFF_NOT_BHYT_REGISTERED"); findings.push(mkF(l, "REF_STAFF_NOT_BHYT_REGISTERED", "HIGH", `${hit} Đối chiếu danh sách đã gửi BHXH và trường hợp trực, cấp cứu, huy động/điều động. Chỉ cảnh báo, không tính tiền.`)); }
        else if (skipped) count("LIST_INCOMPLETE", "REF_STAFF_NOT_BHYT_REGISTERED");
        else R.ok("REF_STAFF_NOT_BHYT_REGISTERED");
      }
    }

    // 2) REF_STAFF_REG_DEPT_MISMATCH (TRUNG BÌNH, 0 đ). Khoa so sánh = MA_KHOA của XML3, không lấy XML1. Bỏ .K./.C.
    if (!isKC) {
      const rawDept = deps.deptCodeOf(l);
      const khoa = rawDept ? normDeptCode(rawDept) : "";
      if (!khoa) count("DEPT_UNRESOLVED", "REF_STAFF_REG_DEPT_MISMATCH");
      else {
        let out: FindingDraft | null = null;
        for (const id of ids) {
          const rows = validAt(reg.get(id) ?? []);
          if (!rows.length) continue; // không có/không hiệu lực: đã xét ở REF_STAFF_NOT_BHYT_REGISTERED
          const depts = [...new Set(rows.flatMap((r) => parseStaffDepts(r.his_dept_code)))];
          if (depts.includes(khoa)) { if (rows.some((r) => parseStaffDepts(r.his_dept_code).includes(khoa) && (r.kind ?? "REGISTERED") !== "REGISTERED")) exceptionApplied++; continue; }
          const regText = [...new Set(rows.flatMap((r) => String(r.his_dept_code).split(";").map((x) => x.trim()).filter(Boolean)))].map(deptLabel).join("; ");
          // Bẫy 1: CLS mà XML3 ghi Khoa Khám bệnh (HIS xuất khoa chỉ định) → lỗi ánh xạ dữ liệu, không phải sai khoa đăng ký.
          if (CLS.has(normGroup(l.group_code) ?? "") && deps.examDeptCodes?.has(khoa)) {
            out = mkF(l, DEPT_MAP_RULE, "LOW", `HIS xuất khoa chỉ định (${deptLabel(rawDept)}) cho dịch vụ CLS; người thực hiện thuộc ${regText}.`);
            break;
          }
          // Bẫy 2 (luân phiên Khoa Khám bệnh): khai bằng dòng Mẫu 02/DM có MA_KHOA của Khoa Khám bệnh, loại LUÂN CHUYỂN, kèm hiệu lực; khi đó khoa đã có trong danh sách ở trên.
          out = mkF(l, "REF_STAFF_REG_DEPT_MISMATCH", "MEDIUM", `Người thực hiện ${who(id)} đăng ký KCB BHYT ở ${regText}, nhưng dòng ghi thực hiện tại ${deptLabel(rawDept)}. Chỉ cảnh báo, không tính tiền.`);
          break;
        }
        assessed++; R.ok(out?.rule_code === DEPT_MAP_RULE ? DEPT_MAP_RULE : "REF_STAFF_REG_DEPT_MISMATCH");
        if (out) findings.push(out);
      }
    }

    // 3) REF_STAFF_REG_TIME_OUTSIDE (TRUNG BÌNH, 0 đ). Chỉ so NGAY_TH_YL (không dùng NGAY_KQ, không dùng NGAY_YL); bỏ .K., ca cấp cứu,
    //    và việc trong phiên trực/tăng cường/luân chuyển đã khai (dòng Mẫu 02/DM loại TRỰC… trong hiệu lực).
    if (!isK) {
      const at = minutesOf(l.exec_at ?? undefined);
      if (!l.exec_at || at === null) { count("TIME_UNKNOWN", "REF_STAFF_REG_TIME_OUTSIDE"); continue; }
      if (isEmergency(l)) { R.skip("REF_STAFF_REG_TIME_OUTSIDE", "Ca cấp cứu (MA_DOITUONG_KCB = 2)"); continue; }
      const execDay = l.exec_at.slice(0, 10);
      const wd = isoWeekday(execDay);
      const evalRow = (r: StaffRegistration): boolean | null => {
        const exception = (r.kind ?? "REGISTERED") !== "REGISTERED";
        const wds = r.weekdays ?? []; const dayOk = wds.length ? (wd === null ? null : wds.includes(wd)) : exception ? true : null;
        const from = timeToMin(r.daily_from), to = timeToMin(r.daily_to);
        const clockOk = from === null || to === null ? (exception ? true : null) : (from < to ? at >= from && at <= to : at >= from || at <= to);
        if (dayOk === false || clockOk === false) return false;
        if (dayOk === null || clockOk === null) return null;
        return true;
      };
      let outside: string | null = null; let unknown = false;
      for (const id of ids) {
        const rows = (reg.get(id) ?? []).filter((r) => (!r.valid_from || execDay >= r.valid_from.slice(0, 10)) && (!r.valid_to || execDay <= r.valid_to.slice(0, 10)));
        if (!rows.length) continue;
        const res = rows.map((r) => ({ r, ok: evalRow(r) }));
        if (res.some((x) => x.ok === true)) { if (!res.some((x) => x.ok === true && (x.r.kind ?? "REGISTERED") === "REGISTERED")) exceptionApplied++; continue; }
        if (res.some((x) => x.ok === null)) { unknown = true; continue; }
        outside = `${who(id)} (đăng ký ${rows.map((r) => (r.daily_from && r.daily_to ? `${r.daily_from.slice(0, 5)}–${r.daily_to.slice(0, 5)}` : "không ghi giờ")).filter((v, i, a) => a.indexOf(v) === i).join(", ")})`; break;
      }
      if (outside) { assessed++; R.ok("REF_STAFF_REG_TIME_OUTSIDE"); findings.push(mkF(l, "REF_STAFF_REG_TIME_OUTSIDE", "MEDIUM", `Thời điểm thực hiện ${l.exec_at.replace("T", " ")} nằm ngoài khung giờ đăng ký của ${outside}. Đối chiếu lịch trực/phân công; chỉ cảnh báo, không tính tiền.`)); }
      else if (unknown) count("TIME_UNKNOWN", "REF_STAFF_REG_TIME_OUTSIDE");
      else R.ok("REF_STAFF_REG_TIME_OUTSIDE");
    }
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
