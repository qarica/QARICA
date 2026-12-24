import { EvidenceRecorder } from "./bhyt-rule-evidence";
import { normHeader, parseDate, parseNumber } from "./technique-sources";
import { isOneYearPaper, matchReferralOneYear, oneYearExpiry, referralDayMs } from "./bhyt-referral-one-year";
import type { FindingDraft } from "./bhyt-review-engine";

// Kiểm tra chuẩn dữ liệu XML BHYT theo QĐ 130/4750/3176/1931 và QĐ 3556/QĐ-BYT (sửa đổi trường dữ liệu).
// Hàm thuần: chỉ dùng cột có trong file xuất HIS; cột nào không có thì bỏ qua quy tắc tương ứng. Không hard-code theo bệnh viện:
// lương cơ sở (TLCS) là tham số do người dùng nhập khi rà soát, không đặt cứng trong mã.
export type XmlExtras = {
  case_ref: string; item_code: string; department: string | null; order_date: string | null;
  bed_code: string | null; icd_main: string | null; icd_secondary: string | null;
  icd_other: string | null; loai_kcb: string | null; huyen_cu_tru: string | null;
  t_bncct: number | null; t_bncct_lk: number | null; t_bhtt: number | null; doituong_kcb?: string | null;
  /** undefined = file không có cột; null = có cột nhưng để trống. */
  t_thuoc?: number | null;
  t_vtyt?: number | null;
  t_nguonkhac?: number | null;
  t_bhtt_gdv?: number | null;
  nam_qt?: number | null;
  thang_qt?: number | null;
  so_ngay_dtri?: number | null;
  ma_tai_nan?: number | null;
  ma_benh_yhct?: string | null;
  ma_pttt_qt?: string | null;
  ma_dkbd?: string | null;
  ma_cskcb?: string | null;
  ma_khoa?: string | null;
  ma_khuvuc?: string | null;
  ma_ly_do_vnt?: string | null;
  ma_ttdv?: string | null;
  ngay_vao_noi_tru?: string | null;
  ngay_ra?: string | null;
  ngay_ttoan?: string | null;
  t_tongchi?: number | null; t_tongchi_bh?: number | null; t_bntt?: number | null;
  pp_dieu_tri?: string | null; giay_chuyen_tuyen?: string | null; ma_noi_di?: string | null; ma_noi_den?: string | null; ma_loai_rv?: string | null;
  /** Phiếu chuyển có giá trị 1 năm (Phụ lục III TT 01/2025/TT-BYT): ngày cấp phiếu, loại/hiệu lực phiếu, ngày vào. undefined = file không có cột. */
  ngay_cap_phieu_chuyen?: string | null; loai_phieu_chuyen?: string | null; ngay_vao?: string | null;
};

export const ALIASES = {
  case_ref: ["ma lk", "ma ca", "ma hsba", "ma ho so", "ma dot dieu tri", "ma benh an", "so benh an"],
  item_code: ["ma dich vu", "ma thuoc", "ma vat tu", "ma vtyt", "ma muc", "ma dvkt", "ma"],
  bed_code: ["ma giuong"],
  icd_main: ["ma benh chinh", "ma benh"],
  icd_secondary: ["ma benh kt", "ma benh kem theo"],
  icd_other: ["ma benh khac", "ma benhkhac"],
  loai_kcb: ["ma loai kcb"],
  doituong_kcb: ["ma doituong kcb", "ma doi tuong kcb", "doi tuong kcb"],
  huyen_cu_tru: ["mahuyen cu tru", "ma huyen cu tru"],
  t_bncct: ["t bncct", "tien cung chi tra"],
  t_bncct_lk: ["t bncct lk"],
  t_bhtt: ["t bhtt"],
  t_thuoc: ["t thuoc"],
  t_vtyt: ["t vtyt"],
  t_nguonkhac: ["t nguonkhac"],
  t_bhtt_gdv: ["t bhtt gdv"],
  nam_qt: ["nam qt"],
  thang_qt: ["thang qt"],
  so_ngay_dtri: ["so ngay dtri"],
  ma_tai_nan: ["ma tai nan"],
  ma_benh_yhct: ["ma benh yhct"],
  ma_pttt_qt: ["ma pttt qt"],
  ma_dkbd: ["ma dkbd"],
  ma_cskcb: ["ma cskcb"],
  ma_khoa: ["ma khoa"],
  ma_khuvuc: ["ma khuvuc"],
  ma_ly_do_vnt: ["ma ly do vnt"],
  ma_ttdv: ["ma ttdv"],
  ngay_vao_noi_tru: ["ngay vao noi tru"],
  ngay_ra: ["ngay ra"],
  ngay_ttoan: ["ngay ttoan"],
  t_tongchi: ["t tongchi", "t tongchi bv"],
  t_tongchi_bh: ["t tongchi bh"],
  t_bntt: ["t bntt"],
  pp_dieu_tri: ["pp dieu tri", "phuong phap dieu tri"],
  giay_chuyen_tuyen: ["giay chuyen tuyen", "so giay chuyen tuyen"],
  ma_noi_di: ["ma noi di"],
  ma_noi_den: ["ma noi den"],
  ma_loai_rv: ["ma loai rv", "ma loai ra vien"],
  ngay_cap_phieu_chuyen: ["ngay cap phieu chuyen", "ngay cap giay chuyen tuyen", "ngay cap giay chuyen", "ngay ghi tren phieu chuyen", "ngay cap phieu"],
  loai_phieu_chuyen: ["loai phieu chuyen", "loai giay chuyen tuyen", "hieu luc phieu chuyen", "gia tri phieu chuyen"],
  ngay_vao: ["ngay vao"],
} as const;

const text = (v: unknown) => (v === null || v === undefined ? "" : String(v).trim());

/** Điều 19 NĐ 188/2025/NĐ-CP: tự đến KCB ngoại trú không đúng tuyến hưởng 50% từ ngày này. */
export const DOITUONG_HALF_BENEFIT_FROM = "2026-07-01";

export function locateXmlColumns(header: unknown[]): Partial<Record<keyof typeof ALIASES, number>> {
  const norm = header.map((h) => normHeader(text(h)));
  const out: Partial<Record<keyof typeof ALIASES, number>> = {};
  for (const f of Object.keys(ALIASES) as (keyof typeof ALIASES)[]) {
    for (const a of ALIASES[f]) { const i = norm.indexOf(a); if (i >= 0) { out[f] = i; break; } }
  }
  return out;
}

/** Đọc các cột chuẩn XML (nếu có) cạnh mỗi dòng dữ liệu. Trả về rỗng nếu file không có cột nào thuộc chuẩn XML. */
export function parseXmlExtras(rows: unknown[][], headerRow: number): XmlExtras[] {
  const cols = locateXmlColumns(rows[headerRow] ?? []);
  const xmlOnly = ["t_thuoc", "t_vtyt", "t_nguonkhac", "t_bhtt_gdv", "nam_qt", "thang_qt", "ma_tai_nan", "ma_benh_yhct", "ma_pttt_qt", "ma_dkbd", "ma_cskcb", "ma_khuvuc", "ma_ly_do_vnt", "ma_ttdv", "ngay_vao_noi_tru", "ngay_ttoan", "doituong_kcb", "bed_code", "icd_secondary", "icd_other", "huyen_cu_tru", "t_bncct", "t_bncct_lk", "t_bhtt", "t_tongchi", "t_tongchi_bh", "t_bntt", "pp_dieu_tri", "giay_chuyen_tuyen", "ma_noi_di", "ma_noi_den", "ma_loai_rv", "ngay_cap_phieu_chuyen", "loai_phieu_chuyen"] as const;
  if (cols.case_ref === undefined || !xmlOnly.some((f) => cols[f] !== undefined)) return [];
  const cell = (r: unknown[], f: keyof typeof ALIASES) => (cols[f] === undefined ? "" : text(r[cols[f]!]));
  const str = (r: unknown[], f: keyof typeof ALIASES) => (cols[f] === undefined ? undefined : cell(r, f) || null);
  const out: XmlExtras[] = [];
  for (const r of rows.slice(headerRow + 1)) {
    const num = (f: "t_thuoc" | "t_vtyt" | "t_nguonkhac" | "t_bhtt_gdv" | "nam_qt" | "thang_qt" | "so_ngay_dtri" | "ma_tai_nan" | "t_tongchi" | "t_tongchi_bh" | "t_bntt") => (cols[f] === undefined ? undefined : parseNumber(r?.[cols[f]!]));
    if (!r || !r.some((c) => text(c))) continue;
    const case_ref = cell(r, "case_ref");
    if (!case_ref) continue;
    out.push({
      case_ref, item_code: cell(r, "item_code") || "XML", department: null, order_date: null,
      bed_code: cell(r, "bed_code") || null, icd_main: cell(r, "icd_main") || null, icd_secondary: cell(r, "icd_secondary") || null,
      icd_other: cell(r, "icd_other") || null, loai_kcb: cell(r, "loai_kcb") || null, huyen_cu_tru: cell(r, "huyen_cu_tru") || null,
      t_bncct: cols.t_bncct === undefined ? null : parseNumber(r[cols.t_bncct]), t_bncct_lk: cols.t_bncct_lk === undefined ? null : parseNumber(r[cols.t_bncct_lk]),
      t_bhtt: cols.t_bhtt === undefined ? null : parseNumber(r[cols.t_bhtt]),
      doituong_kcb: cell(r, "doituong_kcb") || null,
      t_thuoc: num("t_thuoc"),
      t_vtyt: num("t_vtyt"),
      t_nguonkhac: num("t_nguonkhac"),
      t_bhtt_gdv: num("t_bhtt_gdv"),
      nam_qt: num("nam_qt"),
      thang_qt: num("thang_qt"),
      so_ngay_dtri: num("so_ngay_dtri"),
      ma_tai_nan: num("ma_tai_nan"),
      ma_benh_yhct: str(r, "ma_benh_yhct"),
      ma_pttt_qt: str(r, "ma_pttt_qt"),
      ma_dkbd: str(r, "ma_dkbd"),
      ma_cskcb: str(r, "ma_cskcb"),
      ma_khoa: str(r, "ma_khoa"),
      ma_khuvuc: str(r, "ma_khuvuc"),
      ma_ly_do_vnt: str(r, "ma_ly_do_vnt"),
      ma_ttdv: str(r, "ma_ttdv"),
      ngay_vao_noi_tru: cols.ngay_vao_noi_tru === undefined ? undefined : parseDate(r[cols.ngay_vao_noi_tru]) || null,
      ngay_ra: cols.ngay_ra === undefined ? undefined : parseDate(r[cols.ngay_ra]) || null,
      ngay_ttoan: cols.ngay_ttoan === undefined ? undefined : parseDate(r[cols.ngay_ttoan]) || null,
      t_tongchi: num("t_tongchi"), t_tongchi_bh: num("t_tongchi_bh"), t_bntt: num("t_bntt"),
      pp_dieu_tri: str(r, "pp_dieu_tri"), giay_chuyen_tuyen: str(r, "giay_chuyen_tuyen"), ma_noi_di: str(r, "ma_noi_di"), ma_noi_den: str(r, "ma_noi_den"), ma_loai_rv: str(r, "ma_loai_rv"),
      ngay_cap_phieu_chuyen: cols.ngay_cap_phieu_chuyen === undefined ? undefined : parseDate(r[cols.ngay_cap_phieu_chuyen]) || null, loai_phieu_chuyen: str(r, "loai_phieu_chuyen"),
      ngay_vao: cols.ngay_vao === undefined ? undefined : parseDate(r[cols.ngay_vao]) || null,
    });
  }
  return out;
}

/** MA_GIUONG theo QĐ 3556: X.Y.ZZZ (X: H/T; Y: 1-4; ZZZ: 001..) hoặc X.Y.ZZZ.MAKHOA khi khoa quá tải chuyển giường. */
export const BED_CODE_RE = /^[HT]\.[1-4]\.\d{3}(\.[A-Za-z0-9_-]+)?$/;
/** Chuẩn cũ (QĐ 4750/3176, cổng giám định đang chạy): 04 ký tự H/T/C/K + số giường 3 chữ số; nhiều giường cách nhau bằng ";". */
export const BED_CODE_LEGACY_RE = /^[HTCK]\d{3}(;[HTCK]\d{3})*$/;
/** Chuẩn dữ liệu áp dụng khi rà soát: "3176" = chuẩn cổng giám định BHYT đang chạy (QĐ 130+4750+3176); "3556" = chuẩn mới (QĐ 3556, đã có hiệu lực nhưng cổng chưa áp dụng). */
/** QĐ 3276/QĐ-BYT (17/10/2025) Phụ lục 1: danh mục MA_DOITUONG_KCB (thay Phụ lục 5 QĐ 2010/QĐ-BYT). */
export const DOITUONG_KCB_CODES = new Set(["1.1", "1.2", "1.3", "1.4", "1.5", "1.6", "1.7", "1.11", "1.12", "1.13", "1.14", "1.15", "1.16", "1.17", "1.18", "2", "3.1", "3.2", "3.3", "3.6", "7", "7.2", "7.3", "7.4", "8", "9", "10"]);
/** Mã tự đến KCB ngoại trú tại cơ sở không đúng tuyến: 01/01/2025–30/6/2026 không được hưởng BHYT, từ 01/7/2026 hưởng 50% (Điều 19 NĐ 188/2025/NĐ-CP). */
export const DOITUONG_REDUCED_BENEFIT = new Set(["1.13", "1.14", "1.18"]);
export type XmlStandard = "3176" | "3556";
/** MA_DOITUONG_KCB: QĐ 3556/3176 cho phép nhiều mã đối tượng đến KBCB, phân cách bằng ";" (tối đa 50 ký tự). */
const splitDoiTuong = (v: string) => v.split(";").map((x) => x.trim()).filter(Boolean);
const splitIcd = (v: string) => v.split(/[;,|\s]+/).map((x) => x.trim()).filter(Boolean);
const base = (e: XmlExtras) => ({ case_ref: e.case_ref, department: e.department, item_code: e.item_code, item_name: null, order_date: e.order_date, amount_at_risk: null as number | null });

export const XML_EXEC_CODES = ["XML_BED_CODE_FORMAT", "XML_ICD_MAIN_MULTIPLE", "XML_ICD_SECONDARY_OVER_12", "XML_FIELD_TOO_LONG", "XML_DOITUONG_KCB_INVALID", "XML_DOITUONG_KCB_REDUCED_BENEFIT", "XML_TOTAL_BALANCE", "XML_PP_DIEU_TRI_BLANK", "XML_TRANSFER_IN_INCOMPLETE", "XML_TRANSFER_OUT_MISMATCH", "REFERRAL_ONE_YEAR_CONDITION_CHECK", "XML_ICD_SEPARATOR", "XML_ICD_OTHER_OVERLAP", "XML_HUYEN_NOT_NULL", "XML_COPAY_OVER_6TLCS", "XML_TOTAL_DRUG_VTYT_NOT_NULL"];
export function runXmlStandardChecks(extras: XmlExtras[], opts: { basicSalary?: number | null; standard?: XmlStandard } = {}, rec?: EvidenceRecorder): FindingDraft[] {
  const R = rec ?? new EvidenceRecorder();
  R.ran(...XML_EXEC_CODES);
  const new3556 = opts.standard === "3556";
  const out: FindingDraft[] = [];
  const caseSeen = new Set<string>();
  for (const e of extras) {
    // Khoảng trắng quanh dấu ";" giữa các mã giường không làm sai định dạng (cùng cách xét với dấu phân cách mã bệnh).
    if (e.bed_code && !(new3556 ? BED_CODE_RE : BED_CODE_LEGACY_RE).test(e.bed_code.trim().replace(/\s*;\s*/g, ";"))) {
      out.push({ ...base(e), rule_code: "XML_BED_CODE_FORMAT", issue_type: "SAI_MA_DICH_VU", risk_level: "MEDIUM", description: new3556 ? `Mã giường "${e.bed_code}" sai định dạng X.Y.ZZZ (H/T . 1–4 . số thứ tự 3 chữ số) theo QĐ 3556.` : `Mã giường "${e.bed_code}" sai định dạng chuẩn hiện hành (QĐ 4750/3176): 04 ký tự H/T/C/K + số giường 3 chữ số, nhiều giường cách nhau bằng ";".` });
    }
    if (e.bed_code) R.ok("XML_BED_CODE_FORMAT");
    const ck = e.case_ref.toLowerCase();
    if (caseSeen.has(ck)) continue;
    caseSeen.add(ck);
    const group = extras.filter((x) => x.case_ref.toLowerCase() === ck);
    const has = (k: keyof XmlExtras) => group.some((x) => x[k] !== undefined);
    const chk = (code: string, present: boolean, why: string) => { if (present) R.ok(code); else R.noData(code, why); };
    const main = group.map((x) => x.icd_main).find(Boolean) ?? null;
    if (main && splitIcd(main).length > 1) {
      out.push({ ...base(e), item_code: "XML1", rule_code: "XML_ICD_MAIN_MULTIPLE", issue_type: "KHAC", risk_level: "MEDIUM", description: `Mã bệnh chính có ${splitIcd(main).length} mã (${splitIcd(main).join(", ")}); chuẩn chỉ cho phép 01 mã bệnh chính.` });
    }
    const sec = group.map((x) => x.icd_secondary).find(Boolean) ?? null;
    chk("XML_ICD_MAIN_MULTIPLE", has("icd_main"), "File thiếu cột MA_BENH_CHINH"); if (sec) R.ok("XML_ICD_SECONDARY_OVER_12");
    chk("XML_FIELD_TOO_LONG", has("icd_main") || has("icd_secondary"), "File thiếu cột mã bệnh");
    if (sec && splitIcd(sec).length > 12) {
      out.push({ ...base(e), item_code: "XML1", rule_code: "XML_ICD_SECONDARY_OVER_12", issue_type: "KHAC", risk_level: "LOW", description: `Có ${splitIcd(sec).length} mã bệnh kèm theo; chuẩn chỉ cho phép tối đa 12.` });
    }
    // Cột H QĐ 3556: MA_BENH_CHINH tối đa 7 ký tự; MA_BENH_KT tối đa 100 ký tự, phân cách ";" (không dùng dấu phẩy); MA_LOAI_KCB tối đa 10 ký tự;
    // MAHUYEN_CU_TRU để null (bỏ cấp huyện); MA_BENH_KHAC (chẩn đoán đã loại trừ) không được trùng mã bệnh chính/kèm theo.
    if (main && main.length > 7 && splitIcd(main).length === 1) out.push({ ...base(e), item_code: "XML1", rule_code: "XML_FIELD_TOO_LONG", issue_type: "KHAC", risk_level: "LOW", description: `MA_BENH_CHINH "${main}" dài ${main.length} ký tự, tối đa 7 (QĐ 3556).` });
    if (sec && sec.length > 100) out.push({ ...base(e), item_code: "XML1", rule_code: "XML_FIELD_TOO_LONG", issue_type: "KHAC", risk_level: "LOW", description: `MA_BENH_KT dài ${sec.length} ký tự, tối đa 100 (QĐ 3556).` });
    const kcb = group.map((x) => x.loai_kcb).find(Boolean) ?? null;
    if (new3556 && kcb && kcb.length > 10) out.push({ ...base(e), item_code: "XML1", rule_code: "XML_FIELD_TOO_LONG", issue_type: "KHAC", risk_level: "LOW", description: `MA_LOAI_KCB "${kcb}" dài ${kcb.length} ký tự, tối đa 10 (QĐ 3556).` });
    const dt = group.map((x) => x.doituong_kcb).find(Boolean) ?? null;
    // Bộ quy tắc v2.1 (QĐ 3556 Bảng 1, Bảng 3): MA_DOITUONG_KCB, MA_GIUONG, GIAY_CHUYEN_TUYEN tối đa 50 ký tự.
    if (new3556) {
      const long50: [string, string | null | undefined][] = [["MA_DOITUONG_KCB", dt], ["GIAY_CHUYEN_TUYEN", group.map((x) => x.giay_chuyen_tuyen).find(Boolean)]];
      for (const [f, v] of long50) if (v && v.length > 50) out.push({ ...base(e), item_code: "XML1", rule_code: "XML_FIELD_TOO_LONG", issue_type: "KHAC", risk_level: "LOW", description: `${f} dài ${v.length} ký tự, tối đa 50 (QĐ 3556).` });
      const bed = [...new Set(group.map((x) => x.bed_code).filter((b): b is string => !!b && b.length > 50))];
      for (const b of bed) out.push({ ...base(e), item_code: "XML3", rule_code: "XML_FIELD_TOO_LONG", issue_type: "KHAC", risk_level: "LOW", description: `MA_GIUONG "${b.slice(0, 60)}…" dài ${b.length} ký tự, tối đa 50 (QĐ 3556).` });
    }
    chk("XML_DOITUONG_KCB_INVALID", !!dt, "Thiếu MA_DOITUONG_KCB"); chk("XML_DOITUONG_KCB_REDUCED_BENEFIT", !!dt, "Thiếu MA_DOITUONG_KCB");
    const dtCodes = dt ? splitDoiTuong(dt) : [];
    const dtBad = dtCodes.filter((c) => !DOITUONG_KCB_CODES.has(c));
    // Mô tả quy tắc: dữ liệu trước 01/7/2025 có thể dùng mã cũ (QĐ 2010) → chỉ báo khi biết ngày vào từ 01/7/2025 hoặc không rõ ngày.
    const dtDate = group.map((x) => x.ngay_vao ?? x.ngay_ra).find(Boolean) ?? null;
    const oldCodesAllowed = !!dtDate && dtDate < "2025-07-01";
    if (dtBad.length && oldCodesAllowed) R.skip("XML_DOITUONG_KCB_INVALID", "Hồ sơ trước 01/7/2025 được dùng mã đối tượng cũ (QĐ 2010)");
    if (dtBad.length && !oldCodesAllowed) out.push({ ...base(e), item_code: "XML1", rule_code: "XML_DOITUONG_KCB_INVALID", issue_type: "KHAC", risk_level: "LOW", description: `MA_DOITUONG_KCB "${dtBad.join(";")}" (trong "${dt}") không có trong danh mục QĐ 3276/QĐ-BYT (17/10/2025). Hồ sơ từ 01/7/2025 phải trích xuất lại theo mã mới; dữ liệu trước mốc này có thể dùng mã cũ (QĐ 2010).` });
    const dtReduced = dtCodes.filter((c) => DOITUONG_REDUCED_BENEFIT.has(c));
    if (dtReduced.length) {
      const bhtt = group.reduce((n, x) => n + (x.t_bhtt ?? 0), 0);
      // Trước 01/7/2026 không được hưởng nên toàn bộ T_BHTT có nguy cơ bị từ chối; từ 01/7/2026 quỹ vẫn trả 50%,
      // phần chênh phụ thuộc mức hưởng đã đề nghị nên chỉ cảnh báo, không gắn tiền. Không rõ ngày thì không gắn tiền.
      const visitDate = group.map((x) => x.ngay_vao ?? x.ngay_ra).find(Boolean) ?? null;
      const beforeHalf = !!visitDate && visitDate < DOITUONG_HALF_BENEFIT_FROM;
      out.push({ ...base(e), item_code: "XML1", rule_code: "XML_DOITUONG_KCB_REDUCED_BENEFIT", issue_type: "KHAC", risk_level: "MEDIUM", amount_at_risk: beforeHalf && bhtt > 0 ? bhtt : null, description: `MA_DOITUONG_KCB ${dtReduced.join(";")}: tự đến KCB ngoại trú không đúng tuyến — từ 01/01/2025 đến 30/6/2026 không được hưởng BHYT, từ 01/7/2026 hưởng 50% chi phí (QĐ 3276/QĐ-BYT; Điều 19 NĐ 188/2025/NĐ-CP). ${beforeHalf ? "Ngày khám trước 01/7/2026: phần quỹ đề nghị thanh toán có nguy cơ bị từ chối." : "Từ 01/7/2026 (hoặc chưa rõ ngày) quỹ vẫn trả 50%: chỉ đối chiếu mức hưởng đã đề nghị, không tính tiền."}` });
    }
    // CV 8216/BHXH-CĐBHYT: cân đối chi phí, PP điều trị, hồ sơ chuyển tuyến (chỉ xét khi file có cột tương ứng).
    const pick = <K extends keyof XmlExtras>(k: K) => group.map((x) => x[k]).find((v) => v !== undefined && v !== null && v !== "") as XmlExtras[K] | undefined;
    // Không ghép ba khoản từ các dòng khác nhau hoặc chọn tùy ý giữa các tổng mâu thuẫn.
    const complete = group.find(x => typeof x.t_tongchi === "number" && typeof x.t_tongchi_bh === "number" && typeof x.t_bntt === "number");
    const conflict = complete && group.some(x => (["t_tongchi", "t_tongchi_bh", "t_bntt"] as const)
      .some(k => typeof x[k] === "number" && x[k] !== complete[k]));
    const totals = conflict ? undefined : complete;
    const otherSrc = group.some((x) => typeof x.t_nguonkhac === "number" && x.t_nguonkhac > 0);
    const tc = totals?.t_tongchi, tbh = totals?.t_tongchi_bh, tbn = totals?.t_bntt;
    chk("XML_TOTAL_BALANCE", !!totals && !otherSrc, otherSrc ? "Có T_NGUONKHAC > 0: công thức T_BNTT đổi theo hướng dẫn T_NGUONKHAC (QĐ 3556), chưa đánh giá được cân đối" : conflict ? "Các dòng cùng mã ca có số tiền mâu thuẫn" : "Thiếu bộ T_TONGCHI/T_TONGCHI_BH/T_BNTT trên cùng dòng");
    chk("XML_PP_DIEU_TRI_BLANK", has("pp_dieu_tri"), "File thiếu cột PP_DIEU_TRI");
    if (!otherSrc && typeof tc === "number" && typeof tbh === "number" && typeof tbn === "number" && Math.abs(tc - tbh - tbn) > 10)
      out.push({ ...base(e), item_code: "XML1", rule_code: "XML_TOTAL_BALANCE", issue_type: "KHAC", risk_level: "MEDIUM", description: `T_TONGCHI ${tc.toLocaleString("vi-VN")} − T_TONGCHI_BH ${tbh.toLocaleString("vi-VN")} = ${(tc - tbh).toLocaleString("vi-VN")}, khác T_BNTT ${tbn.toLocaleString("vi-VN")} (dung sai 10đ).` });
    if (group.some((x) => x.pp_dieu_tri !== undefined) && !pick("pp_dieu_tri"))
      out.push({ ...base(e), item_code: "XML1", rule_code: "XML_PP_DIEU_TRI_BLANK", issue_type: "KHAC", risk_level: "LOW", description: "PP_DIEU_TRI (phương pháp điều trị) để trống." });
    const gct = pick("giay_chuyen_tuyen"), ndi = pick("ma_noi_di");
    if (dtCodes.includes("1.3") && (!gct || !ndi))
      out.push({ ...base(e), item_code: "XML1", rule_code: "XML_TRANSFER_IN_INCOMPLETE", issue_type: "KHAC", risk_level: "MEDIUM", description: `MA_DOITUONG_KCB 1.3 (chuyển đến) nhưng thiếu ${[!gct && "GIAY_CHUYEN_TUYEN", !ndi && "MA_NOI_DI"].filter(Boolean).join(", ")}.` });
    // QĐ 3556 cho ghi số phiếu hẹn khám lại ở GIAY_CHUYEN_TUYEN và MA_NOI_DI khi khám lại theo giấy hẹn/lĩnh thuốc tại TYT xã: theo chuẩn này không phân biệt được đúng sai, không báo.
    else if (!new3556 && dt && !dtCodes.includes("1.3") && group.some((x) => x.giay_chuyen_tuyen !== undefined || x.ma_noi_di !== undefined) && (gct || ndi))
      out.push({ ...base(e), item_code: "XML1", rule_code: "XML_TRANSFER_IN_INCOMPLETE", issue_type: "KHAC", risk_level: "LOW", description: `Có ${[gct && "GIAY_CHUYEN_TUYEN", ndi && "MA_NOI_DI"].filter(Boolean).join(", ")} nhưng MA_DOITUONG_KCB là ${dt} (không phải 1.3 chuyển đến). Có thể hợp lệ: QĐ 3556 cho ghi số phiếu hẹn khám lại ở GIAY_CHUYEN_TUYEN và ghi MA_NOI_DI khi khám lại theo giấy hẹn hoặc lĩnh thuốc tại TYT xã — chỉ đối chiếu, không kết luận sai.` });
    chk("XML_TRANSFER_IN_INCOMPLETE", !!dt, "Thiếu MA_DOITUONG_KCB");
    const nden = pick("ma_noi_den"), rv = pick("ma_loai_rv");
    chk("XML_TRANSFER_OUT_MISMATCH", has("ma_noi_den") && has("ma_loai_rv"), "File thiếu cột MA_NOI_DEN hoặc MA_LOAI_RV");
    if (gct) chk("REFERRAL_ONE_YEAR_CONDITION_CHECK", has("ngay_cap_phieu_chuyen") || has("loai_phieu_chuyen"), "File thiếu cột ngày cấp/loại phiếu chuyển");
    if (group.some((x) => x.ma_noi_den !== undefined) && group.some((x) => x.ma_loai_rv !== undefined)) {
      // MA_LOAI_RV (QĐ 3556/3176): 2 = chuyển tuyến/chuyển cơ sở theo yêu cầu chuyên môn; 5 = chuyển tuyến/chuyển cơ sở theo yêu cầu người bệnh — cả hai đều phải có MA_NOI_DEN.
      const rvT = rv?.trim(), isTransfer = rvT === "2" || rvT === "5";
      if (isTransfer && !nden) out.push({ ...base(e), item_code: "XML1", rule_code: "XML_TRANSFER_OUT_MISMATCH", issue_type: "KHAC", risk_level: "MEDIUM", description: `MA_LOAI_RV = ${rvT} (chuyển tuyến/chuyển cơ sở KBCB) nhưng MA_NOI_DEN để trống.` });
      else if (nden && !isTransfer) out.push({ ...base(e), item_code: "XML1", rule_code: "XML_TRANSFER_OUT_MISMATCH", issue_type: "KHAC", risk_level: "MEDIUM", description: `Có MA_NOI_DEN "${nden}" nhưng MA_LOAI_RV = ${rv ?? "trống"} (không phải 2 hoặc 5 chuyển tuyến/chuyển cơ sở KBCB).` });
    }
    // Phiếu chuyển cơ sở KBCB có giá trị 1 năm (Phụ lục III TT 01/2025/TT-BYT). Chỉ đánh giá khi file có cột ngày cấp phiếu hoặc loại phiếu.
    if (gct && group.some((x) => x.ngay_cap_phieu_chuyen !== undefined || x.loai_phieu_chuyen !== undefined)) {
      const issued = pick("ngay_cap_phieu_chuyen") ?? null, kind = pick("loai_phieu_chuyen") ?? null, visit = pick("ngay_vao") ?? null;
      // Có cột loại phiếu nhưng ô trống = phiếu thường; không có cột loại phiếu = chưa biết (vẫn nhắc thiếu ngày cấp).
      const oneYear = isOneYearPaper(kind) ?? (group.some((x) => x.loai_phieu_chuyen !== undefined) ? false : null);
      const ref = (d: Omit<FindingDraft, "case_ref" | "department" | "item_code" | "item_name" | "order_date" | "amount_at_risk">) => out.push({ ...base(e), item_code: "XML1", ...d } as FindingDraft);
      if (oneYear === false) { /* phiếu thường (không phải 1 năm): không thuộc quy tắc này */ }
      else if (!issued) ref({ rule_code: "REFERRAL_ONE_YEAR_CONDITION_CHECK", issue_type: "KHAC", risk_level: "LOW", description: `Có phiếu chuyển ${gct} nhưng thiếu ngày cấp phiếu: chưa đánh giá được hiệu lực 1 năm và điều kiện bệnh — thiếu dữ liệu, cần rà soát hồ sơ (không kết luận sai).` });
      else {
        const exp = oneYearExpiry(issued);
        if (oneYear === true || oneYear === null) {
          if (visit && exp && referralDayMs(visit) >= referralDayMs(exp) && oneYear === true)
            ref({ rule_code: "REFERRAL_ONE_YEAR_CONDITION_CHECK", issue_type: "KHAC", risk_level: "LOW", description: `Phiếu chuyển ${gct} cấp ${issued} chỉ có giá trị đến hết ${exp}, nhưng ngày vào ${visit} đã quá 1 năm.` });
          if (visit && oneYear === true && referralDayMs(visit) < referralDayMs(issued))
            ref({ rule_code: "REFERRAL_ONE_YEAR_CONDITION_CHECK", issue_type: "KHAC", risk_level: "LOW", description: `Ngày vào ${visit} sớm hơn ngày cấp phiếu chuyển ${issued}.` });
          // Chỉ đối chiếu danh mục bệnh khi file ghi rõ đây là phiếu 1 năm.
          if (oneYear === true) {
            const hit = matchReferralOneYear(main);
            if (!hit) ref({ rule_code: "REFERRAL_ONE_YEAR_CONDITION_CHECK", issue_type: "KHAC", risk_level: "LOW", description: `Phiếu chuyển 1 năm ${gct} nhưng mã bệnh chính ${main ?? "(trống)"} không thuộc danh mục bệnh được dùng phiếu 1 năm (Phụ lục III TT 01/2025/TT-BYT, mục 37 theo Phụ lục II). Đối chiếu hồ sơ: bệnh còn đang điều trị đặc hiệu, không phải cấp cứu/cấp tính, và mã đúng.` });
            else if (hit.condition) ref({ rule_code: "REFERRAL_ONE_YEAR_CONDITION_CHECK", issue_type: "KHAC", risk_level: "LOW", description: `Mã bệnh ${main} thuộc danh mục phiếu 1 năm (STT ${hit.stt}) nhưng có điều kiện: ${hit.condition}. Rà soát hồ sơ xem đã đủ điều kiện. Phiếu không áp dụng khi người bệnh đã điều trị ổn định/không có chỉ định điều trị đặc hiệu hoặc bệnh thuộc tình trạng cấp cứu, cấp tính.` });
          }
        }
      }
    }
    const other = group.map((x) => x.icd_other).find(Boolean) ?? null;
    chk("XML_ICD_SEPARATOR", has("icd_secondary") || has("icd_other"), "File thiếu cột mã bệnh kèm theo");
    if (new3556 && other) R.ok("XML_ICD_OTHER_OVERLAP");
    // Chỉ chấp nhận ";" làm dấu phân cách (khoảng trắng quanh ";" được bỏ qua); dấu phẩy, "|" hoặc khoảng trắng giữa hai mã là sai.
    const badSep = (v: string | null) => !!v && /[,|\s]/.test(v.trim().replace(/\s*;\s*/g, ";"));
    if (badSep(sec) || badSep(other)) out.push({ ...base(e), item_code: "XML1", rule_code: "XML_ICD_SEPARATOR", issue_type: "KHAC", risk_level: "LOW", description: "Mã bệnh kèm theo/mã bệnh khác phải phân cách bằng dấu chấm phẩy (;), không dùng dấu phẩy, dấu | hoặc khoảng trắng (QĐ 3556)." });
    if (new3556 && other) {
      const confirmed = new Set([...(main ? splitIcd(main) : []), ...(sec ? splitIcd(sec) : [])].map((c) => c.toUpperCase()));
      const dup = splitIcd(other).filter((c) => confirmed.has(c.toUpperCase()));
      if (dup.length) out.push({ ...base(e), item_code: "XML1", rule_code: "XML_ICD_OTHER_OVERLAP", issue_type: "KHAC", risk_level: "MEDIUM", description: `MA_BENH_KHAC (chẩn đoán nghi ngờ đã loại trừ) trùng mã đã xác định: ${dup.join(", ")}. Cần xem lại hồ sơ (QĐ 3556).` });
    }
    const huyen = group.map((x) => x.huyen_cu_tru).find(Boolean) ?? null;
    if (new3556) chk("XML_HUYEN_NOT_NULL", has("huyen_cu_tru"), "File thiếu cột MAHUYEN_CU_TRU");
    if (new3556 && huyen) out.push({ ...base(e), item_code: "XML1", rule_code: "XML_HUYEN_NOT_NULL", issue_type: "KHAC", risk_level: "LOW", description: `MAHUYEN_CU_TRU = "${huyen}" nhưng QĐ 3556 yêu cầu để giá trị null (chỉ ghi mã tỉnh và mã xã mới).` });
    // Bộ quy tắc v2.1 (mới): QĐ 3556 sửa Bảng 1 STT 46, 47 — T_THUOC và T_VTYT phải để null (kể cả không ghi 0).
    if (new3556) chk("XML_TOTAL_DRUG_VTYT_NOT_NULL", has("t_thuoc") || has("t_vtyt"), "File không có cột T_THUOC/T_VTYT");
    if (new3556) {
      const filled = (["t_thuoc", "t_vtyt"] as const).map((f) => [f, group.map((x) => x[f]).find((v) => v !== null && v !== undefined)] as const).filter(([, v]) => v !== undefined);
      if (filled.length) out.push({ ...base(e), item_code: "XML1", rule_code: "XML_TOTAL_DRUG_VTYT_NOT_NULL", issue_type: "KHAC", risk_level: "LOW", description: `${filled.map(([f, v]) => `${f.toUpperCase()} = ${v}`).join(", ")} nhưng QĐ 3556 (Bảng 1 STT 46, 47) yêu cầu để giá trị null, kể cả khi bằng 0. Cập nhật bộ trích xuất XML1 trên HIS.` });
    }
    const cc = group.map((x) => x.t_bncct).find((v) => v !== null && v !== undefined) ?? null;
    const lk = group.map((x) => x.t_bncct_lk).find((v) => v !== null && v !== undefined) ?? null;
    const cap = opts.basicSalary && opts.basicSalary > 0 ? 6 * opts.basicSalary : null;
    if (new3556) { if (cap === null) R.noRef("XML_COPAY_OVER_6TLCS", "Chưa có mức lương cơ sở hiệu lực"); else if (cc === null || lk === null) R.noData("XML_COPAY_OVER_6TLCS", "Thiếu T_BNCCT hoặc T_BNCCT_LK"); else R.ok("XML_COPAY_OVER_6TLCS"); }
    if (new3556 && cap !== null && cc !== null && lk !== null && cc + lk > cap) {
      const over = cc + lk - cap;
      // Phần vượt là tiền quỹ phải trả thêm cho người bệnh (nếu đủ 5 năm liên tục), không phải khoản bị từ chối: không gắn tiền.
      out.push({ ...base(e), item_code: "XML1", rule_code: "XML_COPAY_OVER_6TLCS", issue_type: "KHAC", risk_level: "MEDIUM", amount_at_risk: null,
        description: `Cùng chi trả lũy kế (${(cc + lk).toLocaleString("vi-VN")}) vượt 6 tháng lương cơ sở (${cap.toLocaleString("vi-VN")}). Điều kiện "tham gia BHYT liên tục từ đủ 5 năm" KHÔNG có trong dữ liệu file, cần đối chiếu. Nếu đủ 5 năm: T_BNCCT phải = 6 TLCS − T_BNCCT_LK và phần dư ${over.toLocaleString("vi-VN")} chuyển vào T_BHTT (QĐ 3556).` });
    }
  }
  return out;
}

/** Bệnh mạn tính (ĐTĐ E10–E14, THA I10–I15) ghi MA_LOAI_KCB "01" từ 3 lượt/người (CV 8216/BHXH-CĐBHYT; QĐ 1804: 01 khám bệnh, 02 ĐT ngoại trú, 05 bệnh dài ngày, 08 có DVKT/thuốc). Cảnh báo đối chiếu, gắn từ lượt thứ 3. */
export function runChronicVisitTypeChecks(extras: XmlExtras[], patientOfCase: Map<string, string>, rec?: EvidenceRecorder): FindingDraft[] {
  const R = rec ?? new EvidenceRecorder();
  R.ran("XML_CHRONIC_VISIT_TYPE_01");
  const seen = new Set<string>();
  const perPatient = new Map<string, XmlExtras[]>();
  for (const e of extras) {
    const ck = e.case_ref.toLowerCase();
    if (seen.has(ck)) continue;
    const group = extras.filter((x) => x.case_ref.toLowerCase() === ck);
    const kcb = group.map((x) => x.loai_kcb).find(Boolean)?.trim();
    const icd = (group.map((x) => x.icd_main).find(Boolean) ?? "").trim().toUpperCase();
    const p = patientOfCase.get(ck);
    seen.add(ck);
    if (/^(E1[0-4]|I1[0-5])/.test(icd)) { if (!p) R.noData("XML_CHRONIC_VISIT_TYPE_01", "Thiếu mã người bệnh"); else if (!kcb) R.noData("XML_CHRONIC_VISIT_TYPE_01", "Thiếu MA_LOAI_KCB"); else R.ok("XML_CHRONIC_VISIT_TYPE_01"); }
    if (!p || (kcb ? kcb.replace(/^0+(?=\d)/, "").padStart(2, "0") : "") !== "01" || !/^(E1[0-4]|I1[0-5])/.test(icd)) continue;
    perPatient.set(p, [...(perPatient.get(p) ?? []), e]);
  }
  const out: FindingDraft[] = [];
  for (const [p, list] of perPatient) {
    list.slice(2).forEach((e, i) => out.push({ ...base(e), item_code: "XML1", rule_code: "XML_CHRONIC_VISIT_TYPE_01", issue_type: "KHAC", risk_level: "LOW",
      description: `Bệnh mạn tính ghi MA_LOAI_KCB "01" ở lượt thứ ${i + 3}/${list.length} của người bệnh ${p}. Đối chiếu có phải khám bệnh thông thường hay là điều trị ngoại trú/bệnh dài ngày (02, 05, 08).` }));
  }
  return out;
}
