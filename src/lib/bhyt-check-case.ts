// "Kiểm một ca" ở Tra cứu nhanh: người dùng nhập tay một ca (DVKT/thuốc + ICD là đủ), máy chủ dựng thành các dòng chi phí
// như file HIS rồi chạy CÙNG bộ máy rà soát với nạp file (evaluateReviewRows), để kết quả hai nơi khớp nhau.
// File này không truy cập dữ liệu: chỉ dựng dòng và tóm tắt kết quả, dùng được cả ở trình duyệt.

export type CheckCaseItem = {
  kind: "DVKT" | "THUOC" | "VTYT";
  /** Mã đưa vào cột mã dịch vụ/thuốc: mã tương đương (DVKT), mã thuốc BHYT, mã VTYT. */
  code: string;
  name: string;
  quantity?: number | null;
  unit_price?: number | null;
  route?: string | null;
  dose?: string | null;
  drug_days?: number | null;
  /** Ngày y lệnh riêng của dòng (mặc định lấy ngày y lệnh của ca). */
  order_date?: string | null;
  exec_date?: string | null;
  ordering_staff?: string | null;
  performing_staff?: string | null;
  device_code?: string | null;
  result_value?: string | null;
  /** Tỷ lệ thanh toán của dòng (%), ví dụ albumin 70. */
  pay_ratio?: number | null;
  /** MA_NHOM; với DVKT máy chủ tự điền theo phân loại PTTT và chương của danh mục kỹ thuật (groupFromTechnique). */
  group_code?: string | null;
};

export type CheckCaseInput = {
  items: CheckCaseItem[];
  icd_main: string;
  icd_other?: string | null;
  department?: string | null;
  order_date?: string | null;
  visit_type?: string | null;
  birth_date?: string | null;
  age_years?: number | null;
  gender?: string | null;
  card_no?: string | null;
  admit_date?: string | null;
  discharge_date?: string | null;
  weight_kg?: number | null;
  /** MA_DOITUONG_KCB (QĐ 3276), ví dụ 1.1, 2, 3.3. */
  kcb_object_code?: string | null;
  /** Mức hưởng BHYT (%). */
  benefit_rate?: number | null;
  ordering_staff?: string | null;
  performing_staff?: string | null;
};

export const CHECK_CASE_REF = "KIEM-MOT-CA";
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const icdList = (s: string | null | undefined) => String(s ?? "").toUpperCase().split(/[\s;,]+/).map((x) => x.trim()).filter((x) => /^[A-Z]\d{2}(\.?\w{0,4})?$/.test(x));

/** Kiểm dữ liệu nhập; trả về câu báo lỗi bằng tiếng Việt hoặc null khi hợp lệ. */
export function validateCheckCase(input: CheckCaseInput | null | undefined): string | null {
  if (!input || !Array.isArray(input.items) || !input.items.length) return "Cần chọn ít nhất một dịch vụ kỹ thuật hoặc thuốc.";
  if (input.items.length > 30) return "Mỗi lần kiểm tối đa 30 dòng.";
  if (!icdList(input.icd_main).length) return "Cần nhập mã ICD chính (ví dụ E11 hoặc I10).";
  for (const it of input.items) {
    if (!it || !String(it.code ?? "").trim()) return "Có dòng chưa có mã dịch vụ hoặc thuốc.";
    if (!["DVKT", "THUOC", "VTYT"].includes(it.kind)) return "Loại dòng không hợp lệ.";
  }
  for (const d of [input.order_date, input.birth_date, input.admit_date, input.discharge_date, ...input.items.flatMap((i) => [i.order_date, i.exec_date])]) {
    if (d && !DATE.test(d)) return "Ngày phải theo dạng năm-tháng-ngày.";
  }
  return null;
}

const HEADER = ["MA_LK", "MA_BN", "MA_DICH_VU", "TEN_DICH_VU", "MA_THUOC", "TEN_THUOC", "MA_VAT_TU", "TEN_VAT_TU", "MA_NHOM", "MA_BENH", "MA_BENHKHAC", "MA_KHOA", "NGAY_YL", "NGAY_TH_YL", "NGAY_VAO", "NGAY_RA", "NGAY_SINH", "TUOI", "GIOI_TINH", "CAN_NANG", "MA_THE_BHYT", "MA_LOAI_KCB", "MA_DOITUONG_KCB", "MUC_HUONG", "SO_LUONG", "DON_GIA_BH", "THANH_TIEN_BH", "TYLE_TT_DV", "DUONG_DUNG", "LIEU_DUNG", "SO_NGAY_DUNG_THUOC", "MA_BAC_SI", "NGUOI_THUC_HIEN", "MA_MAY", "KET_QUA_XN"] as const;

/** MA_NHOM theo loại dòng (QĐ 130/3176 Phụ lục: 4 thuốc trong danh mục, 10 VTYT); DVKT để trống vì nhóm do danh mục quyết định. */
const groupOf = (it: CheckCaseItem) => (it.group_code ? String(it.group_code) : it.kind === "THUOC" ? "4" : it.kind === "VTYT" ? "10" : "");

/**
 * MA_NHOM của một DVKT suy từ danh mục kỹ thuật của bệnh viện: phân loại P* là phẫu thuật (8), T* là thủ thuật (18);
 * không có phân loại thì theo chương TT 23: 22–25 xét nghiệm (1), 18 chẩn đoán hình ảnh (2), 21 thăm dò chức năng (3). Không suy được thì để trống.
 */
export function groupFromTechnique(techniqueClass: string | null | undefined, pl1Code: string): string {
  const c = String(techniqueClass ?? "").trim().toUpperCase();
  if (c.startsWith("P")) return "8";
  if (c.startsWith("T")) return "18";
  const ch = Number(String(pl1Code).split(".")[0]);
  if ([22, 23, 24, 25].includes(ch)) return "1";
  if (ch === 18) return "2";
  if (ch === 21) return "3";
  return "";
}

/** Dựng các dòng chi phí giống file HIS cho một ca nhập tay. Ô bỏ trống giữ trống để quy tắc cần dữ liệu đó báo "chưa kiểm được". */
export function checkCaseRows(input: CheckCaseInput, today: string): unknown[][] {
  const order = input.order_date && DATE.test(input.order_date) ? input.order_date : today;
  const icds = icdList(input.icd_main);
  const other = [...icds.slice(1), ...icdList(input.icd_other)].join(";");
  const rows: unknown[][] = [[...HEADER]];
  for (const it of input.items) {
    const qty = it.quantity && it.quantity > 0 ? it.quantity : 1;
    const price = it.unit_price !== null && it.unit_price !== undefined && Number.isFinite(it.unit_price) ? it.unit_price : null;
    const code = String(it.code).trim(), name = String(it.name ?? "").trim();
    const od = it.order_date && DATE.test(it.order_date) ? it.order_date : order;
    const rec: Record<(typeof HEADER)[number], unknown> = {
      MA_LK: CHECK_CASE_REF, MA_BN: CHECK_CASE_REF, MA_DICH_VU: it.kind === "DVKT" ? code : "", TEN_DICH_VU: it.kind === "DVKT" ? name : "", MA_THUOC: it.kind === "THUOC" ? code : "", TEN_THUOC: it.kind === "THUOC" ? name : "",
      MA_VAT_TU: it.kind === "VTYT" ? code : "", TEN_VAT_TU: it.kind === "VTYT" ? name : "", MA_NHOM: groupOf(it),
      MA_BENH: icds[0], MA_BENHKHAC: other, MA_KHOA: input.department ?? "", NGAY_YL: od, NGAY_TH_YL: it.exec_date && DATE.test(it.exec_date) ? it.exec_date : od,
      NGAY_VAO: input.admit_date ?? "", NGAY_RA: input.discharge_date ?? "", NGAY_SINH: input.birth_date ?? "", TUOI: input.birth_date ? "" : input.age_years ?? "",
      GIOI_TINH: input.gender ?? "", CAN_NANG: input.weight_kg ?? "", MA_THE_BHYT: input.card_no ?? "", MA_LOAI_KCB: input.visit_type ?? "", MA_DOITUONG_KCB: input.kcb_object_code ?? "", MUC_HUONG: input.benefit_rate ?? "",
      SO_LUONG: qty, DON_GIA_BH: price ?? "", THANH_TIEN_BH: price === null ? "" : Math.round(price * qty), TYLE_TT_DV: it.pay_ratio ?? "",
      DUONG_DUNG: it.kind === "THUOC" ? it.route ?? "" : "", LIEU_DUNG: it.kind === "THUOC" ? it.dose ?? "" : "", SO_NGAY_DUNG_THUOC: it.kind === "THUOC" ? it.drug_days ?? "" : "",
      MA_BAC_SI: it.ordering_staff ?? input.ordering_staff ?? "", NGUOI_THUC_HIEN: it.performing_staff ?? input.performing_staff ?? "", MA_MAY: it.device_code ?? "", KET_QUA_XN: it.result_value ?? "",
    };
    rows.push(HEADER.map((h) => rec[h] ?? ""));
  }
  return rows;
}

export type RuleEvidenceLite = { ran: boolean; applicable: number; evaluated: number; insufficient: number; reference_missing: number; skipped: number; failed: number; passed: number; reasons: string[] };
export type CheckFinding = { rule_code: string; item_code?: string | null; item_name?: string | null; description?: string | null; risk_level?: string | null; amount_at_risk?: number | null };
export type CheckRuleResult = { code: string; label: string; status: "FAIL" | "PASS" | "UNKNOWN"; /** Với "Chưa kiểm được": thiếu ô nhập (INPUT), thiếu danh mục/cấu hình của bệnh viện (CATALOG), hay chỉ có trong file XML (FILE). */ need: "INPUT" | "CATALOG" | "FILE" | null; reasons: string[]; findings: { item: string; code: string; description: string; risk: string | null; amount: number | null }[]; guide: string; hint: string[] };
export type CheckCaseSummary = { verdict: "FAIL" | "UNKNOWN_ONLY" | "PASS"; fail: number; pass: number; unknown: number; not_applicable: number; disabled: number; rules: CheckRuleResult[] };

// Cột XML trong lý do "thiếu dữ liệu" → ô nhập trên màn Kiểm một ca, để người dùng biết cần thêm đúng trường nào.
const FIELD_HINTS: [RegExp, string[]][] = [
  [/ngay[_ ]?sinh|tu[oổ]i\b|ngày sinh|độ tuổi/i, ["Ngày sinh hoặc tuổi"]],
  [/gioi[_ ]?tinh|giới tính/i, ["Giới tính"]],
  [/ma[_ ]?the|thẻ bhyt|the bhyt/i, ["Mã thẻ BHYT"]],
  [/vào\/ra|vao\/ra|ngày vào hoặc ngày ra|số ngày điều trị|thời gian đợt|thoi gian dot/i, ["Ngày vào viện", "Ngày ra viện"]],
  [/ngay[_ ]?vao\b|ngày vào(?!\/)/i, ["Ngày vào viện"]],
  [/ngay[_ ]?ra\b|ngày ra\b/i, ["Ngày ra viện"]],
  [/ma[_ ]?loai[_ ]?kcb|loại kcb|loai kcb/i, ["Loại khám chữa bệnh"]],
  [/ma[_ ]?doituong[_ ]?kcb|đối tượng kcb/i, ["Mã đối tượng KCB"]],
  [/muc[_ ]?huong|mức hưởng/i, ["Mức hưởng"]],
  [/tỷ lệ thanh toán|ty le thanh toan|tyle[_ ]?tt/i, ["Tỷ lệ thanh toán của dòng"]],
  [/duong[_ ]?dung|đường dùng/i, ["Đường dùng của thuốc"]],
  [/so[_ ]?ngay[_ ]?dung|số ngày dùng/i, ["Số ngày dùng thuốc"]],
  [/lieu[_ ]?dung|liều dùng/i, ["Liều dùng"]],
  [/can[_ ]?nang|cân nặng/i, ["Cân nặng"]],
  [/ma[_ ]?may\b|mã máy/i, ["Mã máy thực hiện"]],
  [/nguoi[_ ]?thuc[_ ]?hien|người thực hiện/i, ["Người thực hiện"]],
  [/ma[_ ]?bac[_ ]?si|người chỉ định|bác sĩ chỉ định/i, ["Người chỉ định"]],
  [/ma[_ ]?khoa\b|khoa thực hiện|khoa chỉ định|thiếu khoa/i, ["Khoa"]],
  [/kết quả xét nghiệm|ket qua xet nghiem|egfr/i, ["Kết quả xét nghiệm"]],
  [/don[_ ]?gia|đơn giá/i, ["Đơn giá"]],
];
export const fieldHints = (reasons: string[]): string[] => [...new Set(reasons.flatMap((r) => FIELD_HINTS.filter(([re]) => re.test(r)).flatMap(([, f]) => f)))];

/**
 * Gộp bằng chứng thực thi của từng quy tắc với phát hiện thành kết quả theo quy tắc: Không đạt (có phát hiện), Đạt (đã kết luận, không phát hiện),
 * Chưa kiểm được (thuộc phạm vi nhưng thiếu dữ liệu nhập hoặc danh mục). Quy tắc đã tắt trong Cấu hình không được tính.
 */
export function summarizeCheckCase(evidence: Record<string, RuleEvidenceLite>, findings: CheckFinding[], catalog: { code: string; label: string; guide: string }[], enabledOf: (code: string) => boolean): CheckCaseSummary {
  const byCode = new Map(catalog.map((c) => [c.code, c]));
  const found = new Map<string, CheckFinding[]>();
  for (const f of findings) found.set(f.rule_code, [...(found.get(f.rule_code) ?? []), f]);
  const codes = new Set([...Object.keys(evidence), ...found.keys()]);
  const rules: CheckRuleResult[] = [];
  let disabled = 0, notApplicable = 0;
  for (const code of codes) {
    if (!enabledOf(code)) { disabled++; continue; }
    const e = evidence[code];
    const fs = found.get(code) ?? [];
    const meta = byCode.get(code);
    const label = meta?.label ?? code;
    const guide = meta?.guide ?? "";
    const out = (status: CheckRuleResult["status"], reasons: string[]) => {
      const hint = status === "UNKNOWN" ? fieldHints(reasons) : [];
      const need: CheckRuleResult["need"] = status !== "UNKNOWN" ? null : e && e.reference_missing && !e.insufficient ? "CATALOG" : hint.length ? "INPUT" : "FILE";
      rules.push({ code, label, status, need, reasons, guide, hint, findings: fs.map((f) => ({ item: [f.item_code, f.item_name].filter(Boolean).join(" "), code: String(f.item_code ?? ""), description: String(f.description ?? ""), risk: f.risk_level ?? null, amount: typeof f.amount_at_risk === "number" ? f.amount_at_risk : null })) });
    };
    if (fs.length) { out("FAIL", e?.reasons ?? []); continue; }
    if (!e || (!e.applicable && !e.skipped)) { notApplicable++; continue; }
    if (e.insufficient || e.reference_missing) { out("UNKNOWN", e.reasons); continue; }
    if (e.evaluated) { out("PASS", []); continue; }
    notApplicable++;
  }
  const rank = { FAIL: 0, UNKNOWN: 1, PASS: 2 } as const;
  rules.sort((a, b) => rank[a.status] - rank[b.status] || a.label.localeCompare(b.label, "vi"));
  const fail = rules.filter((r) => r.status === "FAIL").length, pass = rules.filter((r) => r.status === "PASS").length, unknown = rules.filter((r) => r.status === "UNKNOWN").length;
  return { verdict: fail ? "FAIL" : unknown ? "UNKNOWN_ONLY" : "PASS", fail, pass, unknown, not_applicable: notApplicable, disabled, rules };
}
