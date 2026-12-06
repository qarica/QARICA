import { normHeader, parseNumber, parseDate } from "./technique-sources";
import type { IssueType, RiskLevel } from "./bhyt-review";

// Bộ máy rà soát rủi ro BHYT từ file xuất HIS. Hàm thuần (không đọc DB) để kiểm thử; dữ liệu tra cứu do API nạp vào ResolverContext.
// KHÔNG lưu và KHÔNG yêu cầu định danh người bệnh: chỉ dùng mã ca/mã HSBA nội bộ.
export type ReviewLine = { case_ref: string; department: string | null; icd: string | null; item_code: string; item_name: string | null; quantity: number | null; unit_price: number | null; amount: number | null; order_date: string | null };
export type FindingDraft = { case_ref: string; department: string | null; rule_code: string; issue_type: IssueType; risk_level: RiskLevel; item_code: string; item_name: string | null; amount_at_risk: number | null; description: string; order_date: string | null };
export type ResolverContext = {
  /** Trần giá BHYT (theo NQ) theo mã mục (chữ thường). Không có thì bỏ qua kiểm tra giá. */
  priceCeiling: Map<string, number>;
  /** Mã mục (chữ thường) → các tiền tố ICD được phép (từ quy tắc của bệnh viện). Mã không có quy tắc thì không kiểm tra. */
  icdRules: Map<string, string[]>;
  /** Mã mục (chữ thường) → khoa (chữ thường) đã được duyệt thực hiện kỹ thuật đó. Chỉ gồm mã đã khớp danh mục kỹ thuật. */
  approvedDepartments: Map<string, Set<string>>;
};

export const LINE_ALIASES: Record<keyof ReviewLine, string[]> = {
  case_ref: ["ma ca", "ma hsba", "ma ho so", "ma ho so benh an", "ma luot kham", "ma dot dieu tri", "so ho so", "ma noi bo", "ma ba", "ma benh an", "so benh an"],
  department: ["khoa", "khoa phong", "ten khoa", "khoa dieu tri"],
  icd: ["ma icd", "icd", "ma benh", "ma icd chinh", "ma benh chinh", "chan doan icd"],
  item_code: ["ma dich vu", "ma thuoc", "ma vtyt", "ma muc", "ma dvkt", "ma"],
  item_name: ["ten dich vu", "ten thuoc", "ten vtyt", "ten muc", "ten"],
  quantity: ["so luong", "sl"],
  unit_price: ["don gia", "don gia bhyt", "gia"],
  amount: ["thanh tien", "thanh tien bhyt", "tong tien"],
  order_date: ["ngay chi dinh", "ngay y lenh", "ngay su dung", "ngay"],
};

const text = (v: unknown) => (v === null || v === undefined ? "" : String(v).trim());
export function locateColumns(header: unknown[]): Partial<Record<keyof ReviewLine, number>> {
  const norm = header.map((h) => normHeader(text(h)));
  const found: Partial<Record<keyof ReviewLine, number>> = {};
  const used = new Set<number>();
  for (const field of Object.keys(LINE_ALIASES) as (keyof ReviewLine)[]) {
    // Khớp đúng tên cột trước, rồi mới khớp chứa cụm từ (cột "ma" trần chỉ khi không có cột nào tốt hơn).
    let idx = -1;
    for (const alias of LINE_ALIASES[field]) { idx = norm.findIndex((n, i) => !used.has(i) && n === alias); if (idx >= 0) break; }
    if (idx < 0) for (const alias of LINE_ALIASES[field]) { if (alias.length < 4) continue; idx = norm.findIndex((n, i) => !used.has(i) && n.includes(alias)); if (idx >= 0) break; }
    if (idx >= 0) { found[field] = idx; used.add(idx); }
  }
  return found;
}

export function findLinesHeader(rows: unknown[][]): number {
  let best = 0, score = -1;
  for (let i = 0; i < Math.min(rows.length, 20); i++) { const s = Object.keys(locateColumns(rows[i] ?? [])).length; if (s > score) { best = i; score = s; } }
  return best;
}

export function parseReviewLines(rows: unknown[][]): { lines: ReviewLine[]; skipped: number; columns: string[]; missing: string[] } {
  const h = findLinesHeader(rows);
  const cols = locateColumns(rows[h] ?? []);
  const missing = (["case_ref", "item_code"] as const).filter((f) => cols[f] === undefined).map((f) => (f === "case_ref" ? "Mã ca/Mã HSBA" : "Mã dịch vụ/thuốc/VTYT"));
  const lines: ReviewLine[] = [];
  let skipped = 0;
  if (missing.length) return { lines, skipped, columns: Object.keys(cols), missing };
  const cell = (r: unknown[], f: keyof ReviewLine) => (cols[f] === undefined ? undefined : r[cols[f]!]);
  for (const r of rows.slice(h + 1)) {
    if (!r || !r.some((c) => text(c))) continue;
    const case_ref = text(cell(r, "case_ref")); const item_code = text(cell(r, "item_code"));
    if (!case_ref || !item_code) { skipped++; continue; }
    lines.push({ case_ref, item_code, department: text(cell(r, "department")) || null, icd: text(cell(r, "icd")).toUpperCase() || null, item_name: text(cell(r, "item_name")) || null, quantity: parseNumber(cell(r, "quantity")), unit_price: parseNumber(cell(r, "unit_price")), amount: parseNumber(cell(r, "amount")), order_date: parseDate(cell(r, "order_date")) });
  }
  return { lines, skipped, columns: Object.keys(cols), missing };
}

const lineAmount = (l: ReviewLine) => l.amount ?? (l.unit_price !== null && l.quantity !== null ? l.unit_price * l.quantity : l.unit_price);

export function runChecks(lines: ReviewLine[], ctx: ResolverContext): FindingDraft[] {
  const out: FindingDraft[] = [];
  const seen = new Map<string, number>();
  for (const l of lines) {
    const code = l.item_code.toLowerCase();
    // 1) Cận lâm sàng/dịch vụ lặp trong cùng ca (cùng ngày nếu có ngày).
    const key = `${l.case_ref.toLowerCase()}|${code}|${l.order_date ?? ""}`;
    seen.set(key, (seen.get(key) ?? 0) + 1);
    // 2) Đơn giá vượt trần BHYT theo Nghị quyết.
    const ceiling = ctx.priceCeiling.get(code);
    if (ceiling !== undefined && l.unit_price !== null && l.unit_price > ceiling) {
      out.push({ case_ref: l.case_ref, department: l.department, rule_code: "PRICE_ABOVE_NQ", issue_type: "SAI_MA_DICH_VU", risk_level: "MEDIUM", item_code: l.item_code, item_name: l.item_name, order_date: l.order_date,
        amount_at_risk: (l.unit_price - ceiling) * (l.quantity ?? 1), description: `Đơn giá ${l.unit_price.toLocaleString("vi-VN")} vượt giá BHYT theo NQ ${ceiling.toLocaleString("vi-VN")}.` });
    }
    // 3) Chẩn đoán không nằm trong tiền tố ICD cho phép của mã mục (quy tắc do bệnh viện khai báo).
    const allowed = ctx.icdRules.get(code);
    if (allowed?.length) {
      const icd = l.icd || "";
      if (!icd) out.push({ case_ref: l.case_ref, department: l.department, rule_code: "ICD_MISSING", issue_type: "CHI_DINH_KHONG_PHU_HOP_CHAN_DOAN", risk_level: "MEDIUM", item_code: l.item_code, item_name: l.item_name, order_date: l.order_date, amount_at_risk: lineAmount(l), description: "Mục có quy tắc chẩn đoán nhưng ca không có mã ICD." });
      else if (!allowed.some((p) => icd.startsWith(p.toUpperCase()))) out.push({ case_ref: l.case_ref, department: l.department, rule_code: "ICD_MISMATCH", issue_type: "CHI_DINH_KHONG_PHU_HOP_CHAN_DOAN", risk_level: "HIGH", item_code: l.item_code, item_name: l.item_name, order_date: l.order_date, amount_at_risk: lineAmount(l), description: `Chẩn đoán ${icd} không thuộc nhóm được chỉ định (${allowed.join(", ")}).` });
    }
    // 4) Kỹ thuật chưa được duyệt cho khoa chỉ định (chỉ xét mã đã khớp danh mục kỹ thuật).
    const approved = ctx.approvedDepartments.get(code);
    if (approved && l.department && !approved.has(l.department.toLowerCase())) {
      out.push({ case_ref: l.case_ref, department: l.department, rule_code: "TECHNIQUE_NOT_APPROVED_FOR_DEPT", issue_type: "KY_THUAT_NGOAI_DANH_MUC", risk_level: "HIGH", item_code: l.item_code, item_name: l.item_name, order_date: l.order_date, amount_at_risk: lineAmount(l), description: `Kỹ thuật chưa được duyệt cho khoa ${l.department}.` });
    }
  }
  const emitted = new Set<string>();
  for (const l of lines) {
    const key = `${l.case_ref.toLowerCase()}|${l.item_code.toLowerCase()}|${l.order_date ?? ""}`;
    if ((seen.get(key) ?? 0) > 1 && !emitted.has(key)) {
      emitted.add(key);
      out.push({ case_ref: l.case_ref, department: l.department, rule_code: "DUPLICATE_ITEM", issue_type: "CAN_LAM_SANG_LAP", risk_level: "LOW", item_code: l.item_code, item_name: l.item_name, order_date: l.order_date, amount_at_risk: lineAmount(l), description: `Mục xuất hiện ${seen.get(key)} lần trong cùng ca${l.order_date ? " cùng ngày" : ""}.` });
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
