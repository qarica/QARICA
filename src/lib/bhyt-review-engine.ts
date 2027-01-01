import { EvidenceRecorder } from "./bhyt-rule-evidence";
import { icdContraAdvice, icdMismatchAdvice, icdMissingAdvice } from "./bhyt-icd-advice";
import { doneDay, sameDoneDay } from "./bhyt-same-day";
import { maNhomKind } from "./bhyt-ma-nhom";
import { normHeader, parseNumber, parseDate, parseDateTime } from "./technique-sources";
import { periodWall } from "./bhyt-bed-time-sources";
import type { IssueType, RiskLevel } from "./bhyt-review";
import { checkTechniqueDept, type TechDeptContext } from "./bhyt-technique-dept";

// Bộ máy rà soát rủi ro BHYT từ file xuất HIS. Hàm thuần (không đọc DB) để kiểm thử; dữ liệu tra cứu do API nạp vào ResolverContext.
// KHÔNG lưu và KHÔNG yêu cầu định danh người bệnh: chỉ dùng mã ca/mã HSBA nội bộ.
export type ReviewLine = {
  /** Cột riêng của file nguồn. Không suy ra tổng hoặc phương thức thanh toán từ các cột này. */
  other_source_nsnn?: number | null;
  other_source_vtnn?: number | null;
  other_source_vttn?: number | null;
  other_source_cl?: number | null;
  fund_paid_gdv?: number | null;
  payment_qt?: string | null;
  /** XML2/3: giữ riêng mã YHCT, thông tin thuốc và kỹ thuật. */
  traditional_diagnosis?: string | null;
  preparation_code?: string | null;
  drug_facility_code?: string | null;
  dose_text?: string | null;
  usage_text?: string | null;
  registration_number?: string | null;
  supply_package?: string | null;
  fuel_code?: string | null;
  product_model?: string | null;
  scope_code?: number | null;
  payment_source_code?: number | null;
  wound_code?: number | null;
  anesthesia_code?: number | null;
  service_location_code?: number | null;
  /** XML5.PHAU_THUAT của cùng MA_LK (mô tả cách thức phẫu thuật, thủ thuật trong tường trình), ghép vào dòng chi phí khi file có Bảng 5. */
  surgery_text?: string | null;
  /** MA_DOITUONG_KCB (XML1; 2 = cấp cứu). */ kcb_object_code?: string | null; /** NGAY_VAO_NOI_TRU (XML1/XML0): thời điểm vào nội trú. */ inpatient_admit_date?: string | null; inpatient_admit_at?: string | null; /** Khoa đặt giường thực tế (tên chữ thường), máy chủ tính từ hậu tố nằm nhờ của MA_GIUONG hoặc MA_KHOA XML3; null = không xác định. */ bed_department?: string | null;
  visit_id?: string | null; service_code_column?: boolean; /** Chỉ tiêu thuốc/VTYT theo QĐ 3556 (chỉ nạp; quy tắc dùng khi có căn cứ): đường dùng (DUONG_DUNG), dạng bào chế (DANG_BAO_CHE), hàm lượng (HAM_LUONG), đơn vị tính, cờ tái sử dụng VTYT (TAI_SU_DUNG), thông tin thầu (TT_THAU). null = không có cột/ô trống. */ route?: string | null; dosage_form?: string | null; strength?: string | null; unit_name?: string | null; reuse_flag?: string | null; tender_info?: string | null; /** Nguồn gốc của `amount`: "BH" = cột THANH_TIEN_BH/BHYT; "BV" = cột THANH_TIEN_BV (giá bệnh viện); "UNKNOWN" = cột tên khác (THANH_TIEN/TONG_TIEN…). Quyết định có được suy ra phần quỹ từ T_BHTT/THANH_TIEN_BH hay không. */ amount_basis?: "BH" | "BV" | "UNKNOWN"; /** Nguồn của `unit_price` (theo tên cột): BV = DON_GIA_BV (giá bệnh viện) — KHÔNG dùng thay giá BHYT khi tính tiền. */ unit_price_basis?: "BH" | "BV" | "UNKNOWN"; /** Các khái niệm tiền theo chuẩn dữ liệu (QĐ 130/3176/3556) — KHÔNG đồng nhất: THANH_TIEN_BV (giá bệnh viện), `amount` (ưu tiên THANH_TIEN_BH: giá BHYT × tỷ lệ), T_BHTT (quỹ BHYT), T_BNCCT (người bệnh cùng chi trả), T_BNTT (người bệnh tự trả), T_NGUONKHAC (nguồn khác), TYLE_TT_BH (tỷ lệ thanh toán BHYT của dịch vụ, khác TYLE_TT_DV). null = file không có cột. */ hospital_amount?: number | null; fund_paid?: number | null; copay?: number | null; patient_paid?: number | null; other_source?: number | null; bh_ratio?: number | null; /** MA_PTTT (XML2/XML3): 1 = thanh toán theo phí dịch vụ; mã khác (định suất/DRG/…) thì số tiền theo dòng KHÔNG áp dụng công thức phí dịch vụ. null = file không có cột hoặc giá trị không phải một chữ số. */ pay_method?: string | null; /** T_TRANTT (XML3). Hai phiên bản định nghĩa (QĐ 3556 sửa đổi chuẩn dữ liệu): bản cũ = trần thanh toán gói VTYT trong một lần thực hiện DVKT (45 tháng lương cơ sở, TT 04/2017); bản sửa đổi = MỨC THANH TOÁN BHYT của VTYT (DON_GIA_BH = T_TRANTT nếu DON_GIA_BV > T_TRANTT, ngược lại = DON_GIA_BV). Chưa quy tắc nào dùng để kết luận tiền; null = không có/để trống. */ max_pay?: number | null; /** Thời điểm THỰC HIỆN dịch vụ (NGAY_TH_YL) — khác ngày/giờ chỉ định (NGAY_YL). null = file không có cột này; KHÔNG được thay bằng giờ chỉ định khi kết luận theo thời điểm thực hiện. */ exec_date?: string | null; exec_at?: string | null; /** Kỳ TU_NGAY+TU_GIO → DEN_NGAY+DEN_GIO ("YYYY-MM-DD HH:MM"); chỉ có ở file đã xử lý, null nếu thiếu ngày hoặc giờ. Xem bhyt-bed-time-sources.ts. */ period_from_at?: string | null; period_to_at?: string | null; /** Mã chi phí nguồn (cột ID_CP/ID chi phí) khi file có: nhiều dòng file có thể cùng một chi phí nguồn (file tách theo ngày thống kê) → phát hiện cùng quy tắc trên các dòng đó chỉ tính một lần. */ cost_line_id?: string | null; /** Định danh DUY NHẤT, ỔN ĐỊNH của dòng chi phí nguồn (số dòng trong file + dấu vân tay nội dung; không phải MA_LK+mã+ngày). */ line_id?: string; /** Giá trị ở các cột khoa khác của file (vd MA_KHOA, MA_KHOA_XML1 khi cột chính là TEN_KHOA) để máy chủ chọn cái nhận dạng được. */ department_alt?: string[]; gender?: string | null; birth_date?: string | null; /** Tuổi (năm) tính sẵn — dự phòng khi không có ngày sinh. */ age_years?: number | null; /** CAN_NANG (XML1, kg); null = không có cột/ô trống/ngoài 0,3–300. */ weight_kg?: number | null; result_value?: number | null; device_code?: string | null; /** Khoa thực hiện theo cột khoa của XML3 (ưu tiên MA_KHOA), KHÔNG lấy cột XML1: `exec_department_raw` = ô gốc (null = trống/không có cột), `exec_department` = tên khoa (chữ thường) nếu mã đã cấu hình, ngược lại null. Không đặt = dòng không qua bộ đọc file. */ exec_department_raw?: string | null; exec_department?: string | null; /** File không có cột khoa nào của XML3 (chỉ có cột XML1 hoặc không có cột khoa). */ no_exec_dept_column?: boolean; card_no?: string | null; card_from?: string | null; card_to?: string | null; treat_days?: number | null; treat_result?: string | null; discharge_type?: string | null; drug_days?: number | null; order_at?: string | null; result_at?: string | null; admit_at?: string | null; discharge_at?: string | null; refused_amount?: number | null; result_date?: string | null; admit_date?: string | null; discharge_date?: string | null; bed_code?: string | null; pay_ratio?: number | null; benefit_rate?: number | null; group_code?: string | null; visit_type?: string | null; case_ref: string; patient_code?: string | null; department: string | null; icd: string | null; item_code: string; item_name: string | null; quantity: number | null; /** Tổng số lượng theo cột gộp (vd "sum(SO_LUONG)", "Tổng số lượng") khi file có CẢ cột này và cột SO_LUONG thường. Chỉ quy tắc đếm buổi lọc máu theo hồ sơ dùng; quy tắc khác vẫn theo `quantity`. null/không đặt = file không có cột gộp riêng. */ quantity_total?: number | null; unit_price: number | null; amount: number | null; order_date: string | null; ordering_staff?: string | null; performing_staff?: string | null };
export type FindingDraft = { review_day?: string; /** true = phát hiện chỉ xác định được khi thấy TOÀN file (vd giới hạn ca/ngày toàn viện). */ cross?: boolean; /** Dòng chi phí nguồn phát sinh phát hiện (ReviewLine.line_id). */ line_id?: string | null; case_ref: string; patient_code?: string | null; department: string | null; rule_code: string; issue_type: IssueType; risk_level: RiskLevel; item_code: string; item_name: string | null; amount_at_risk: number | null; description: string; order_date: string | null; ordering_staff?: string | null; performing_staff?: string | null };
export type ResolverContext = Omit<TechDeptContext, "approvedDepartments" | "approvalEffective"> & {
  /** Trần giá BHYT (theo NQ) theo mã mục (chữ thường). Không có thì bỏ qua kiểm tra giá. */
  priceCeiling: Map<string, number>;
  /** Tổ chức ĐÃ nạp danh mục giá BHYT (NQ) dù không mã nào của file khớp (vd. file thuốc). Không đặt = coi như chưa biết, giữ cách cũ. */
  priceCatalogLoaded?: boolean;
  /** Mã mục (chữ thường) → các tiền tố ICD được phép (từ quy tắc của bệnh viện). Mã không có quy tắc thì không kiểm tra. */
  icdRules: Map<string, string[]>;
  /** Mã mục (chữ thường) → khoa (chữ thường) đã được duyệt thực hiện kỹ thuật đó. Chỉ gồm mã đã khớp danh mục kỹ thuật. */
  approvedDepartments: Map<string, Set<string>>;
  /** Mã mục → khoa → ngày hiệu lực (ISO) của quyết định duyệt; null = bản ghi duyệt THIẾU ngày hiệu lực (không giả định ngày). Có thì mới xét "được duyệt nhưng chưa có hiệu lực". */
  approvalEffective?: Map<string, Map<string, string | null>>;
  /** Mã mục → các mức giá BHYT kèm kỳ hiệu lực (from/to ISO, null = không rõ). Có thì giá được chọn THEO NGÀY DỊCH VỤ; không có kỳ rõ ràng hoặc chồng lấn mâu thuẫn → không kết luận. */
  pricePeriods?: Map<string, { from: string | null; to: string | null; price: number }[]>;
  /** Mã mục (chữ thường) thuộc chương cận lâm sàng do khoa khác thực hiện: không so khoa chỉ định với khoa được duyệt. */
  skipDeptCheck?: Set<string>;
  /** Bộ đếm chẩn đoán tham chiếu kỹ thuật (T04): phân biệt "không tìm thấy kỹ thuật", "thiếu khoa", "thiếu ngày hiệu lực", "danh mục chưa nạp" — để KHÔNG gộp tất cả thành "không có cảnh báo". */
  diag?: Record<string, number>;
  /** Mã mục (chữ thường) → ICD chống chỉ định (quy tắc theo mã). */
  icdDeny?: Map<string, string[]>;
  /** Khóa tên dịch vụ đã chuẩn hóa → ICD chỉ định / chống chỉ định (quy tắc nạp từ văn bản hướng dẫn). */
  nameRules?: Map<string, { allow: string[]; deny: string[] }>;
  /** Mã dịch vụ (chữ thường) → các mã không được thanh toán đồng thời trong cùng ca/ngày. */
  exclusions?: Map<string, Set<string>>;
  /** Giới hạn số lượng theo ngày/ca (cấu hình theo dịch vụ hoặc nhóm). */
  limits?: ReviewLimit[];
};
/** Giá trần theo NGÀY DỊCH VỤ. Có kỳ hiệu lực → chỉ nhận mức có `from` rõ ràng bao phủ ngày dịch vụ; >1 mức khác nhau cùng bao phủ, hoặc không mức nào bao phủ, hoặc thiếu ngày dịch vụ → undefined (không kết luận, không chọn tùy tiện). Không có kỳ → dùng giá duy nhất đã được route kiểm không mâu thuẫn. */
export function resolveCeiling(ctx: Pick<ResolverContext, "priceCeiling" | "pricePeriods">, code: string, date: string | null | undefined): number | undefined {
  const periods = ctx.pricePeriods?.get(code);
  if (!periods?.length) return ctx.priceCeiling.get(code);
  if (!date) return undefined;
  if (periods.some((p) => !p.from) && new Set(periods.map((p) => p.price)).size > 1) return undefined; // có bản ghi THIẾU ngày hiệu lực và giá khác nhau → không chọn tùy tiện
  const hit = periods.filter((p) => p.from && p.from <= date && (!p.to || date <= p.to));
  const prices = new Set(hit.map((p) => p.price));
  return prices.size === 1 ? [...prices][0] : undefined;
}
export type ReviewLimit = { scope: "CASE_DAY" | "CASE" | "FACILITY_DAY"; match_type: "CODE" | "PREFIX" | "NAME"; match_value: string; max_quantity: number; note?: string | null };
export function limitMatches(l: ReviewLimit, line: { item_code: string; item_name?: string | null }): boolean {
  if (l.match_type === "CODE") return line.item_code.toLowerCase() === l.match_value.toLowerCase();
  if (l.match_type === "PREFIX") return line.item_code.toLowerCase().startsWith(l.match_value.toLowerCase());
  return !!line.item_name && nameKey(line.item_name).includes(nameKey(l.match_value));
}

/** Chuẩn hóa tên dịch vụ để so khớp: bỏ dấu, chữ thường, bỏ ký tự không phải chữ/số, bỏ phần mã trong ngoặc. */
export function nameKey(name: string): string {
  return normHeader(name.replace(/\(([^)]*)\)/g, (_m, inner: string) => (/[A-Z]\d{2}/i.test(inner) ? ` ${inner} ` : " "))).replace(/\s+/g, " ").replace(/ sai chi dinh$/, "").trim();
}
/** Đọc chuỗi ICD ("C00.- đến C97.-; J96.-; E10.0-E10.9; H28.0*") thành các mẫu: tiền tố (J96, G06.0) hoặc khoảng 3 ký tự (C00~C97). */
export function parseIcdPatterns(text: string, invalidRange?: () => void): string[] {
  const out = new Set<string>();
  const clean = (t: string) => t.trim().toUpperCase().replace(/\*/g, "").replace(/[.\-]+$/, "");
  // Bỏ chú thích trong ngoặc ("(thai kỳ)"), đánh số đầu dòng ("2. Z34.-") và coi "hoặc/và" là dấu ngăn như ";" — nếu không các mã sau đó bị bỏ sót.
  const prepared = text
    .replace(/\(([^)]*)\)/g, (_m, inner: string) => (/[A-Z]\d{2}/i.test(inner) ? ` ${inner} ` : " "))
    .replace(/\s+đến\s+/gi, "~")
    .replace(/([A-Z]\d{2}[\d.]*[.\-*]*)\s+-\s+(?=[A-Z]\d{2})/gi, "$1~")
    .replace(/\s+(hoặc|và|or|and)\s+/gi, ";");
  for (const raw of prepared.split(/[;,/+|\n]/)) {
    const t = raw.trim().toUpperCase().replace(/^\d+[.)]\s+/, "");
    const range = /^([A-Z]\d{2}(?:\.\d+)?)[.\-*]*\s*[~–—-]\s*([A-Z]\d{2}(?:\.\d+)?)[.\-*]*$/.exec(t);
    if (range) {
      const [, start, end] = range;
      const [c1, d1] = start.split(".");
      const [c2, d2] = end.split(".");
      if (start.length + end.length + 1 > 20 || (start > end && !start.startsWith(end))) {
        invalidRange?.();
        continue;
      }
      if (start === end) out.add(start);
      else if (c1 === c2 && d1?.length === 1 && d2?.length === 1) {
        if (d1 === "0" && d2 === "9") out.add(c1);
        else for (let d = Number(d1); d <= Number(d2); d++) out.add(`${c1}.${d}`);
      } else out.add(`${start}~${end}`);
      continue;
    }
    const c = clean(t);
    const m = /^[A-Z]\d{2}(\.\d+)?/.exec(c);
    if (m) out.add(m[0]);
  }
  return [...out];
}
export function icdMatches(icd: string, pattern: string): boolean {
  const code = icd.trim().toUpperCase().replace(/^([A-Z]\d{2})(\d+)$/, "$1.$2");
  if (pattern.includes("~")) {
    const [a, b] = pattern.toUpperCase().split("~");
    return /^[A-Z]\d{2}(?:\.\d+)?$/.test(code) && code >= a && (code <= b || code.startsWith(b));
  }
  return code.startsWith(pattern.toUpperCase().replace(/^([A-Z]\d{2})(\d+)$/, "$1.$2"));
}
/** Khóa xét chỉ định lặp: cùng ca + mã + ngày y lệnh. Riêng THUỐC (MA_NHOM thuốc) khi file có GIỜ y lệnh thì so thêm giờ:
 * một thuốc dùng nhiều lần trong ngày là các y lệnh khác giờ, không phải chỉ định lặp. File không có giờ thì giữ cách so theo ngày. */
const dupKey = (l: ReviewLine) => `${l.case_ref.toLowerCase()}|${l.item_code.toLowerCase()}|${l.order_date ?? ""}${maNhomKind(l.group_code) === "DRUG" && l.order_at && l.order_at.length > 10 ? `|${l.order_at}` : ""}`;
const dupByTime = (l: ReviewLine) => maNhomKind(l.group_code) === "DRUG" && !!l.order_at && l.order_at.length > 10;
/**
 * Dịch vụ răng hàm mặt tính theo từng răng (chương 16 TT 23, mã 16.xxxx.xxxx; hoặc tên trám/hàn/nhổ/điều trị tủy/lấy cao/răng):
 * hai dòng cùng mã cùng buổi thường là hai răng khác nhau nên "chỉ định lặp" chỉ cảnh báo, không tính tiền.
 * Theo lựa chọn của người dùng ngày 24/12/2026 sau khi tự kiểm trên dữ liệu thử.
 */
const isPerToothDental = (l: ReviewLine) => /^16\./.test(l.item_code.trim()) || /\b(rang|nho rang|tram rang|han rang|dieu tri tuy|lay cao rang)\b/.test(nameKey(l.item_name ?? ""));
/** Mã ICD chỉ có 3 ký tự (vd "E11") không đủ chi tiết để kết luận "không thuộc nhóm được chỉ định" khi quy tắc chỉ cho phép mã con (E11.0–E11.9):
 * coi là khớp khi có mẫu được phép nằm trong nhóm 3 ký tự đó. Chỉ dùng cho chiều CHỈ ĐỊNH (ICD_MISMATCH), không dùng cho chống chỉ định. */
function icdCoarseAllowed(icd: string, pattern: string): boolean {
  const code = icd.trim().toUpperCase();
  if (!/^[A-Z]\d{2}$/.test(code)) return false;
  const p = pattern.toUpperCase();
  if (p.includes("~")) { const [a, b] = p.split("~"); return code >= a.slice(0, 3) && code <= b.slice(0, 3); }
  return p.replace(/^([A-Z]\d{2})(\d+)$/, "$1.$2").startsWith(`${code}.`);
}
const icdList = (icd: string | null) => (icd ? icd.split(/[;,|\s]+/).map((x) => x.trim().toUpperCase()).filter(Boolean) : []);

export const LINE_ALIASES: Record<Exclude<keyof ReviewLine, "service_code_column" | "visit_id" | "order_at" | "exec_at" | "result_at" | "admit_at" | "inpatient_admit_at" | "discharge_at" | "department_alt" | "exec_department_raw" | "exec_department" | "no_exec_dept_column" | "bed_department" | "line_id" | "cost_line_id" | "period_from_at" | "period_to_at" | "amount_basis" | "unit_price_basis">, string[]> = {
  case_ref: ["ma ca", "ma hsba", "ma ho so", "ma ho so benh an", "ma luot kham", "ma dot dieu tri", "so ho so", "ma noi bo", "ma ba", "ma benh an", "so benh an", "ma lk"],
  patient_code: ["ma bn", "ma benh nhan", "ma nguoi benh", "id benh nhan", "ma bn his"],
  department: ["khoa", "khoa phong", "ten khoa", "khoa dieu tri", "ma khoa"],
  icd: ["ma icd", "icd", "ma benh", "ma icd chinh", "ma benh chinh", "chan doan icd"],
  item_code: ["ma dich vu", "ma thuoc", "ma vtyt", "ma vat tu", "ma muc", "ma dvkt", "ma cp", "ma"],
  item_name: ["ten cp", "ten dich vu", "ten thuoc", "ten vtyt", "ten vat tu", "ten muc", "ten"],
  quantity: ["so luong", "sl"],
  quantity_total: ["sum so luong", "tong so luong", "tong sl"],
  unit_price: ["don gia bh", "don gia bhyt", "don gia", "don gia bv", "gia"],
  // Ưu tiên thành tiền THEO GIÁ BHYT (THANH_TIEN_BH) trước thành tiền bệnh viện (THANH_TIEN_BV): số tiền cảnh báo là phần chi phí đề nghị BHYT, không phải giá viện phí. Cột "thanh tien" trần không phân biệt được → chỉ dùng khi không có hai cột trên.
  other_source_nsnn: ["t nguonkhac nsnn"],
  other_source_vtnn: ["t nguonkhac vtnn"],
  other_source_vttn: ["t nguonkhac vttn"],
  other_source_cl: ["t nguonkhac cl"],
  fund_paid_gdv: ["t bhtt gdv"],
  traditional_diagnosis: ["ma benh yhct"],
  preparation_code: ["ma pp chebien"],
  drug_facility_code: ["ma cskcb thuoc"],
  dose_text: ["lieu dung"],
  usage_text: ["cach dung"],
  registration_number: ["so dang ky"],
  supply_package: ["goi vtyt"],
  fuel_code: ["ma xang dau"],
  product_model: ["ma hieu sp"],
  scope_code: ["pham vi"],
  payment_source_code: ["nguon ctra"],
  wound_code: ["vet thuong tp"],
  anesthesia_code: ["pp vo cam"],
  surgery_text: ["phau thuat xml5"],
  service_location_code: ["vi tri th dvkt"],
  payment_qt: ["ma pttt qt"],
  pay_method: ["ma pttt"],
  max_pay: ["t trantt"],
  fund_paid: ["t bhtt"],
  copay: ["t bncct"],
  patient_paid: ["t bntt"],
  other_source: ["t nguonkhac"],
  amount: ["thanh tien bh", "thanh tien bhyt", "thanh tien", "thanh tien bv", "tong tien"],
  hospital_amount: ["thanh tien bv"], // SAU `amount`: file chỉ có THANH_TIEN_BV thì `amount` lấy cột đó, `hospital_amount` để trống (không dùng một cột cho hai khái niệm)
  refused_amount: ["t kiem tra bhyt", "tien kiem tra bhyt", "tien bhyt tu choi", "so tien tu choi", "so tien xuat toan", "tien xuat toan"], // tiền BHXH xuất toán của dòng (có thể chỉ một phần)
  ordering_staff: ["ma bac si", "ma bs chi dinh", "bac si chi dinh", "ma cchn bac si"],
  performing_staff: ["ma nguoi thuc hien", "ma bsi thuc hien", "ma bs thuc hien", "nguoi thuc hien", "bac si thuc hien"],
  order_date: ["ngay chi dinh", "ngay y lenh", "ngay yl", "ngay su dung", "ngay"],
  // Chỉ tiêu theo QĐ 130/4750/3176/3556 (xem bhyt-xml-fields.ts); dùng cho các quy tắc giường, nằm ghép, tiền khám.
  result_date: ["ngay kq", "ngay tra ket qua", "ngay ket qua"],
  // Đứng SAU order_date: khi file có cả NGAY_YL và NGAY_TH_YL thì NGAY_YL là ngày chỉ định và NGAY_TH_YL là ngày thực hiện.
  exec_date: ["ngay th yl", "ngay thuc hien yl", "ngay thuc hien"],
  inpatient_admit_date: ["ngay vao noi tru"],
  admit_date: ["ngay vao"],
  discharge_date: ["ngay ra"],
  bed_code: ["ma giuong"],
  bh_ratio: ["tyle tt bh", "ty le tt bh"],
  pay_ratio: ["tyle tt dv", "ty le tt dv", "tyle tt", "ty le thanh toan"],
  benefit_rate: ["muc huong", "muc huong dtl"],
  group_code: ["ma nhom"],
  visit_type: ["ma loai kcb"],
  kcb_object_code: ["ma doituong kcb", "ma doi tuong kcb"],
  gender: ["gioi tinh"],
  birth_date: ["ngay sinh", "ngay thang nam sinh"],
  age_years: ["tuoi", "tuoi benh nhan", "tuoi nguoi benh"],
  weight_kg: ["can nang", "can nang kg"],
  treat_days: ["so ngay dtri", "so ngay dieu tri"],
  treat_result: ["ket qua dtri", "ket qua dieu tri"],
  drug_days: ["so ngay dung thuoc", "so ngay dung", "so ngay su dung", "so ngay ke don", "so ngay thuoc"],
  discharge_type: ["ma loai ra vien", "loai ra vien", "ma loai rv"],
  result_value: ["ket qua xet nghiem", "ket qua xn", "gia tri ket qua", "ket qua can lam sang", "ket qua cls"],
  device_code: ["ma may", "ma thiet bi"],
  route: ["duong dung", "ma duong dung"],
  dosage_form: ["dang bao che"],
  strength: ["ham luong"],
  unit_name: ["don vi tinh"],
  reuse_flag: ["tai su dung"],
  tender_info: ["tt thau"],
  card_no: ["ma the bhyt", "so the bhyt", "ma the"],
  card_from: ["gt the tu", "gia tri the tu", "the tu ngay"],
  card_to: ["gt the den", "gia tri the den", "the den ngay"],
};

const text = (v: unknown) => (v === null || v === undefined ? "" : String(v).trim());
const exactFields = new Set<string>(["surgery_text", "quantity_total", "traditional_diagnosis", "preparation_code", "drug_facility_code", "dose_text", "usage_text", "registration_number", "supply_package", "fuel_code", "product_model", "scope_code", "payment_source_code", "wound_code", "anesthesia_code", "service_location_code", "pay_method", "other_source", "fund_paid", "other_source_nsnn", "other_source_vtnn", "other_source_vttn", "other_source_cl", "fund_paid_gdv", "payment_qt"]);

export function locateColumns(header: unknown[]): Partial<Record<keyof ReviewLine, number>> {
  const norm = header.map((h) => normHeader(text(h)));
  const found: Partial<Record<keyof ReviewLine, number>> = {};
  const used = new Set<number>();
  for (const field of Object.keys(LINE_ALIASES) as (keyof typeof LINE_ALIASES)[]) {
    // Khớp đúng tên cột trước, rồi mới khớp chứa cụm từ (cột "ma" trần chỉ khi không có cột nào tốt hơn).
    let idx = -1;
    for (const alias of LINE_ALIASES[field]) { idx = norm.findIndex((n, i) => !used.has(i) && n === alias); if (idx >= 0) break; }
    // Không khớp theo chuỗi con giữa mã tổng và các mã chi tiết cùng tiền tố.
    if (idx < 0 && !exactFields.has(field)) for (const alias of LINE_ALIASES[field]) {
      // "Ngày" đứng riêng có thể là ngày chỉ định. Không lấy NGAY_VAO, NGAY_RA, NGAY_TH_YL hoặc NGAY_KQ.
      if (alias.length < 4 || (field === "order_date" && alias === "ngay")) continue;
      idx = norm.findIndex((n, i) => !used.has(i) && !(field === "icd" && n.startsWith("ma benh yhct")) && n.includes(alias)); if (idx >= 0) break; }
    if (idx >= 0) { found[field] = idx; used.add(idx); }
  }
  return found;
}

export function findLinesHeader(rows: unknown[][]): number {
  let best = 0, score = -1;
  for (let i = 0; i < Math.min(rows.length, 20); i++) { const s = Object.keys(locateColumns(rows[i] ?? [])).length; if (s > score) { best = i; score = s; } }
  return best;
}

/** Chỉ tiêu XML (QĐ 130/4750/3176/3556) nếu file có cột tương ứng: ngày kết quả, ngày vào/ra, mã giường, tỷ lệ thanh toán, mức hưởng, mã nhóm, loại KCB. Không có cột thì để trống. */
const validAge = (n: number | null | undefined) => (typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 130 ? n : null);
const extraOf = (get: (f: keyof ReviewLine) => unknown): Partial<ReviewLine> => {
  const t = (f: keyof ReviewLine) => { const v = get(f); return v === null || v === undefined ? "" : String(v).trim(); };
  return {
    order_at: parseDateTime(get("order_date")), exec_at: parseDateTime(get("exec_date")), exec_date: parseDate(get("exec_date")) || null, result_at: parseDateTime(get("result_date")), admit_at: parseDateTime(get("admit_date")), discharge_at: parseDateTime(get("discharge_date")),
    result_date: parseDate(get("result_date")) || null, admit_date: parseDate(get("admit_date")) || null, inpatient_admit_at: parseDateTime(get("inpatient_admit_date")), inpatient_admit_date: parseDate(get("inpatient_admit_date")) || null, kcb_object_code: t("kcb_object_code") || null, discharge_date: parseDate(get("discharge_date")) || null,
    other_source_nsnn: parseNumber(get("other_source_nsnn")),
    other_source_vtnn: parseNumber(get("other_source_vtnn")),
    other_source_vttn: parseNumber(get("other_source_vttn")),
    other_source_cl: parseNumber(get("other_source_cl")),
    fund_paid_gdv: parseNumber(get("fund_paid_gdv")),
    quantity_total: parseNumber(get("quantity_total")),
    traditional_diagnosis: t("traditional_diagnosis") || null,
    preparation_code: t("preparation_code") || null,
    drug_facility_code: t("drug_facility_code") || null,
    dose_text: t("dose_text") || null,
    usage_text: t("usage_text") || null,
    registration_number: t("registration_number") || null,
    supply_package: t("supply_package") || null,
    fuel_code: t("fuel_code") || null,
    product_model: t("product_model") || null,
    scope_code: parseNumber(get("scope_code")),
    payment_source_code: parseNumber(get("payment_source_code")),
    wound_code: parseNumber(get("wound_code")),
    anesthesia_code: parseNumber(get("anesthesia_code")),
    surgery_text: t("surgery_text") || null,
    service_location_code: parseNumber(get("service_location_code")),
    payment_qt: t("payment_qt") || null,
    pay_method: /^[1-9]$/.test(t("pay_method")) ? t("pay_method") : null, max_pay: parseNumber(get("max_pay")), route: t("route") || null, dosage_form: t("dosage_form") || null, strength: t("strength") || null, unit_name: t("unit_name") || null, reuse_flag: t("reuse_flag") || null, tender_info: t("tender_info") || null, hospital_amount: parseNumber(get("hospital_amount")), fund_paid: parseNumber(get("fund_paid")), copay: parseNumber(get("copay")), patient_paid: parseNumber(get("patient_paid")), other_source: parseNumber(get("other_source")), bh_ratio: parseNumber(get("bh_ratio")), bed_code: t("bed_code") || null, pay_ratio: parseNumber(get("pay_ratio")), benefit_rate: parseNumber(get("benefit_rate")), group_code: t("group_code") || null, visit_type: t("visit_type") || null,
    gender: t("gender") || null, birth_date: parseDate(get("birth_date")) || null, age_years: validAge(parseNumber(get("age_years"))), weight_kg: (() => { const w = parseNumber(get("weight_kg")); return w !== null && w >= 0.3 && w <= 300 ? w : null; })(), result_value: parseNumber(get("result_value")), device_code: t("device_code") || null, card_no: t("card_no") || null, card_from: parseDate(get("card_from")) || null, card_to: parseDate(get("card_to")) || null, treat_days: parseNumber(get("treat_days")), treat_result: t("treat_result") || null, discharge_type: t("discharge_type") || null, drug_days: parseNumber(get("drug_days")),
  };
};

/**
 * File XML3 của BHXH có nhiều cột mã (MA_DICH_VU, MA_THUOC, MA_VAT_TU, MA_CP…), thường chỉ một cột có dữ liệu — cột còn lại rỗng hoàn toàn.
 * Trả về mọi cột mã theo thứ tự ưu tiên của bí danh; mã của dòng là ô không rỗng đầu tiên (không chỉ nhìn cột khớp đầu tiên).
 */
export function itemCodeColumns(header: unknown[]): number[] {
  const norm = header.map((h) => normHeader(text(h)));
  const out: number[] = [];
  for (const alias of LINE_ALIASES.item_code) { norm.forEach((n, i) => { if (n === alias && !out.includes(i)) out.push(i); }); }
  return out;
}
/** Mọi cột khoa của file (tên khoa, mã khoa, mã/tên khoa XML1), theo thứ tự ưu tiên của LINE_ALIASES.department rồi tới cột còn lại. */
const DEPT_EXTRA = ["ma khoa xml1", "ten khoa xml1"];
export function departmentColumns(header: unknown[]): number[] {
  const norm = header.map((h) => normHeader(text(h)));
  const out: number[] = [];
  for (const alias of [...LINE_ALIASES.department, ...DEPT_EXTRA]) { norm.forEach((n, i) => { if (n === alias && !out.includes(i)) out.push(i); }); }
  return out;
}
export const itemNameColumns = (header: unknown[]): number[] => {
  const norm = header.map((h) => normHeader(text(h)));
  return LINE_ALIASES.item_name.flatMap((alias) => norm.flatMap((n, i) => n === alias ? [i] : []));
};
const deptAlt = (r: unknown[], deptCols: number[], primary: number | undefined): { department_alt?: string[] } => { const alt = deptCols.filter((i) => i !== primary).map((i) => text(r[i])).filter(Boolean); return alt.length ? { department_alt: alt } : {}; };
const codeOf = (r: unknown[], itemCols: number[], fallback: unknown) => { for (const i of itemCols) { const v = text(r[i]); if (v) return v; } return text(fallback); };
/** Cột mã đã cấp mã cho dòng này (ô không rỗng đầu tiên theo thứ tự ưu tiên); null nếu mã lấy từ cột dự phòng. */
const codeColumnOf = (r: unknown[], itemCols: number[]): number | null => { for (const i of itemCols) if (text(r[i])) return i; return null; };
/**
 * Chọn cặp mã–tên THEO LOẠI CHI PHÍ: mã lấy từ cột "MA_<loại>" thì tên chỉ lấy từ cột "TEN_<loại>" tương ứng, rồi tới cột tên chung "TEN_CP".
 * Không lấy tên của loại khác (vd mã DVKT ghép TEN_VAT_TU/TEN_THUOC). Cột mã không có loại rõ ràng (MA trần) → giữ cách cũ (mọi cột tên theo thứ tự ưu tiên).
 */
export function pairedNameColumns(header: unknown[], codeCol: number | null, allNameCols: number[]): number[] {
  if (codeCol === null) return allNameCols;
  const norm = header.map((h) => normHeader(text(h)));
  const code = norm[codeCol] ?? "";
  const m = /^ma (dich vu|thuoc|vtyt|vat tu|dvkt|muc|cp)$/.exec(code);
  if (!m) return allNameCols;
  const kind = m[1];
  const pair = norm.flatMap((n, i) => (n === `ten ${kind}` ? [i] : []));
  const generic = norm.flatMap((n, i) => ((n === "ten cp" && kind !== "cp") || n === "ten" ? [i] : []));
  return [...pair, ...generic];
}
/** Mọi cột của một chỉ tiêu theo thứ tự ưu tiên bí danh (mã trước, tên sau) để dự phòng TỪNG DÒNG khi ô ưu tiên rỗng. */
export function aliasColumns(header: unknown[], aliases: readonly string[]): number[] {
  const norm = header.map((h) => normHeader(text(h)));
  const out: number[] = [];
  for (const alias of aliases) norm.forEach((n, i) => { if (n === alias && !out.includes(i)) out.push(i); });
  return out;
}


/** Tên cột kỹ thuật do trình duyệt gắn trước khi chia lô: số thứ tự dòng gốc trong file (không đổi theo kích thước lô). */
export const SRC_ROW_HEADER = "__SRC_ROW";
const fnv = (str: string) => { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); };
/** Gán line_id: có số dòng gốc → `R<dòng>-<vân tay>`; không có (client cũ/API) → `<MA_LK>|<mã>|<ngày>#<thứ tự lần xuất hiện trong ca>` (ca không bao giờ bị tách giữa các lô nên ổn định). */
export function assignLineIds(lines: ReviewLine[], srcOf: (i: number) => string): void {
  const occ = new Map<string, number>();
  lines.forEach((l, i) => {
    const src = srcOf(i);
    const fp = fnv([l.case_ref, l.item_code, l.order_date ?? "", l.quantity ?? "", l.unit_price ?? "", l.amount ?? ""].join("|"));
    if (src) { l.line_id = `R${src}-${fp}`; return; }
    const k = `${l.case_ref}|${l.item_code}|${l.order_date ?? ""}`; const n = (occ.get(k) ?? 0) + 1; occ.set(k, n); l.line_id = `${k}#${n}`;
  });
}
export function parseReviewLines(rows: unknown[][]): { lines: ReviewLine[]; skipped: number; columns: string[]; missing: string[] } {
  const h = findLinesHeader(rows);
  const cols = locateColumns(rows[h] ?? []);
  const missing = (["case_ref", "item_code"] as const).filter((f) => cols[f] === undefined).map((f) => (f === "case_ref" ? "Mã ca/Mã HSBA" : "Mã dịch vụ/thuốc/VTYT"));
  const lines: ReviewLine[] = [];
  let skipped = 0;
  if (missing.length) return { lines, skipped, columns: Object.keys(cols), missing };
  // Chỉ nhận mã lượt rõ ràng, tránh gộp nhiều lượt theo mã bệnh án.
  const serviceColumns = new Set((rows[h] ?? []).flatMap((c, i) => ["ma dich vu", "ma dvkt"].includes(normHeader(text(c))) ? [i] : []));
  const visitCol = (rows[h] ?? []).findIndex((c) => ["ma lk", "ma luot kham"].includes(normHeader(text(c))));
  const itemCols = itemCodeColumns(rows[h] ?? []);
  const deptCols = departmentColumns(rows[h] ?? []);
  const nameCols = itemNameColumns(rows[h] ?? []);
  // Khoa thực hiện (XML3) cho quy tắc duyệt kỹ thuật theo khoa: chỉ các cột khoa KHÔNG thuộc XML1, ưu tiên MA_KHOA, MA_KHOA rỗng mới dùng cột tên khoa.
  const deptHdr = (i: number) => normHeader(text((rows[h] ?? [])[i]));
  const execCols = deptCols.filter((i) => !/xml1$/.test(deptHdr(i))).sort((a, b) => Number(deptHdr(b) === "ma khoa") - Number(deptHdr(a) === "ma khoa"));
  const execOf = (r: unknown[]): Pick<ReviewLine, "exec_department_raw" | "no_exec_dept_column"> => { if (!execCols.length) return { exec_department_raw: null, no_exec_dept_column: true }; for (const i of execCols) { const v = text(r[i]); if (v) return { exec_department_raw: v }; } return { exec_department_raw: null }; };
  // Người thực hiện/chỉ định: ưu tiên cột MÃ, dự phòng TỪNG DÒNG sang cột tên khi ô mã của dòng rỗng (không dựa một cột duy nhất cho cả file).
  const perfCols = aliasColumns(rows[h] ?? [], LINE_ALIASES.performing_staff); const ordCols = aliasColumns(rows[h] ?? [], LINE_ALIASES.ordering_staff);
  // File XML BHXH có thêm cột bệnh kèm theo (MA_BENHKHAC): gộp vào ICD của ca.
  const otherIcd = (rows[h] ?? []).flatMap((c, i) => i !== cols.icd && ["ma benhkhac", "ma benh khac", "ma benh kem theo", "ma benh kt"].includes(normHeader(text(c))) ? [i] : []);
  const cell = (r: unknown[], f: keyof ReviewLine) => (cols[f] === undefined ? undefined : r[cols[f]!]);
  const amountHeader = cols.amount === undefined ? "" : normHeader(text((rows[h] ?? [])[cols.amount]));
  const amount_basis: ReviewLine["amount_basis"] = cols.amount === undefined ? undefined : /\bbv\b/.test(amountHeader) ? "BV" : /\bbh(yt)?\b/.test(amountHeader) ? "BH" : "UNKNOWN";
  const upHeader = cols.unit_price === undefined ? "" : normHeader(text((rows[h] ?? [])[cols.unit_price]));
  const unit_price_basis: ReviewLine["unit_price_basis"] = cols.unit_price === undefined ? undefined : /\bbv\b/.test(upHeader) ? "BV" : /\bbh(yt)?\b/.test(upHeader) ? "BH" : "UNKNOWN";
  const srcCol = (rows[h] ?? []).findIndex((c) => text(c) === SRC_ROW_HEADER); const srcs: string[] = [];
  const hcol = (names: string[]) => (rows[h] ?? []).findIndex((c) => names.includes(normHeader(text(c))));
  const tuNgayCol = hcol(["tu ngay"]), tuGioCol = hcol(["tu gio"]), denNgayCol = hcol(["den ngay"]), denGioCol = hcol(["den gio"]);
  const costIdCol = (rows[h] ?? []).findIndex((c) => ["id cp", "id chi phi"].includes(normHeader(text(c))));
  // Bảng gộp từ nhiều sheet (xem bhyt-sheet-merge): đơn giá/thành tiền của sheet có tên cột khác loại giá (vd DON_GIA của XML2 so với DON_GIA_BH của XML3)
  // nằm ở cột dự phòng `__ALT:<chỉ tiêu>:<loại giá>`; dòng nào ô chính trống thì lấy ô dự phòng KÈM loại giá của nó. File thường không có cột này nên không đổi.
  const altCols = (f: string) => (rows[h] ?? []).flatMap((c, i) => { const m = /^__ALT:([a-z_]+):(BH|BV|UNKNOWN)$/.exec(text(c)); return m && m[1] === f ? [{ i, basis: m[2] as "BH" | "BV" | "UNKNOWN" }] : []; });
  const upAlt = altCols("unit_price"), amAlt = altCols("amount");
  const withAlt = <B,>(r: unknown[], v: unknown, basis: B, alts: { i: number; basis: B }[]): { v: unknown; basis: B } => { if (text(v) || !alts.length) return { v, basis }; for (const a of alts) if (text(r[a.i])) return { v: r[a.i], basis: a.basis }; return { v, basis }; };
  for (const r of rows.slice(h + 1)) {
    if (!r || !r.some((c) => text(c))) continue;
    const case_ref = text(cell(r, "case_ref")); const item_code = codeOf(r, itemCols, cell(r, "item_code"));
    const codeCol = codeColumnOf(r, itemCols);
    const up = withAlt<ReviewLine["unit_price_basis"]>(r, cell(r, "unit_price"), unit_price_basis, upAlt), am = withAlt<ReviewLine["amount_basis"]>(r, cell(r, "amount"), amount_basis, amAlt);
    const rowName = codeOf(r, pairedNameColumns(rows[h] ?? [], codeCol, nameCols), codeCol === null ? cell(r, "item_name") : "") || null;
    if (!case_ref || !item_code) { skipped++; continue; }
    lines.push({ case_ref, ...(codeCol !== null && serviceColumns.has(codeCol) ? { service_code_column: true } : {}), ...(visitCol >= 0 ? { visit_id: text(r[visitCol]) || null } : {}), item_code, patient_code: text(cell(r, "patient_code")) || null, department: text(cell(r, "department")) || null, ...deptAlt(r, deptCols, cols.department), ...execOf(r), icd: [text(cell(r, "icd")), ...otherIcd.map((i) => text(r[i]))].filter(Boolean).join(";").toUpperCase() || null, item_name: rowName, quantity: parseNumber(cell(r, "quantity")), unit_price: parseNumber(up.v), amount: parseNumber(am.v), amount_basis: am.basis, unit_price_basis: up.basis, ...(cols.refused_amount !== undefined ? { refused_amount: parseNumber(cell(r, "refused_amount")) } : {}), order_date: parseDate(cell(r, "order_date")), ordering_staff: codeOf(r, ordCols, cell(r, "ordering_staff")) || null, performing_staff: codeOf(r, perfCols, cell(r, "performing_staff")) || null, ...extraOf((f) => cell(r, f)) });
    if (costIdCol >= 0 && text(r[costIdCol])) lines[lines.length - 1].cost_line_id = text(r[costIdCol]);
    if (tuNgayCol >= 0 && denNgayCol >= 0) { lines[lines.length - 1].period_from_at = periodWall(text(r[tuNgayCol]), tuGioCol >= 0 ? text(r[tuGioCol]) : ""); lines[lines.length - 1].period_to_at = periodWall(text(r[denNgayCol]), denGioCol >= 0 ? text(r[denGioCol]) : ""); }
    srcs.push(srcCol >= 0 ? text(r[srcCol]) : "");
  }
  assignLineIds(lines, (i) => srcs[i] ?? "");
  return { lines, skipped, columns: Object.keys(cols), missing };
}


/**
 * File BHXH nêu sai sót để bệnh viện giải trình: mỗi sheet là một chuyên đề (tên sheet), dòng phía trên tiêu đề có thể là ghi chú.
 * Chỉ cần cột mã ca; thiếu mã dịch vụ thì dùng tên dịch vụ (sheet "chuyển giá" có thể không có cột mã).
 */
export function parseFlaggedLines(rows: unknown[][]): { lines: ReviewLine[]; skipped: number; note: string; missing: string[] } {
  const h = findLinesHeader(rows);
  const cols = locateColumns(rows[h] ?? []);
  const note = rows.slice(0, h).flatMap((r) => (r ?? []).map((c) => text(c))).filter(Boolean).join(" ").slice(0, 300);
  if (cols.case_ref === undefined) return { lines: [], skipped: 0, note, missing: ["Mã ca/Mã HSBA (MA_LK)"] };
  const cell = (r: unknown[], f: keyof ReviewLine) => (cols[f] === undefined ? undefined : r[cols[f]!]);
  const itemCols = itemCodeColumns(rows[h] ?? []);
  const nameCols = itemNameColumns(rows[h] ?? []);
  // Người thực hiện/chỉ định: ưu tiên cột MÃ, dự phòng TỪNG DÒNG sang cột tên khi ô mã của dòng rỗng (không dựa một cột duy nhất cho cả file).
  const perfCols = aliasColumns(rows[h] ?? [], LINE_ALIASES.performing_staff); const ordCols = aliasColumns(rows[h] ?? [], LINE_ALIASES.ordering_staff);
  const num = (v: unknown) => { const n = Number(String(v ?? "").replace(/,/g, "")); return Number.isFinite(n) && text(v) !== "" ? n : null; };
  const lines: ReviewLine[] = []; let skipped = 0;
  for (const r of rows.slice(h + 1)) {
    if (!r || !r.some((c) => text(c))) continue;
    const case_ref = text(cell(r, "case_ref"));
    if (!case_ref) { skipped++; continue; }
    const codeCol = codeColumnOf(r, itemCols);
    const item_name = codeOf(r, pairedNameColumns(rows[h] ?? [], codeCol, nameCols), codeCol === null ? cell(r, "item_name") : "") || null;
    const item_code = codeOf(r, itemCols, cell(r, "item_code")) || (item_name ? item_name.slice(0, 60) : "KHONG_MA");
    const date = parseDate(cell(r, "order_date")) ?? "";
    const rdate = parseDate(cell(r, "result_date")) ?? "";
    lines.push({ case_ref, result_date: /^\d{4}-\d{2}-\d{2}$/.test(rdate) ? rdate : null, item_code, item_name, patient_code: text(cell(r, "patient_code")) || null, department: text(cell(r, "department")) || null, icd: text(cell(r, "icd")).toUpperCase() || null,
      quantity: num(cell(r, "quantity")), unit_price: num(cell(r, "unit_price")), amount: num(cell(r, "amount")), refused_amount: num(cell(r, "refused_amount")), order_date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null,
      ordering_staff: codeOf(r, ordCols, cell(r, "ordering_staff")) || null, performing_staff: codeOf(r, perfCols, cell(r, "performing_staff")) || null, ...extraOf((f) => cell(r, f)) });
  }
  return { lines, skipped, note, missing: [] };
}
/** Mã quy tắc của chuyên đề BHXH nêu (từ tên sheet), ổn định giữa các lần nhập để không tạo trùng. */
export const flaggedRuleCode = (topic: string) => `BHXH_${nameKey(topic).replace(/\s+/g, "_").toUpperCase().slice(0, 60) || "KHAC"}`;
/** Loại sai sót gợi ý từ tên chuyên đề (tên sheet); không nhận ra thì "Khác". Chỉ để phân loại, không kết luận xuất toán. */
export function flaggedIssueType(topic: string): IssueType {
  const k = nameKey(topic);
  if (/\bgia\b|chuyen gia|sai ma/.test(k)) return "SAI_MA_DICH_VU";
  if (/\b(te|me)\b|tuong trinh|ho so|chung tu/.test(k)) return "THIEU_HO_SO";
  if (/cong suat|vuot|nhieu|dong thoi|\bcung\b|\blap\b|trung/.test(k)) return "CAN_LAM_SANG_LAP";
  return "KHAC";
}

/** Khóa so khớp tên khoa: bỏ dấu, chữ thường, bỏ tiền tố "Khoa/Phòng/Đơn vị/Tổ" và khoảng trắng thừa ("Khoa Ung bướu" ≡ "ung buou"). */
export const normDeptKey = (name: string) => normHeader(name).replace(/^(khoa|phong|don vi|to)\s+/, "").replace(/\s+/g, " ").trim();
/** Dòng giường nằm theo ngày (mã giường dạng K03.NO1 của HIS hoặc tên có "giường"): lặp trong ca là hiển nhiên. */
/**
 * Dòng ngày giường: ưu tiên MA_NHOM (14 giường ban ngày, 15 nội trú, 16 lưu — QĐ 5937 PL3) qua bảng chung; chỉ khi nhóm không xác định được
 * (thiếu cột/mã chưa có trong bảng) mới dùng tên dịch vụ chứa "giường" (suy đoán, thiếu chắc chắn). KHÔNG dùng định dạng mã dịch vụ kiểu "K01.xx"
 * (mã khoa/mã dịch vụ do từng cơ sở đặt; K01 không có nghĩa chung giữa các bệnh viện).
 */
export const isBedDayLine = (l: ReviewLine) => {
  const k = maNhomKind(l.group_code);
  if (k !== "UNKNOWN") return k === "BED";
  return /giuong/.test(normHeader(l.item_name ?? ""));
};
const hasClock = (t: string | null | undefined): t is string => !!t && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(t);
const lineAmount = (l: ReviewLine) => l.amount ?? (l.unit_price !== null && l.quantity !== null ? l.unit_price * l.quantity : l.unit_price);

/** Quy tắc chẩn đoán – dịch vụ (ICD_*) lấy từ bảng do bệnh viện nạp, không phải điều khoản văn bản BHYT: ghi rõ để người rà không coi là căn cứ xuất toán. */
export const HOSPITAL_ICD_TABLE_NOTE = "Nguồn: bảng chỉ định – ICD do bệnh viện nạp, không phải văn bản BHYT.";
/** Tỷ lệ % hợp lệ (0–100) hay không. */
const pct = (v: number | null | undefined): number | null => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 100 ? v : null;
/** Phần quỹ BHYT của khoản vượt giá trần: chênh × số lượng × TYLE_TT_DV × MUC_HUONG (thiếu cột nào thì coi 100% và ghi rõ trong mô tả). */
export function priceExcessFundShare(excessUnit: number, qty: number, payRatio: number | null | undefined, benefitRate: number | null | undefined): number {
  return Math.round(excessUnit * qty * ((pct(payRatio) ?? 100) / 100) * ((pct(benefitRate) ?? 100) / 100));
}
const priceShareNote = (payRatio: number | null | undefined, benefitRate: number | null | undefined): string => {
  const miss = [pct(payRatio) === null ? "TYLE_TT_DV" : null, pct(benefitRate) === null ? "MUC_HUONG" : null].filter(Boolean);
  return ` Tiền nguy cơ = chênh giá × số lượng × tỷ lệ thanh toán × mức hưởng.${miss.length ? ` File thiếu ${miss.join(", ")} nên phần đó tạm tính 100%.` : ""}`;
};

export const CORE_RULE_CODES = ["PRICE_ABOVE_NQ", "ICD_CONTRAINDICATED", "ICD_MISSING", "ICD_MISMATCH", "TECHNIQUE_NOT_APPROVED_FOR_DEPT", "XML_DEPT_MAPPING_WARNING", "NOT_CONCURRENT", "LIMIT_EXCEEDED", "DUPLICATE_ITEM"] as const;
export function runChecks(lines: ReviewLine[], ctx: ResolverContext, rec?: EvidenceRecorder): FindingDraft[] {
  const R = rec ?? new EvidenceRecorder();
  R.ran(...CORE_RULE_CODES);
  const noIcdRules = ctx.icdRules.size === 0 && !ctx.nameRules?.size && !ctx.icdDeny?.size;
  if (noIcdRules && lines.length) for (const c of ["ICD_CONTRAINDICATED", "ICD_MISSING", "ICD_MISMATCH"]) R.noRef(c, "Chưa nạp quy tắc chẩn đoán–dịch vụ của tổ chức", lines.length);
  if (!ctx.exclusions?.size && lines.length) R.noRef("NOT_CONCURRENT", "Chưa nạp danh mục dịch vụ không thanh toán đồng thời", lines.length);
  if (!ctx.limits?.length && lines.length) R.noRef("LIMIT_EXCEEDED", "Chưa cấu hình giới hạn thanh toán", lines.length);
  const out: FindingDraft[] = [];
  const seen = new Map<string, number>(); const seenAt = new Map<string, number>(); const amtAt = new Map<string, number>(); const firstAt = new Map<string, number>(); const timesOf = new Map<string, string[]>(); const timed = new Map<string, number>();
  const groupAmount = new Map<string, number>(); const firstAmount = new Map<string, number>();
  for (const l of lines) {
    const code = l.item_code.toLowerCase();
    // 1) Cận lâm sàng/dịch vụ lặp trong cùng ca (cùng ngày nếu có ngày).
    const key = dupKey(l);
    if (l.order_date) {
      const tkey = `${key}|${hasClock(l.order_at) ? l.order_at : "?"}`; seenAt.set(tkey, (seenAt.get(tkey) ?? 0) + 1);
      amtAt.set(tkey, (amtAt.get(tkey) ?? 0) + (lineAmount(l) ?? 0)); if (!firstAt.has(tkey)) firstAt.set(tkey, lineAmount(l) ?? 0);
      timesOf.set(key, [...(timesOf.get(key) ?? []), tkey]); if (hasClock(l.order_at)) timed.set(key, (timed.get(key) ?? 0) + 1);
      seen.set(key, (seen.get(key) ?? 0) + 1);
      groupAmount.set(key, (groupAmount.get(key) ?? 0) + (lineAmount(l) ?? 0)); if (!firstAmount.has(key)) firstAmount.set(key, lineAmount(l) ?? 0);
    }
    // 2) Đơn giá vượt trần BHYT theo Nghị quyết.
    const ceiling = resolveCeiling(ctx, code, l.order_date);
    // Bảng giá rỗng cho file này chỉ là "chưa nạp" khi tổ chức thật sự chưa có danh mục giá; đã nạp mà mã không khớp (thuốc, VTYT...) thì dòng không thuộc phạm vi quy tắc.
    const noPriceForFile = ctx.priceCeiling.size === 0 && !ctx.pricePeriods?.size;
    if (noPriceForFile && !ctx.priceCatalogLoaded) R.noRef("PRICE_ABOVE_NQ", "Chưa nạp bảng giá trần theo Nghị quyết");
    else if (ceiling !== undefined) { if (l.unit_price === null) R.noData("PRICE_ABOVE_NQ", "Dòng có giá trần nhưng thiếu đơn giá"); else R.ok("PRICE_ABOVE_NQ"); }
    else if (ctx.pricePeriods?.has(code) || ctx.priceCeiling.has(code)) R.noData("PRICE_ABOVE_NQ", "Mã có giá trần nhưng thiếu ngày hoặc giai đoạn giá mâu thuẫn");
    if (ctx.diag && l.unit_price !== null && ceiling === undefined) {
      const k = noPriceForFile ? (ctx.priceCatalogLoaded ? null : "price_catalog_empty") : ctx.pricePeriods?.has(code) || ctx.priceCeiling.has(code) ? "price_conflict_or_undated" : null;
      if (k) ctx.diag[k] = (ctx.diag[k] ?? 0) + 1;
    }
    if (ceiling !== undefined && l.unit_price !== null && l.unit_price > ceiling) {
      out.push({ line_id: l.line_id ?? null, case_ref: l.case_ref, department: l.department, rule_code: "PRICE_ABOVE_NQ", issue_type: "SAI_MA_DICH_VU", risk_level: "MEDIUM", item_code: l.item_code, item_name: l.item_name, order_date: l.order_date, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff,
        // Thiếu số lượng: không tự coi =1. Cột đơn giá là GIÁ BỆNH VIỆN (DON_GIA_BV): phần vượt trần chưa chắc nằm trong số tiền đề nghị quỹ BHYT → không tính tiền, chỉ cảnh báo đối chiếu.
        // Bộ quy tắc v2.1: phần quỹ = chênh giá × số lượng × tỷ lệ thanh toán dịch vụ (TYLE_TT_DV) × mức hưởng (MUC_HUONG); phần người bệnh cùng chi trả không tính vào nguy cơ quỹ.
        amount_at_risk: l.unit_price_basis !== "BV" && typeof l.quantity === "number" && Number.isFinite(l.quantity) && l.quantity > 0 ? priceExcessFundShare(l.unit_price - ceiling, l.quantity, l.pay_ratio, l.benefit_rate) : null,
        description: `Đơn giá ${l.unit_price_basis === "BV" ? "bệnh viện " : ""}${l.unit_price.toLocaleString("vi-VN")} vượt giá BHYT theo NQ ${ceiling.toLocaleString("vi-VN")}.${l.unit_price_basis === "BV" ? " Cột là giá bệnh viện nên chưa xác định phần đề nghị quỹ BHYT thanh toán: không tính tiền, cần đối chiếu đơn giá BHYT (DON_GIA_BH)." : priceShareNote(l.pay_ratio, l.benefit_rate)}` });
    }
    // 3) Chẩn đoán so với quy tắc chỉ định (ALLOW) / chống chỉ định (DENY), theo mã mục hoặc theo tên dịch vụ đã chuẩn hóa.
    const byName = l.item_name ? ctx.nameRules?.get(nameKey(l.item_name)) : undefined;
    // Code-specific rules take precedence; a name-only reference must not expand or override them.
    const codeAllow = ctx.icdRules.get(code) ?? [];
    const codeDeny = ctx.icdDeny?.get(code) ?? [];
    const hasCodeRule = codeAllow.length > 0 || codeDeny.length > 0;
    const allowed = hasCodeRule ? codeAllow : (byName?.allow ?? []);
    const denied = hasCodeRule ? codeDeny : (byName?.deny ?? []);
    const codes = icdList(l.icd);
    if (!noIcdRules) { if (denied.length) { if (!codes.length) R.noData("ICD_CONTRAINDICATED", "Ca không có mã ICD"); else R.ok("ICD_CONTRAINDICATED"); } if (allowed.length) { R.ok("ICD_MISSING"); if (codes.length) R.ok("ICD_MISMATCH"); else R.noData("ICD_MISMATCH", "Ca không có mã ICD (đã ghi nhận ở ICD_MISSING)"); } }
    const base = { line_id: l.line_id ?? null, case_ref: l.case_ref, department: l.department, item_code: l.item_code, item_name: l.item_name, order_date: l.order_date, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff, amount_at_risk: null, issue_type: "CHI_DINH_KHONG_PHU_HOP_CHAN_DOAN" as IssueType };
    if (denied.length) {
      const hit = codes.find((c) => denied.some((p) => icdMatches(c, p)));
      if (hit) out.push({ ...base, rule_code: "ICD_CONTRAINDICATED", risk_level: "HIGH", description: `Chẩn đoán ${hit} thuộc nhóm chống chỉ định của dịch vụ này; cần đối chiếu hồ sơ. ${icdContraAdvice(denied)} ${HOSPITAL_ICD_TABLE_NOTE}` });
    }
    if (allowed.length) {
      if (!codes.length) out.push({ ...base, rule_code: "ICD_MISSING", risk_level: "MEDIUM", description: `Mục có quy tắc chẩn đoán nhưng ca không có mã ICD. ${icdMissingAdvice(allowed)} ${HOSPITAL_ICD_TABLE_NOTE}` });
      else if (!codes.some((c) => allowed.some((p) => icdMatches(c, p) || icdCoarseAllowed(c, p)))) out.push({ ...base, rule_code: "ICD_MISMATCH", risk_level: "MEDIUM", description: `Chẩn đoán ${codes.join(", ")} không thuộc nhóm được chỉ định. Chỉ là cảnh báo: cần đối chiếu triệu chứng, cận lâm sàng trong hồ sơ. ${icdMismatchAdvice(allowed)} ${HOSPITAL_ICD_TABLE_NOTE}` });
    }
    // 4) Kỹ thuật chưa được duyệt cho khoa (đặc tả 18/12/2026: hai tầng Mẫu 05/DM toàn cơ sở rồi theo khoa thực hiện XML3; xem bhyt-technique-dept.ts).
    const techFinding = checkTechniqueDept(l, ctx, R);
    if (techFinding) out.push(techFinding);
  }
  // 5) Hai dịch vụ không được thanh toán đồng thời xuất hiện trong cùng ca (cùng ngày nếu có ngày).
  if (ctx.exclusions?.size) {
    const byCase = new Map<string, ReviewLine[]>();
    for (const l of lines) { const k = l.case_ref.toLowerCase(); byCase.set(k, [...(byCase.get(k) ?? []), l]); }
    for (const group of byCase.values()) {
      for (const a of group) {
        const ex = ctx.exclusions.get(a.item_code.toLowerCase());
        if (!ex) continue;
        const partners = group.filter((x) => x !== a && ex.has(x.item_code.toLowerCase()) && x.item_code.toLowerCase() !== a.item_code.toLowerCase());
        const b = partners.find((x) => sameDoneDay(a, x)); // cùng ngày thực hiện (NGAY_TH_YL), thiếu mới dùng ngày y lệnh
        // Có dòng thuộc cặp nhưng thiếu ngày → không kết luận được "không cùng ngày" (không ghi nhận là đạt).
        if (!a.order_date) R.noData("NOT_CONCURRENT", "Dịch vụ thuộc cặp không đồng thời nhưng thiếu ngày");
        else if (!b && partners.some((x) => !x.order_date)) R.noData("NOT_CONCURRENT", "Dịch vụ cùng cặp trong ca nhưng thiếu ngày y lệnh");
        else R.ok("NOT_CONCURRENT");
        // Cặp có tính đối xứng và danh mục chưa nói dòng nào bị loại (quy trình chứa/kết quả tính từ dịch vụ khác — VBHN 17 Điều 4 khoản 4): không cộng thành tiền của cả hai dòng (đếm trùng).
        if (b) out.push({ line_id: a.line_id ?? null, case_ref: a.case_ref, department: a.department, rule_code: "NOT_CONCURRENT", issue_type: "CAN_LAM_SANG_LAP", risk_level: "MEDIUM", item_code: a.item_code, item_name: a.item_name, order_date: a.order_date, ordering_staff: a.ordering_staff, performing_staff: a.performing_staff, amount_at_risk: null, description: `Không thanh toán đồng thời với ${b.item_code}${b.item_name ? ` (${b.item_name})` : ""} trong cùng ca cùng ngày. Chưa xác định dòng nào bị loại nên không tính tiền: cần đối chiếu quy định của cặp dịch vụ.` });
      }
    }
  }
  // 6) Giới hạn số lượng theo ngày/ca/công suất cơ sở.
  for (const lim of ctx.limits ?? []) {
    if (!Number.isFinite(lim.max_quantity) || lim.max_quantity < 0 || !lim.match_value.trim() ||
        (lim.match_type === "NAME" && !nameKey(lim.match_value))) {
      R.noRef("LIMIT_EXCEEDED", "Cấu hình giới hạn không hợp lệ", lines.length);
      continue;
    }
    const matched = lines.filter((l) => {
      if (!limitMatches(lim, l)) return false;
      if (lim.scope !== "CASE" && !l.order_date) {
        R.noData("LIMIT_EXCEEDED", "Dòng thuộc giới hạn theo ngày nhưng thiếu ngày");
        return false;
      }
      if (lim.scope !== "FACILITY_DAY" && !(typeof l.quantity === "number" && Number.isFinite(l.quantity) && l.quantity > 0)) {
        R.noData("LIMIT_EXCEEDED", "Thiếu số lượng hợp lệ để so với giới hạn");
        return false;
      }
      R.ok("LIMIT_EXCEEDED");
      return true;
    });
    const label = `${lim.match_value}${lim.note ? ` — ${lim.note}` : ""}`;
    if (lim.scope === "FACILITY_DAY") {
      const byDay = new Map<string, Set<string>>();
      for (const l of matched) { const d = doneDay(l) ?? ""; if (!d) continue; byDay.set(d, (byDay.get(d) ?? new Set()).add(l.case_ref.toLowerCase())); }
      for (const [day, cases] of byDay) {
        if (cases.size <= lim.max_quantity) continue;
        for (const l of matched.filter((x) => doneDay(x) === day)) out.push({ line_id: l.line_id ?? null, case_ref: l.case_ref, department: l.department, rule_code: "LIMIT_EXCEEDED", issue_type: "KHAC", risk_level: "MEDIUM", cross: true, item_code: l.item_code, item_name: l.item_name, order_date: l.order_date, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff, amount_at_risk: null, description: `Ngày ${day} có ${cases.size} ca ${label}, vượt ngưỡng ${lim.max_quantity} ca/ngày.` });
      }
      continue;
    }
    const groups = new Map<string, ReviewLine[]>();
    for (const l of matched) { if (lim.scope === "CASE_DAY" && !l.order_date) continue; const k = `${l.case_ref.toLowerCase()}|${lim.scope === "CASE_DAY" ? l.order_date ?? "" : ""}`; groups.set(k, [...(groups.get(k) ?? []), l]); }
    for (const g of groups.values()) {
      const qty = g.reduce((n, l) => n + (typeof l.quantity === "number" && Number.isFinite(l.quantity) && l.quantity > 0 ? l.quantity : 0), 0); // cận dưới
      if (qty <= lim.max_quantity) continue;
      const first = g[0];
      out.push({ line_id: first.line_id ?? null, case_ref: first.case_ref, department: first.department, rule_code: "LIMIT_EXCEEDED", issue_type: "CAN_LAM_SANG_LAP", risk_level: "MEDIUM", item_code: first.item_code, item_name: first.item_name, order_date: first.order_date, ordering_staff: first.ordering_staff, performing_staff: first.performing_staff, amount_at_risk: null, description: `${label}: ${qty} lần${lim.scope === "CASE_DAY" ? ` trong ngày ${first.order_date ?? "?"}` : " trong ca"}, vượt ngưỡng ${lim.max_quantity}.` });
    }
  }
  const emitted = new Set<string>();
  for (const l of lines) {
    const key = dupKey(l);
    // Dòng giường theo ngày lặp nhiều lần trong ca là bình thường (mỗi ngày nằm viện một dòng), không phải chỉ định lặp.
    if (!isBedDayLine(l)) { if (!l.order_date) R.noData("DUPLICATE_ITEM", "Dòng thiếu ngày y lệnh"); else R.ok("DUPLICATE_ITEM"); }
    if ((seen.get(key) ?? 0) > 1 && !emitted.has(key) && !isBedDayLine(l)) {
      // Cùng ca + mã + ngày. Khóa trùng của chuẩn dữ liệu có cả giờ phút y lệnh: nếu MỌI dòng đều có giờ thì chỉ trùng khi cùng giờ phút (xét nghiệm/tiêm lặp trong ngày khác giờ là hợp lệ);
      // nếu có dòng không có giờ thì chỉ cảnh báo, không tính tiền (không phân biệt được lặp thật với lặp khác giờ).
      const n = seen.get(key) ?? 0; const nTimed = timed.get(key) ?? 0;
      const tkeys = [...new Set(timesOf.get(key) ?? [])];
      let dupAmount: number | null; let times = n; let note = "";
      if (nTimed === n) {
        const dupSubs = tkeys.filter((t) => (seenAt.get(t) ?? 0) > 1);
        if (!dupSubs.length) {
          // Thuốc đã tách theo giờ trong khóa (dupKey) nên tới đây là hiếm; mục khác (xét nghiệm, tiêm...) khác giờ phút: giữ cảnh báo cấp ngày (hành vi #926) nhưng KHÔNG tính tiền.
          if (dupByTime(l)) continue;
          dupAmount = null; note = " (các lần khác giờ phút y lệnh nên có thể hợp lệ; không tính tiền)";
        } else {
          dupAmount = Math.max(0, dupSubs.reduce((a, t) => a + (amtAt.get(t) ?? 0) - (firstAt.get(t) ?? 0), 0));
          times = dupSubs.reduce((a, t) => a + (seenAt.get(t) ?? 0), 0); note = " cùng giờ phút";
        }
      } else if (nTimed === 0) dupAmount = Math.max(0, (groupAmount.get(key) ?? 0) - (firstAmount.get(key) ?? 0));
      else { dupAmount = null; note = " (một phần dòng không có giờ y lệnh; chưa phân biệt lặp thật với lặp khác giờ nên không tính tiền)"; }
      if (dupAmount !== null && isPerToothDental(l)) { dupAmount = null; note += " (dịch vụ răng tính theo từng răng, thường là răng khác nhau; không tính tiền)"; }
      emitted.add(key);
      out.push({ line_id: l.line_id ?? null, case_ref: l.case_ref, department: l.department, rule_code: "DUPLICATE_ITEM", issue_type: "CAN_LAM_SANG_LAP", risk_level: "LOW", item_code: l.item_code, item_name: l.item_name, order_date: l.order_date, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff, amount_at_risk: dupAmount, description: dupByTime(l) ? `Thuốc có ${n} dòng cùng giờ y lệnh ${l.order_at!.replace("T", " ")} trong cùng ca.` : `Mục xuất hiện ${times} lần trong cùng ca${l.order_date ? " cùng ngày" : ""}${note}.` });
    }
  }
  // Một ca + quy tắc + mã mục chỉ một dòng kết quả.
  const uniq = new Map<string, FindingDraft>();
  for (const f of out) { const k = `${f.case_ref.toLowerCase()}|${f.rule_code}|${f.item_code.toLowerCase()}`; if (!uniq.has(k)) uniq.set(k, f); }
  return [...uniq.values()];
}

/** Mã tương đương CC.NNNN[.XXXX] → mã Phụ lục 1 TT23 (chương.số) dùng làm khóa danh mục kỹ thuật. */
export function equivToPl1(code: string): string | null {
  const m = /^(\d{1,2})\.(\d{1,4})(?:\.|$)/.exec(code.trim());
  return m ? `${Number(m[1])}.${Number(m[2])}` : null;
}


export type WorkbookRule = { item_code: string | null; item_name: string | null; item_name_key: string | null; rule_type: "ALLOW" | "DENY"; icd_prefix: string; basis: string | null };
/** Đọc các sheet quy tắc ICD (cột tên DVKT + cột ICD chỉ định/chống chỉ định) thành danh sách quy tắc; sheet không có cột phù hợp thì bỏ qua. */
export function parseRuleWorkbook(sheets: { name: string; rows: unknown[][] }[]): { invalidRangeAt: string | null; rules: WorkbookRule[]; sheets: { name: string; used: boolean; services: number }[] } {
  let invalidRangeAt: string | null = null;
  const rules = new Map<string, WorkbookRule>();
  const report: { name: string; used: boolean; services: number }[] = [];
  const cellText = (v: unknown) => (v === null || v === undefined ? "" : String(v).trim());
  for (const sh of sheets) {
    // The legacy resolver ORs code/name rules and cannot preserve product registration or clinical qualifiers.
    // Reject the whole scoped drug sheet before generic header detection; do not silently broaden its rules.
    const scopedDrugSheet = sh.rows.slice(0, 6).some(row => {
      const hdr = (row ?? []).map(c => normHeader(cellText(c)));
      return hdr.includes("ma thuoc") && hdr.includes("ten thuoc")
        && hdr.some(x => /^(chong|buoc) chi dinh ma benh$/.test(x))
        && hdr.some(x => ["so dang ky", "gioi tinh", "tuoi min", "tuoi max", "buoc dvkt", "duong dung", "dang bao che"].includes(x));
    });
    if (scopedDrugSheet) { report.push({ name: sh.name, used: false, services: 0 }); continue; }
    let h = -1, nameCol = -1, codeCol = -1, basisCol = -1; let icdCols: { i: number; type: "ALLOW" | "DENY" }[] = [];
    for (let r = 0; r < Math.min(sh.rows.length, 6) && h < 0; r++) {
      const hdr = (sh.rows[r] ?? []).map((c) => normHeader(cellText(c)));
      const nc = hdr.findIndex((x) => /(^| )(ten )?dvkt( |$)/.test(x) || x.startsWith("dvkt") || x === "ten dich vu" || x === "ten danh muc ky thuat");
      const ic = hdr.map((x, i) => ({ x, i })).filter(({ x }) => x.includes("icd") && !x.includes("ma icd")).map(({ x, i }) => ({ i, type: (x.includes("chong chi dinh") ? "DENY" : "ALLOW") as "ALLOW" | "DENY" }));
      if (nc >= 0 && ic.length) { h = r; nameCol = nc; icdCols = ic; codeCol = hdr.findIndex((x) => x.startsWith("ma dvkt")); basisCol = hdr.findIndex((x) => x.startsWith("can cu") || x.startsWith("dieu kien thanh toan") || x === "chi dinh"); continue; }
      // Danh mục thuốc: cột "Tên thương mại" (khớp tên thuốc trong file HIS) + "Mã ICD chẩn đoán" (chỉ định) / "Mã ICD chống chỉ định".
      const dn = hdr.findIndex((x) => x === "ten thuong mai");
      const di = hdr.map((x, i) => ({ x, i })).filter(({ x }) => x.startsWith("ma icd")).map(({ x, i }) => ({ i, type: (x.includes("chong chi dinh") ? "DENY" : "ALLOW") as "ALLOW" | "DENY" }));
      if (dn >= 0 && di.length) { h = r; nameCol = dn; icdCols = di; codeCol = hdr.findIndex((x) => x === "ma hsmt"); basisCol = hdr.findIndex((x) => x.startsWith("ghi chu")); }
      // Bảng thuốc theo mã BYT: "ma_thuoc", "ten_thuoc", "chong_chi_dinh_MA_BENH" (DENY), "buoc_chi_dinh_MA_BENH" (ALLOW: phải có một trong các mã này). Cột tuổi/giới/DVKT chưa dùng.
      const tn = hdr.findIndex((x) => x === "ten thuoc");
      const ti = hdr.map((x, i) => ({ x, i })).filter(({ x }) => /(chong|buoc) chi dinh ma benh/.test(x)).map(({ x, i }) => ({ i, type: (x.startsWith("chong") ? "DENY" : "ALLOW") as "ALLOW" | "DENY" }));
      if (h < 0 && tn >= 0 && ti.length) { h = r; nameCol = tn; icdCols = ti; codeCol = hdr.findIndex((x) => x === "ma thuoc"); basisCol = -1; }
    }
    if (h < 0) { report.push({ name: sh.name, used: false, services: 0 }); continue; }
    const names = new Set<string>();
    for (const [offset, row] of sh.rows.slice(h + 1).entries()) {
      const name = cellText(row[nameCol]);
      // Ô mã có thể chứa nhiều mã hoặc chú thích ("02.0145.1777, 01.0207.1777", "file TH mã"): chỉ nhận khi là đúng một mã; còn lại khớp theo tên.
      const rawCode = codeCol >= 0 ? cellText(row[codeCol]) : "";
      const code = /^[A-Za-z0-9._-]{1,40}$/.test(rawCode) ? rawCode : "";
      if (!name && !code) continue;
      const basis = basisCol >= 0 ? cellText(row[basisCol]).slice(0, 500) || null : null;
      for (const { i, type } of icdCols) {
        for (const pattern of parseIcdPatterns(cellText(row[i]), () => { invalidRangeAt ??= `${sh.name}, dòng ${offset + h + 2}, cột ${i + 1}`; })) {
          const key = name ? nameKey(name) : null;
          if (!key && !code) continue;
          const k = `${code.toLowerCase()}|${key ?? ""}|${type}|${pattern}`;
          if (!rules.has(k)) rules.set(k, { item_code: code || null, item_name: name || null, item_name_key: key, rule_type: type, icd_prefix: pattern, basis });
          names.add(key ?? code);
        }
      }
    }
    report.push({ name: sh.name, used: true, services: names.size });
  }
  return { rules: [...rules.values()], sheets: report, invalidRangeAt };
}

const CODE_RE = /\d{2}\.\d{4}\.\d{4}/g;
/** Đọc sheet "DVKT không thanh toán đồng thời": cột tên có mã trong ngoặc + cột các DVKT không thanh toán đồng thời. Dòng không có mã ở cả hai cột bị bỏ qua. */
export function parseExclusionSheets(sheets: { name: string; rows: unknown[][] }[]): { pairs: { code_a: string; code_b: string }[]; sheets: string[] } {
  const pairs = new Map<string, { code_a: string; code_b: string }>();
  const used: string[] = [];
  for (const sh of sheets) {
    const hasHeader = sh.rows.slice(0, 5).some((r) => (r ?? []).some((c) => normHeader(String(c ?? "")).includes("khong thanh toan dong thoi")));
    if (!hasHeader) continue;
    used.push(sh.name);
    for (const row of sh.rows) {
      const a = String(row[1] ?? "").match(CODE_RE) ?? [];
      const b = String(row[2] ?? "").match(CODE_RE) ?? [];
      for (const x of a) for (const y of b) { if (x === y) continue; const [lo, hi] = x < y ? [x, y] : [y, x]; pairs.set(`${lo}|${hi}`, { code_a: lo, code_b: hi }); }
    }
  }
  return { pairs: [...pairs.values()], sheets: used };
}

/** Chuẩn hóa số chứng chỉ hành nghề để so khớp (bỏ khoảng trắng, chữ thường). */
export const licenseKey = (v: string) => v.toLowerCase().replace(/\s+/g, "");

/** Đọc danh sách giới hạn dạng văn bản: mỗi dòng "phạm vi ; kiểu khớp ; giá trị ; tối đa ; ghi chú" (cách nhau bằng Tab hoặc dấu chấm phẩy). */
export function parseLimitLines(text: string): { limits: ReviewLimit[]; errors: string[] } {
  const limits: ReviewLimit[] = []; const errors: string[] = [];
  text.split("\n").map((l) => l.trim()).filter(Boolean).forEach((line, i) => {
    const [scope, type, value, max, ...note] = line.split(/\t|;/).map((x) => x.trim());
    const n = Number((max ?? "").replace(",", "."));
    if (!["CASE_DAY", "CASE", "FACILITY_DAY"].includes((scope ?? "").toUpperCase()) || !["CODE", "PREFIX", "NAME"].includes((type ?? "").toUpperCase()) || !value || value.length > 120 ||
        (type.toUpperCase() === "NAME" && !nameKey(value)) || !/^\d+(?:[.,]\d{1,2})?$/.test(max ?? "") || n >= 100000000) { errors.push(`Dòng ${i + 1}: cần dạng "CASE_DAY|CASE|FACILITY_DAY ; CODE|PREFIX|NAME ; giá trị ; số tối đa ; ghi chú".`); return; }
    limits.push({ scope: scope.toUpperCase() as ReviewLimit["scope"], match_type: type.toUpperCase() as ReviewLimit["match_type"], match_value: value, max_quantity: n, note: note.join(" ").trim() || null });
  });
  return { limits, errors };
}

/** Chương cận lâm sàng (khoa chỉ định khác khoa thực hiện): chẩn đoán hình ảnh, xét nghiệm, thăm dò chức năng, giải phẫu bệnh, nội soi chẩn đoán – can thiệp
 * (đơn vị nội soi thực hiện theo chỉ định của khoa khác; file chỉ có khoa chỉ định nên không so được với khoa được duyệt). Nhận theo tên chương của danh mục. */
export function isPerformingOnlyGroup(groupName: string | null | undefined): boolean {
  const k = nameKey(groupName ?? "");
  return /\b(dien quang|chan doan hinh anh|huyet hoc|hoa sinh|vi sinh|ky sinh trung|xet nghiem|tham do chuc nang|giai phau benh|nscd can thiep|noi soi chan doan)\b/.test(k);
}
