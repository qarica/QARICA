import { EvidenceRecorder } from "./bhyt-rule-evidence";
import { isTransferCode, normGroup, TECH_DEPT_GROUPS } from "./bhyt-technique-dept";
import { normHeader } from "./technique-sources";
import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";

/**
 * Điều kiện thanh toán chung của một DVKT (TT 35/2016/TT-BYT Điều 3 khoản 1, đã sửa bởi TT 39/2024/TT-BYT) và hai danh mục riêng
 * chưa có quy tắc nào khác kiểm:
 *  - Điều 3 khoản 1 điểm c: giá dịch vụ được cấp có thẩm quyền phê duyệt → DVKT_NO_APPROVED_PRICE (mã không có trong bảng giá BHYT đã nạp).
 *  - Mã tương đương phải có trong danh mục mã dịch vụ kỹ thuật dùng chung → DVKT_EQUIV_CODE_NOT_SHARED.
 *  - Điều 4 khoản 6 + Danh mục 3: DVKT tạm thời quỹ BHYT chưa thanh toán (16 dịch vụ) → DVKT_DM3_NOT_YET_COVERED.
 *  - Danh mục 1 mục 15 (Phẫu thuật nội soi có Robot): quỹ thanh toán 40% (nhóm đối tượng ưu tiên) hoặc 30% (đối tượng khác) → DVKT_ROBOT_PAY_RATIO_OVER.
 * Điều kiện "được phê duyệt thực hiện tại cơ sở" (điểm a) đã có ở TECHNIQUE_NOT_APPROVED_FOR_DEPT; giá vượt trần ở PRICE_ABOVE_NQ.
 * Mọi quy tắc ở đây chỉ cảnh báo đối chiếu, không tính tiền (amount_at_risk = null).
 */
export const PAYMENT_CONDITION_RULE_CODES: Record<string, string> = {
  DVKT_NO_APPROVED_PRICE: "DVKT có mã nhưng chưa có giá BHYT được phê duyệt trong bảng giá đã nạp",
  DVKT_EQUIV_CODE_NOT_SHARED: "Mã tương đương của DVKT không có trong danh mục mã dịch vụ kỹ thuật dùng chung",
  DVKT_DM3_NOT_YET_COVERED: "DVKT thuộc Danh mục 3: quỹ BHYT tạm thời chưa thanh toán",
  DVKT_ROBOT_PAY_RATIO_OVER: "Phẫu thuật nội soi có Robot thanh toán quá tỷ lệ 40%/30% của Danh mục 1",
};

const TT35 = "TT 35/2016/TT-BYT (hợp nhất tại 17/VBHN-BYT, đã sửa bởi TT 39/2024/TT-BYT)";
const WARN = "Chỉ cảnh báo đối chiếu, không tính tiền.";

export const PAYMENT_CONDITION_RULE_GUIDE: Record<string, { title: string; todo: string }> = {
  DVKT_NO_APPROVED_PRICE: { title: PAYMENT_CONDITION_RULE_CODES.DVKT_NO_APPROVED_PRICE, todo: `${TT35} Điều 3 khoản 1 điểm c: quỹ BHYT thanh toán DVKT khi giá dịch vụ được cấp có thẩm quyền phê duyệt. Đối chiếu mã tương đương của dịch vụ với bảng giá BHYT (Nghị quyết giá của tỉnh) đã nạp vào QARICA: thiếu giá thì kiểm tra lại mã tương đương trên HIS, hoặc bảng giá nạp chưa đủ. TT 39/2024 Điều 4đ khoản 1 vẫn cho thanh toán một số dịch vụ chưa có mức giá theo nghị định của Chính phủ, nên không tự kết luận xuất toán. Mã có đuôi _GT, _TB, _TT được tra theo phần số phía trước. ${WARN}` },
  DVKT_EQUIV_CODE_NOT_SHARED: { title: PAYMENT_CONDITION_RULE_CODES.DVKT_EQUIV_CODE_NOT_SHARED, todo: `Mã tương đương (dạng XX.YYYY.ZZZZ) quyết định giá BHYT được áp. Mã không có trong danh mục mã dịch vụ kỹ thuật dùng chung đã nạp thường do gõ sai, dùng mã cũ đã bị thay, hoặc danh mục nạp chưa đủ. Đối chiếu mã trên HIS với danh mục dùng chung của Bộ Y tế và bảng giá được duyệt (${TT35} Điều 3 khoản 1 điểm c). Mã có đuôi _GT, _TB, _TT được tra theo phần số phía trước. ${WARN}` },
  DVKT_DM3_NOT_YET_COVERED: { title: PAYMENT_CONDITION_RULE_CODES.DVKT_DM3_NOT_YET_COVERED, todo: `${TT35} Điều 4 khoản 6: quỹ BHYT tạm thời chưa thanh toán các DVKT tại Danh mục 3, gồm: HIV, HBV, HPV, Enterovirus, EV71 genotype giải trình tự gene; Helicobacter pylori, Chlamydia, Neisseria gonorrhoeae kháng thuốc, Vibrio cholerae, vi khuẩn kháng thuốc, Rubella virus, Influenza virus A, B giải trình tự gene; điều trị bằng bùn; điều trị bằng nước khoáng; luyện tập dưỡng sinh; ANA 17 profile test. QARICA nhận theo tên dịch vụ. Đối chiếu tên trên HIS có đúng kỹ thuật thuộc Danh mục 3 không (vd HPV genotype bằng Real-time PCR không phải giải trình tự gene); đúng thì không đề nghị quỹ thanh toán. ${WARN}` },
  DVKT_ROBOT_PAY_RATIO_OVER: { title: PAYMENT_CONDITION_RULE_CODES.DVKT_ROBOT_PAY_RATIO_OVER, todo: `${TT35} Danh mục 1 mục 15 (Phẫu thuật nội soi có Robot), cột 4: người bệnh thuộc nhóm đối tượng ưu tiên (người có công, quân nhân, trẻ em dưới 6 tuổi, hộ nghèo...) thì quỹ BHYT thanh toán 40% giá DVKT; đối tượng khác 30%. Cột 3: chỉ áp cho các bệnh lý được liệt kê (u nang ống mật chủ, cắt thùy phổi, phình đại tràng bẩm sinh, thận ứ nước do hẹp khúc nối, dị tật hậu môn trực tràng, trào ngược dạ dày thực quản) và phải có cam kết tự lựa chọn trên hồ sơ bệnh án. Tỷ lệ thanh toán (TYLE_TT_DV) trên 40% là vượt với mọi đối tượng; từ trên 30% đến 40% thì đối chiếu đối tượng của người bệnh. ${WARN}` },
};

/** Dữ liệu tham chiếu do máy chủ nạp (chữ thường). Không có tập nào = chưa nạp danh mục đó. */
export type PaymentConditionContext = {
  /** Mã có trong bảng giá BHYT đã nạp (NQ_PRICE), gồm mã trong file, phần số trước đuôi và mã tương đương qua ánh xạ HIS. */
  pricedCodes?: Set<string>;
  priceCatalogLoaded?: boolean;
  /** Mã có trong danh mục mã dịch vụ kỹ thuật dùng chung (cột mã dịch vụ hoặc mã tương đương). */
  sharedCodes?: Set<string>;
  sharedCatalogLoaded?: boolean;
  /** Mã nội bộ HIS (chữ thường) → mã tương đương. */
  refOf?: Map<string, string>;
};

const EQUIV = /^\d{2}\.\d{4}\.\d{4}$/;
/** Bỏ đuôi _GT/_TB/_TT: mã gây tê hay mã đặc biệt chỉ lấy phần số phía trước là số của mã tương đương. */
export const baseEquivCode = (code: string) => code.trim().toLowerCase().replace(/_(gt|tb|tt)$/i, "");
/** Các khóa tra cứu của một dòng: mã trong file, phần số trước đuôi, mã tương đương qua ánh xạ HIS (cũng bỏ đuôi). */
export function lookupKeys(code: string, refOf?: Map<string, string>): string[] {
  const own = code.trim().toLowerCase();
  const ref = refOf?.get(own)?.trim().toLowerCase();
  return [...new Set([own, baseEquivCode(own), ...(ref ? [ref, baseEquivCode(ref)] : [])].filter(Boolean))];
}

/** Danh mục 3 TT 35/2016 (16 dịch vụ). Tên chuẩn hóa không dấu, chữ thường. */
const GENE_SEQ = /giai trinh tu (gen|gene)\b/;
const DM3_GENE_TARGETS = /\b(hiv|hbv|hpv|helicobacter|h\.? ?pylori|chlamydia|neisseria|gonorrhoeae|vibrio|cholerae|vi khuan khang thuoc|rubella|influenza|cum a|enterovirus|ev ?71)\b/;
export function dm3Match(name: string | null | undefined): string | null {
  const k = normHeader(name ?? "");
  if (!k) return null;
  if (GENE_SEQ.test(k) && DM3_GENE_TARGETS.test(k)) return "xét nghiệm giải trình tự gene";
  if (/\bdieu tri bang bun\b/.test(k)) return "điều trị bằng bùn";
  if (/\bdieu tri bang nuoc khoang\b/.test(k)) return "điều trị bằng nước khoáng";
  if (/\bluyen tap duong sinh\b/.test(k)) return "luyện tập dưỡng sinh";
  if (/\bana 17\b/.test(k)) return "ANA 17 profile test";
  return null;
}
export const isRobotSurgery = (name: string | null | undefined) => { const k = normHeader(name ?? ""); return /\brobot\b/.test(k) && /(phau thuat|noi soi)/.test(k); };

const mk = (l: ReviewLine, rule_code: string, risk_level: FindingDraft["risk_level"], issue_type: FindingDraft["issue_type"], description: string): FindingDraft => ({
  line_id: l.line_id ?? null, case_ref: l.case_ref, patient_code: l.patient_code ?? null, department: l.department, rule_code, issue_type, risk_level, item_code: l.item_code, item_name: l.item_name,
  order_date: l.order_date, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff, amount_at_risk: null, description,
});

export function runPaymentConditionChecks(lines: ReviewLine[], ctx: PaymentConditionContext, rec?: EvidenceRecorder): FindingDraft[] {
  const R = rec ?? new EvidenceRecorder();
  R.ran(...Object.keys(PAYMENT_CONDITION_RULE_CODES));
  const out: FindingDraft[] = [];
  const priceLoaded = ctx.priceCatalogLoaded ?? (ctx.pricedCodes?.size ?? 0) > 0;
  const sharedLoaded = ctx.sharedCatalogLoaded ?? (ctx.sharedCodes?.size ?? 0) > 0;
  for (const l of lines) {
    const code = (l.item_code ?? "").trim();
    if (!code) continue;
    // Danh mục 3 và Robot nhận theo tên, không phụ thuộc nhóm chi phí (file dựng tay có thể thiếu MA_NHOM).
    const dm3 = dm3Match(l.item_name);
    if (dm3) {
      R.ok("DVKT_DM3_NOT_YET_COVERED");
      out.push(mk(l, "DVKT_DM3_NOT_YET_COVERED", "MEDIUM", "KY_THUAT_NGOAI_DANH_MUC", `"${l.item_name}" là ${dm3} thuộc Danh mục 3 TT 35/2016: quỹ BHYT tạm thời chưa thanh toán (Điều 4 khoản 6). Đối chiếu đúng kỹ thuật trên HIS; đúng thì không đề nghị quỹ thanh toán. Chưa tính tiền.`));
    }
    if (isRobotSurgery(l.item_name)) {
      const r = l.pay_ratio;
      if (r === null || r === undefined || !Number.isFinite(r)) R.noData("DVKT_ROBOT_PAY_RATIO_OVER", "Dòng phẫu thuật Robot thiếu tỷ lệ thanh toán (TYLE_TT_DV)");
      else {
        R.ok("DVKT_ROBOT_PAY_RATIO_OVER");
        if (r > 40) out.push(mk(l, "DVKT_ROBOT_PAY_RATIO_OVER", "MEDIUM", "SAI_MA_DICH_VU", `Phẫu thuật nội soi có Robot thanh toán ${r}%, vượt mức cao nhất 40% giá DVKT của Danh mục 1 mục 15 (người bệnh tự trả phần còn lại). Chưa tính tiền.`));
        else if (r > 30) out.push(mk(l, "DVKT_ROBOT_PAY_RATIO_OVER", "LOW", "SAI_MA_DICH_VU", `Phẫu thuật nội soi có Robot thanh toán ${r}%: 40% chỉ dành cho nhóm đối tượng ưu tiên của Danh mục 1 mục 15, đối tượng khác 30%. Đối chiếu đối tượng của người bệnh. Chưa tính tiền.`));
      }
    }
    // Mã và giá: chỉ xét nhóm DVKT (MA_NHOM 1, 2, 3, 8, 9, 18) như quy tắc duyệt kỹ thuật; bỏ mã chuyển gửi/nhận chuyển giao và mã đuôi 0000 (có quy tắc riêng).
    const g = normGroup(l.group_code);
    if (!g || !TECH_DEPT_GROUPS.has(g) || isTransferCode(code) || /0000$/.test(code)) continue;
    const keys = lookupKeys(code, ctx.refOf);
    const equivKeys = keys.filter((k) => EQUIV.test(k));
    if (!priceLoaded) R.noRef("DVKT_NO_APPROVED_PRICE", "Chưa nạp bảng giá BHYT theo Nghị quyết");
    else if (!equivKeys.length) R.noRef("DVKT_NO_APPROVED_PRICE", "Mã nội bộ chưa ánh xạ được mã tương đương (dạng XX.YYYY.ZZZZ)");
    else {
      R.ok("DVKT_NO_APPROVED_PRICE");
      if (!keys.some((k) => ctx.pricedCodes?.has(k))) out.push(mk(l, "DVKT_NO_APPROVED_PRICE", "LOW", "SAI_MA_DICH_VU", `Mã tương đương ${equivKeys[equivKeys.length - 1].toUpperCase()} chưa có giá BHYT trong bảng giá đã nạp. TT 35/2016 Điều 3 khoản 1 điểm c: quỹ thanh toán khi giá được cấp có thẩm quyền phê duyệt. Kiểm tra mã tương đương trên HIS hoặc bảng giá nạp chưa đủ; TT 39/2024 Điều 4đ khoản 1 vẫn có trường hợp thanh toán khi chưa có giá. Chưa tính tiền.`));
    }
    if (!sharedLoaded) R.noRef("DVKT_EQUIV_CODE_NOT_SHARED", "Chưa nạp danh mục mã dịch vụ kỹ thuật dùng chung");
    else if (!equivKeys.length) R.noRef("DVKT_EQUIV_CODE_NOT_SHARED", "Mã nội bộ chưa ánh xạ được mã tương đương (dạng XX.YYYY.ZZZZ)");
    else {
      R.ok("DVKT_EQUIV_CODE_NOT_SHARED");
      if (!equivKeys.some((k) => ctx.sharedCodes?.has(k))) out.push(mk(l, "DVKT_EQUIV_CODE_NOT_SHARED", "LOW", "SAI_MA_DICH_VU", `Mã tương đương ${equivKeys[equivKeys.length - 1].toUpperCase()} không có trong danh mục mã dịch vụ kỹ thuật dùng chung đã nạp. Đối chiếu mã trên HIS (gõ sai, mã cũ đã bị thay, hoặc danh mục nạp chưa đủ). Chưa tính tiền.`));
    }
  }
  return out;
}
