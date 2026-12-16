import { P0_SOURCE } from "./bhyt-p0-source.generated";
import { DRUG_INTERACTIONS_QD5948 } from "./bhyt-drug-interaction-data";
import type { ReviewLine } from "./bhyt-review-engine";

// Internal workbook is a review reference, NOT a verified payment/clinical decision table.
// Keep all matches as manual review evidence; never emit a financial denial.
const key = (v: unknown): string => String(v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/đ/g,"d").trim().replace(/\s+/g," ");
const icdCode = (v: string): string => v.trim().toUpperCase().replace(/[†*]/g,"");
const tokens = (v: string): string[] => v.split(/[;,|\s]+/).map(icdCode).filter(x => /^[A-Z]\d{2}(?:\.\d+)?$/.test(x));
const matches = (a: string,b: string): boolean => a === b || a.startsWith(b+".");
type SourceDrug = (typeof P0_SOURCE.drugIcd)[number];
type SourcePayment = (typeof P0_SOURCE.payment)[number];
export type P0Review = { status: "NO_REFERENCE" | "INSUFFICIENT" | "MANUAL_REVIEW"; reasons: string[]; sourceRows: SourceDrug[]; paymentRows: SourcePayment[]; amountAtRisk: null };
export function reviewP0Drug(line: ReviewLine, ingredient?: string | null): P0Review {
  const code = key(line.item_code), reg = key(line.registration_number);
  const candidates = P0_SOURCE.drugIcd.filter(r => key(r.code) === code);
  const rows = reg ? candidates.filter(r => key(r.registration) === reg && key(r.name) === key(line.item_name)) : [];
  const reasons: string[] = [];
  let missing = false;
  if (candidates.length && !rows.length) { missing = true; reasons.push("Thiếu hoặc không khớp số đăng ký/tên chế phẩm; không áp dụng ICD theo mã thuốc chung."); }
  const diagnoses = tokens(line.icd ?? "");
  for (const r of rows) {
    if (r.minAge || r.maxAge) {
      const age = line.age_years;
      if (typeof age !== "number" || !Number.isFinite(age) || age < 0) { missing = true; reasons.push("Thiếu tuổi để đối chiếu điều kiện nguồn."); }
      else if ((r.minAge && age < Number(r.minAge)) || (r.maxAge && age > Number(r.maxAge))) reasons.push("Tuổi ngoài khoảng tham chiếu; cần xác minh hướng dẫn sử dụng.");
    }
    if (r.gender || r.requiredService) { missing = true; reasons.push("Điều kiện giới tính/DVKT cần xác minh riêng."); }
    if ((r.allow || r.deny) && !diagnoses.length) { missing = true; reasons.push("Thiếu ICD; không kết luận chống chỉ định."); }
    if (diagnoses.length && tokens(r.deny).some(p => diagnoses.some(c => matches(c,p)))) reasons.push("ICD trùng danh mục chống chỉ định nội bộ; cần kiểm tra hồ sơ và HDSD.");
    if (diagnoses.length && r.allow && tokens(r.allow).length && !tokens(r.allow).some(p => diagnoses.some(c => matches(c,p)))) reasons.push("Chưa thấy ICD chỉ định trong danh mục nội bộ; cần kiểm tra hồ sơ.");
  }
  const paymentCandidates = ingredient ? P0_SOURCE.payment.filter(r => key(r.ingredient) === key(ingredient)) : [];
  const paymentRows = paymentCandidates.filter(r => key(r.route) === key(line.route));
  if (paymentCandidates.length && !paymentRows.length) { missing = true; reasons.push("Chưa khớp đường dùng điều kiện thanh toán."); }
  if (paymentRows.length) reasons.push("Có điều kiện thanh toán: đối chiếu nguyên văn ghi chú, hạng cơ sở, chỉ định và ngoại lệ; không suy từ ICD đơn lẻ.");
  return { status: missing ? "INSUFFICIENT" : rows.length || paymentRows.length ? "MANUAL_REVIEW" : "NO_REFERENCE", reasons: [...new Set(reasons)], sourceRows: rows, paymentRows, amountAtRisk: null };
}

const alias = (v: string): string => key(v).replace(/\berytromycin\b/g,"erythromycin").replace(/\bhaloperidon\b/g,"haloperidol");
export function auditP0Interactions() {
  const contains = (name: string, parts: string[]) => parts.every(p => alias(name).includes(alias(p)));
  return P0_SOURCE.interaction.map(row => {
    const hits = DRUG_INTERACTIONS_QD5948.filter(p => (contains(row.a,p.a) && contains(row.b,p.b)) || (contains(row.b,p.a) && contains(row.a,p.b)));
    return { ...row, officialIds: [...new Set(hits.map(p => p.stt))], status: !hits.length ? "UNMATCHED" : hits.some(p => p.cond === row.conditional) ? "MATCH" : "CLASSIFICATION_DIFFERS" };
  });
}
