import { normDeptKey } from "./bhyt-review-engine";
import { fetchAllRows } from "./bhyt-async";

// Mã khoa trong dữ liệu HIS/XML (MA_KHOA, ví dụ "K03") → tên khoa của tổ chức. Cấu hình theo tổ chức (bảng bhyt_department_codes), không viết cứng.

/** Tách mã khoa khỏi ô khoa: "K03", "k03 - Khoa Nội", "K03: Khoa Nội", "K03 Khoa Nội". Trả về mã (chữ thường) hoặc null. */
export function leadingDeptCode(raw: string | null | undefined): string | null {
  const t = String(raw ?? "").trim();
  if (!t) return null;
  const m = /^([A-Za-z]{1,3}\d{1,4}[A-Za-z]?)(?=$|[\s:;,\-–.])/.exec(t);
  return m ? m[1].toLowerCase() : null;
}

/** Khóa so sánh mã khoa: chữ thường, bỏ số 0 đầu của từng đoạn ("02.03" ≡ "2.03" ≡ 2.03; "K03" ≡ "k3") — ô số trong Excel làm mất số 0 đầu. */
export function deptCodeKey(raw: string): string {
  return raw.trim().toLowerCase().split(".").map((p) => p.replace(/^([a-z]*)0+(?=\d)/, "$1")).join(".");
}
/** Đổi ô khoa của file thành tên khoa (chữ thường) nếu ô là/đứng đầu bằng một mã đã cấu hình; ngược lại giữ nguyên ô. */
export function translateDeptCode(raw: string | null | undefined, codeToName: ReadonlyMap<string, string>): string | null {
  if (raw === null || raw === undefined) return null;
  const whole = String(raw).trim().toLowerCase();
  if (codeToName.has(whole)) return codeToName.get(whole)!;
  const code = leadingDeptCode(raw);
  if (code && codeToName.has(code)) return codeToName.get(code)!;
  // So khớp mã đã chuẩn hóa số 0 đầu (chỉ khi ô trông như một mã, không phải tên khoa).
  if (/^[a-z]{0,3}\d+(\.\d+)*$/.test(whole)) { const k = deptCodeKey(whole); for (const [c, n] of codeToName) if (deptCodeKey(c) === k) return n; }
  return String(raw);
}

export type DeptCodeRow = { code: string; name: string; from: string | null; to: string | null };
/** Đọc đủ (phân trang) cấu hình mã khoa kèm kỳ hiệu lực; lỗi truy vấn → ném lỗi rõ thay vì coi như không có cấu hình. */
export async function loadDeptCodeRows(admin: any, organizationId: string): Promise<DeptCodeRow[]> {
  const data = await fetchAllRows<any>("cấu hình mã khoa", (a, b) => admin.from("bhyt_department_codes").select("his_code,effective_from,effective_to,departments(name)").eq("organization_id", organizationId).order("id").range(a, b));
  const out: DeptCodeRow[] = [];
  for (const r of data) { const name = Array.isArray(r.departments) ? r.departments[0]?.name : r.departments?.name; if (name) out.push({ code: String(r.his_code).trim().toLowerCase(), name: String(name).trim().toLowerCase(), from: r.effective_from ? String(r.effective_from).slice(0, 10) : null, to: r.effective_to ? String(r.effective_to).slice(0, 10) : null }); }
  return out;
}
/** Map mã → tên khoa hiệu lực tại `date` (ISO). Có `date`: bỏ mã chưa hiệu lực / đã hết hiệu lực (→ không nhận dạng, không kết luận theo khoa). Không có `date`: dùng mọi mã (thiếu ngày dịch vụ thì không áp hiệu lực). Mã thiếu kỳ hiệu lực coi là không giới hạn (không bổ sung ngày giả định). */
export function deptCodeMapAt(rows: readonly DeptCodeRow[], date?: string | null): Map<string, string> {
  const m = new Map<string, string>();
  for (const r of rows) { if (date && ((r.from && date < r.from) || (r.to && date > r.to))) continue; m.set(r.code, r.name); }
  return m;
}
/** Đọc cấu hình mã khoa của tổ chức thành Map(mã chữ thường → tên khoa chữ thường), không xét hiệu lực. */
export async function loadDeptCodeMap(admin: any, organizationId: string): Promise<Map<string, string>> {
  return deptCodeMapAt(await loadDeptCodeRows(admin, organizationId));
}

/** Số giường thực kê theo tên khoa (đã chuẩn hóa nameKey), cộng các mã HIS cùng trỏ về một khoa. Rỗng nếu chưa nạp Mẫu 01. */
export async function loadBedsByDept(admin: any, organizationId: string): Promise<Map<string, number>> {
  const data = await fetchAllRows<any>("số giường theo khoa", (a, b) => admin.from("bhyt_department_codes").select("beds_actual,departments(name)").eq("organization_id", organizationId).not("beds_actual", "is", null).order("id").range(a, b));
  const m = new Map<string, number>();
  for (const r of (data ?? []) as any[]) {
    const name = Array.isArray(r.departments) ? r.departments[0]?.name : r.departments?.name;
    const beds = Number(r.beds_actual);
    if (!name || !Number.isFinite(beds) || beds <= 0) continue;
    const key = normDeptKey(String(name)); m.set(key, (m.get(key) ?? 0) + beds);
  }
  return m;
}

// ---- Mẫu 01 (hồ sơ cơ sở KCB gửi BHXH): MA_KHOA, TEN_KHOA, BAN_KHAM, GIUONG_PD, GIUONG_TK, GIUONG_HSTC, GIUONG_HSCC, TU_NGAY, DEN_NGAY, MA_CSKCB ----
export type FacilityDept = { his_code: string; his_name: string | null; kind: "KHOA" | "CHUYEN_KHOA"; exam_tables: number | null; beds_approved: number | null; beds_actual: number | null; beds_hstc: number | null; beds_hscc: number | null; effective_from: string | null; effective_to: string | null; facility_code: string | null };

const norm = (s: unknown) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const toInt = (v: unknown): number | null => { const t = String(v ?? "").trim().replace(/\.0+$/, ""); if (t === "") return null; const n = Number(t); return Number.isFinite(n) ? Math.round(n) : null; };
const toIso = (v: unknown): string | null => { const t = String(v ?? "").trim().replace(/\.0+$/, ""); const m = /^(\d{4})(\d{2})(\d{2})$/.exec(t); return m ? `${m[1]}-${m[2]}-${m[3]}` : /^\d{4}-\d{2}-\d{2}/.test(t) ? t.slice(0, 10) : null; };

/** Đọc file Mẫu 01. Trả về danh sách khoa/chuyên khoa; rỗng nếu không thấy cột MA_KHOA. */
export function parseFacilityDepartments(rows: unknown[][]): FacilityDept[] {
  const h = rows.findIndex((r) => (r ?? []).some((c) => norm(c) === "ma khoa"));
  if (h < 0) return [];
  const header = (rows[h] ?? []).map(norm);
  const at = (name: string) => header.indexOf(name);
  const c = { code: at("ma khoa"), name: at("ten khoa"), bk: at("ban kham"), pd: at("giuong pd"), tk: at("giuong tk"), hstc: at("giuong hstc"), hscc: at("giuong hscc"), from: at("tu ngay"), to: at("den ngay"), fac: at("ma cskcb") };
  const out: FacilityDept[] = []; const seen = new Set<string>();
  for (const r of rows.slice(h + 1)) {
    const code = String(r?.[c.code] ?? "").trim();
    if (!code || seen.has(code.toLowerCase())) continue;
    seen.add(code.toLowerCase());
    const cell = (i: number) => (i < 0 ? undefined : r[i]);
    out.push({
      his_code: code.slice(0, 40), his_name: String(cell(c.name) ?? "").trim().slice(0, 200) || null, kind: /^[A-Za-z]{1,3}\d{1,4}[A-Za-z]?$/.test(code) ? "KHOA" : "CHUYEN_KHOA",
      exam_tables: toInt(cell(c.bk)), beds_approved: toInt(cell(c.pd)), beds_actual: toInt(cell(c.tk)), beds_hstc: toInt(cell(c.hstc)), beds_hscc: toInt(cell(c.hscc)),
      effective_from: toIso(cell(c.from)), effective_to: toIso(cell(c.to)), facility_code: String(cell(c.fac) ?? "").trim().slice(0, 20) || null,
    });
  }
  return out;
}

/** Gợi ý khoa của tổ chức cho từng mã theo tên (bỏ tiền tố Khoa/Phòng, dấu, gạch nối); chỉ gợi ý khi khớp duy nhất. */
export function suggestDepartment(hisName: string | null, departments: { id: string; name: string }[]): string | null {
  if (!hisName) return null;
  const key = (s: string) => norm(s).replace(/^(khoa|phong|don vi|to) /, "");
  const k = key(hisName);
  const hits = departments.filter((d) => key(d.name) === k);
  return hits.length === 1 ? hits[0].id : null;
}

export type BedRow = { dept: string; beds: number; from: string | null; to: string | null };
/** Số giường thực kê theo khoa kèm kỳ hiệu lực (effective_from/to của mã HIS). Lỗi truy vấn → ném lỗi rõ. */
export async function loadBedRows(admin: any, organizationId: string): Promise<BedRow[]> {
  const data = await fetchAllRows<any>("số giường theo khoa (hiệu lực)", (a, b) => admin.from("bhyt_department_codes").select("beds_actual,effective_from,effective_to,departments(name)").eq("organization_id", organizationId).not("beds_actual", "is", null).order("id").range(a, b));
  const out: BedRow[] = [];
  for (const r of (data ?? []) as any[]) {
    const name = Array.isArray(r.departments) ? r.departments[0]?.name : r.departments?.name;
    const beds = Number(r.beds_actual);
    if (!name || !Number.isFinite(beds) || beds <= 0) continue;
    out.push({ dept: normDeptKey(String(name)), beds, from: r.effective_from ? String(r.effective_from).slice(0, 10) : null, to: r.effective_to ? String(r.effective_to).slice(0, 10) : null });
  }
  return out;
}
/** Tổng giường thực kê của khoa tại ngày `day` (ISO); dòng không có kỳ hiệu lực luôn có hiệu lực. null = không có cấu hình giường cho khoa tại ngày đó (không kết luận). */
export function bedsAtDay(rows: readonly BedRow[], deptKey: string, day: string): number | null {
  let total = 0, any = false;
  for (const r of rows) { if (r.dept !== deptKey) continue; if ((r.from && day < r.from) || (r.to && day > r.to)) continue; total += r.beds; any = true; }
  return any ? total : null;
}
