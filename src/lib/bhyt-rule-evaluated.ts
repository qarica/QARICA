import type { ReviewLine } from "./bhyt-review-engine";
import { normHeader } from "./technique-sources";
import { buildRuleCatalog } from "./bhyt-rule-catalog";
import { CROSS_PATIENT_RULES } from "./bhyt-coverage";
import { PAIR_RULES } from "./bhyt-dvkt-rules";
import { labDrugEvaluated } from "./bhyt-lab-drug-rules";
import { isBedGroup, isDrugGroup, isExamGroup, isProcedureGroup, isSupplyGroup, maNhomKind } from "./bhyt-ma-nhom";

/**
 * Bằng chứng THỰC THI theo quy tắc cho cả catalog: số dòng nằm trong phạm vi mà quy tắc ĐÃ CHẠY trong lần gọi này.
 *  - Có bộ nhận diện riêng (xét nghiệm/thuốc/cặp DVKT): đếm đúng dòng khớp.
 *  - Quy tắc theo họ (giường, khám, CĐHA, PTTT, VTYT, dữ liệu XML/DQ…): đếm dòng thuộc loại dịch vụ của họ (theo MA_NHOM) hoặc toàn bộ dòng với quy tắc kiểm theo trường dữ liệu.
 *  - Quy tắc liên người bệnh chỉ tính khi lần gọi có phạm vi cross/all (lượt local không đánh giá chúng).
 *  - Quy tắc KHÔNG có bộ đếm (vd các quy tắc DVKT đặc thù, thông báo BHXH) → không có khóa → báo cáo ghi INSUFFICIENT_DATA, không PASS.
 */
const ALL_LINES_PREFIX = /^(DQ_|XML_|ICD_|PRICE_|DUPLICATE_|NOT_CONCURRENT|LIMIT_|ADMIN_|REFERRAL|TECHNIQUE_|EQUIP_|HD_)/;
export function ruleEvaluated(lines: ReviewLine[], opts: { scope?: string } = {}): Record<string, number> {
  const ev = labDrugEvaluated(lines);
  const norm = (l: ReviewLine) => normHeader(l.item_name ?? "");
  const keyed = lines.map((l) => ({ l, k: norm(l) }));
  for (const p of PAIR_RULES) { const code = `DVKT_PAIR_${p.id}`; ev[code] = keyed.filter((x) => x.k && (p.a(x.k) || p.b(x.k))).length; }
  const cnt = (f: (l: ReviewLine) => boolean) => lines.filter(f).length;
  const nBed = cnt((l) => isBedGroup(l.group_code)), nExam = cnt((l) => isExamGroup(l.group_code)), nImg = cnt((l) => { const k = maNhomKind(l.group_code); return k === "IMAGING" || k === "FUNCTIONAL"; });
  const nProc = cnt((l) => isProcedureGroup(l.group_code)), nSupply = cnt((l) => isSupplyGroup(l.group_code)), nDrug = cnt((l) => isDrugGroup(l.group_code));
  const nStaff = cnt((l) => !!(l.performing_staff || l.ordering_staff));
  const cross = new Set<string>(CROSS_PATIENT_RULES as readonly string[]);
  for (const r of buildRuleCatalog()) {
    const c = r.code;
    if (cross.has(c) && opts.scope === "local") { delete ev[c]; continue; } // lượt local không đánh giá quy tắc liên người bệnh
    if (c in ev) continue;
    let n: number | null = null;
    if (c.startsWith("BED_")) n = nBed;
    else if (c.startsWith("EXAM_")) n = nExam;
    else if (c.startsWith("CDHA_")) n = nImg;
    else if (c.startsWith("PTTT_")) n = nProc;
    else if (c.startsWith("VTYT_")) n = nSupply;
    else if (c.startsWith("REF_STAFF")) n = nStaff;
    else if (c.startsWith("REF_DRUG")) n = nDrug;
    else if (c.startsWith("REF_") || ALL_LINES_PREFIX.test(c)) n = lines.length;
    if (n !== null) ev[c] = n;
  }
  return ev;
}
