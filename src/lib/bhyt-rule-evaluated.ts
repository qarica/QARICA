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
/** Quy tắc đặc thù: đếm đúng các dòng thuộc đối tượng của quy tắc (tên dịch vụ đã bỏ dấu). */
const AD_HOC_SUBJECT: Record<string, RegExp> = {
  DVKT_OBSTETRIC_MONITOR_REPEAT: /monitoring san khoa|theo doi tim thai.*monitor/,
  DVKT_CHEST_DRAIN_REPEAT: /hut dan luu.*mang phoi|dan luu mang phoi.*ap luc am/,
  DVKT_HDF_ONLINE_FREQUENCY: /\bhdf\b|loc mau.*online/,
  DVKT_BIOPSY_WITHOUT_PATHOLOGY: /sinh thiet|ruot thua/,
  DVKT_CATHETER_IN_SURGERY: /(dat|thong) (sonde|ong thong) (bang quang|tieu)|thong tieu|sonde bang quang/,
  DVKT_CESAREAN_DRESSING_OVER_3: /thay bang.*(lay thai|mo)/,
  ENDOSCOPY_DIAG_WITH_INTERVENTION: /noi soi/,
  SINUS_SURGERY_WITH_NASAL_POLYP: /xoang|polyp mui/,
  ENT_ENDOSCOPY_WITH_EAR_WAX: /noi soi tai mui hong|noi soi tmh|nut bieu bi/,
  THYROID_US_WITH_NECK_US: /sieu am.*(giap|hach co|phan mem)/,
  DENGUE_NS1_AND_ANTIBODY: /dengue|ns1/,
  UTEROTONIC_WITH_NORMAL_DELIVERY: /oxytocin|methylergometrin|carbetocin|misoprostol|do de/,
};
export function ruleEvaluated(lines: ReviewLine[], opts: { scope?: string; hasXml?: boolean } = {}): Record<string, number> {
  const ev = labDrugEvaluated(lines);
  const norm = (l: ReviewLine) => normHeader(l.item_name ?? "");
  const keyed = lines.map((l) => ({ l, k: norm(l) }));
  for (const p of PAIR_RULES) { const code = `DVKT_PAIR_${p.id}`; ev[code] = keyed.filter((x) => x.k && (p.a(x.k) || p.b(x.k))).length; }
  for (const [code, re] of Object.entries(AD_HOC_SUBJECT)) ev[code] = keyed.filter((x) => x.k && re.test(x.k)).length;
  ev.DVKT_SEX_MISMATCH = lines.filter((l) => !!l.gender).length; // chỉ đánh giá được khi có giới tính
  ev.DVKT_SUFFIX_CODE_CHECK = lines.filter((l) => !!l.item_code).length;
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
    else if (c.startsWith("XML_") && opts.hasXml === false) n = 0; // file không có cột XML → quy tắc không chạy
    else if (c.startsWith("REF_") || ALL_LINES_PREFIX.test(c)) n = lines.length;
    if (n !== null) ev[c] = n;
  }
  return ev;
}
