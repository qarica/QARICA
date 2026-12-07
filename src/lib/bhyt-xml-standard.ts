import { normHeader, parseNumber } from "./technique-sources";
import type { FindingDraft } from "./bhyt-review-engine";

// Kiểm tra chuẩn dữ liệu XML BHYT theo QĐ 130/4750/3176/1931 và QĐ 3556/QĐ-BYT (sửa đổi trường dữ liệu).
// Hàm thuần: chỉ dùng cột có trong file xuất HIS; cột nào không có thì bỏ qua quy tắc tương ứng. Không hard-code theo bệnh viện:
// lương cơ sở (TLCS) là tham số do người dùng nhập khi rà soát, không đặt cứng trong mã.
export type XmlExtras = {
  case_ref: string; item_code: string; department: string | null; order_date: string | null;
  bed_code: string | null; icd_main: string | null; icd_secondary: string | null;
  t_bncct: number | null; t_bncct_lk: number | null; t_bhtt: number | null;
};

const ALIASES = {
  case_ref: ["ma lk", "ma ca", "ma hsba", "ma ho so", "ma dot dieu tri", "ma benh an", "so benh an"],
  item_code: ["ma dich vu", "ma thuoc", "ma vat tu", "ma vtyt", "ma muc", "ma dvkt", "ma"],
  bed_code: ["ma giuong"],
  icd_main: ["ma benh chinh", "ma benh"],
  icd_secondary: ["ma benh kt", "ma benh kem theo"],
  t_bncct: ["t bncct", "tien cung chi tra"],
  t_bncct_lk: ["t bncct lk"],
  t_bhtt: ["t bhtt"],
} as const;

const text = (v: unknown) => (v === null || v === undefined ? "" : String(v).trim());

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
  const xmlOnly = ["bed_code", "icd_secondary", "t_bncct", "t_bncct_lk", "t_bhtt"] as const;
  if (cols.case_ref === undefined || !xmlOnly.some((f) => cols[f] !== undefined)) return [];
  const cell = (r: unknown[], f: keyof typeof ALIASES) => (cols[f] === undefined ? "" : text(r[cols[f]!]));
  const out: XmlExtras[] = [];
  for (const r of rows.slice(headerRow + 1)) {
    if (!r || !r.some((c) => text(c))) continue;
    const case_ref = cell(r, "case_ref");
    if (!case_ref) continue;
    out.push({
      case_ref, item_code: cell(r, "item_code") || "XML", department: null, order_date: null,
      bed_code: cell(r, "bed_code") || null, icd_main: cell(r, "icd_main") || null, icd_secondary: cell(r, "icd_secondary") || null,
      t_bncct: cols.t_bncct === undefined ? null : parseNumber(r[cols.t_bncct]), t_bncct_lk: cols.t_bncct_lk === undefined ? null : parseNumber(r[cols.t_bncct_lk]),
      t_bhtt: cols.t_bhtt === undefined ? null : parseNumber(r[cols.t_bhtt]),
    });
  }
  return out;
}

/** MA_GIUONG theo QĐ 3556: X.Y.ZZZ (X: H/T; Y: 1-4; ZZZ: 001..) hoặc X.Y.ZZZ.MAKHOA khi khoa quá tải chuyển giường. */
export const BED_CODE_RE = /^[HT]\.[1-4]\.\d{3}(\.[A-Za-z0-9_-]+)?$/;
const splitIcd = (v: string) => v.split(/[;,|\s]+/).map((x) => x.trim()).filter(Boolean);
const base = (e: XmlExtras) => ({ case_ref: e.case_ref, department: e.department, item_code: e.item_code, item_name: null, order_date: e.order_date, amount_at_risk: null as number | null });

export function runXmlStandardChecks(extras: XmlExtras[], opts: { basicSalary?: number | null } = {}): FindingDraft[] {
  const out: FindingDraft[] = [];
  const caseSeen = new Set<string>();
  for (const e of extras) {
    if (e.bed_code && !BED_CODE_RE.test(e.bed_code)) {
      out.push({ ...base(e), rule_code: "XML_BED_CODE_FORMAT", issue_type: "SAI_MA_DICH_VU", risk_level: "MEDIUM", description: `Mã giường "${e.bed_code}" sai định dạng X.Y.ZZZ (H/T . 1–4 . số thứ tự 3 chữ số) theo QĐ 3556.` });
    }
    const ck = e.case_ref.toLowerCase();
    if (caseSeen.has(ck)) continue;
    caseSeen.add(ck);
    const group = extras.filter((x) => x.case_ref.toLowerCase() === ck);
    const main = group.map((x) => x.icd_main).find(Boolean) ?? null;
    if (main && splitIcd(main).length > 1) {
      out.push({ ...base(e), item_code: "XML1", rule_code: "XML_ICD_MAIN_MULTIPLE", issue_type: "KHAC", risk_level: "MEDIUM", description: `Mã bệnh chính có ${splitIcd(main).length} mã (${splitIcd(main).join(", ")}); chuẩn chỉ cho phép 01 mã bệnh chính.` });
    }
    const sec = group.map((x) => x.icd_secondary).find(Boolean) ?? null;
    if (sec && splitIcd(sec).length > 12) {
      out.push({ ...base(e), item_code: "XML1", rule_code: "XML_ICD_SECONDARY_OVER_12", issue_type: "KHAC", risk_level: "LOW", description: `Có ${splitIcd(sec).length} mã bệnh kèm theo; chuẩn chỉ cho phép tối đa 12.` });
    }
    const cc = group.map((x) => x.t_bncct).find((v) => v !== null && v !== undefined) ?? null;
    const lk = group.map((x) => x.t_bncct_lk).find((v) => v !== null && v !== undefined) ?? null;
    const cap = opts.basicSalary && opts.basicSalary > 0 ? 6 * opts.basicSalary : null;
    if (cap !== null && cc !== null && lk !== null && cc + lk > cap) {
      const over = cc + lk - cap;
      out.push({ ...base(e), item_code: "XML1", rule_code: "XML_COPAY_OVER_6TLCS", issue_type: "KHAC", risk_level: "HIGH", amount_at_risk: over,
        description: `Cùng chi trả lũy kế (${(cc + lk).toLocaleString("vi-VN")}) vượt 6 tháng lương cơ sở (${cap.toLocaleString("vi-VN")}). Nếu người bệnh tham gia BHYT liên tục đủ 5 năm: T_BNCCT phải = 6 TLCS − T_BNCCT_LK và phần dư ${over.toLocaleString("vi-VN")} chuyển vào T_BHTT (QĐ 3556).` });
    }
  }
  return out;
}
