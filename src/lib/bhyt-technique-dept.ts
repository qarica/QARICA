// Quy tắc "Kỹ thuật chưa được duyệt cho khoa" (TECHNIQUE_NOT_APPROVED_FOR_DEPT) và cảnh báo ánh xạ khoa XML (XML_DEPT_MAPPING_WARNING),
// theo đặc tả người dùng gửi ngày 18/12/2026:
//   0. Chỉ xét MA_NHOM 1, 2, 3 (XN, CĐHA, TDCN), 8, 9, 18 (PTTT, DVKT khác); bỏ qua mã chuyển gửi CLS (.K.) / nhận chuyển giao (.C.).
//   1. Khoa thực hiện = MA_KHOA của XML3; TUYỆT ĐỐI không lấy MA_KHOA_XML1/TEN_KHOA_XML1. Ô trống → cảnh báo THẤP "Lỗi dữ liệu XML3", 0 đ.
//   2. Tầng 1: mã chưa có trong danh mục kỹ thuật được phê duyệt cho cơ sở (Mẫu 05/DM) → CAO, tiền = THANH_TIEN_BH × MUC_HUONG/100.
//   3. Tầng 2: đã duyệt cho cơ sở và có trong danh mục của khoa thực hiện → hợp lệ.
//   4. XML3 ghi Khoa Khám bệnh: CLS → suy khoa thực hiện từ mã máy (Mẫu 06/DM) hoặc người thực hiện (Mẫu 02/DM) → XML_DEPT_MAPPING_WARNING THẤP, 0 đ;
//      PTTT → suy từ người thực hiện; khoa đó được duyệt → XML_DEPT_MAPPING_WARNING THẤP, 0 đ.
//   5. Còn lại (đã duyệt cho cơ sở nhưng chưa gán cho khoa) → TRUNG BÌNH, 0 đ (chỉ cảnh báo rà soát, không tự gắn tiền xuất toán).
import type { EvidenceRecorder } from "./bhyt-rule-evidence";
import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";

export const TECH_RULE = "TECHNIQUE_NOT_APPROVED_FOR_DEPT";
export const DEPT_MAP_RULE = "XML_DEPT_MAPPING_WARNING";

/** Nhóm chi phí MA_NHOM thuộc phạm vi kiểm tra duyệt kỹ thuật theo khoa (đặc tả bước 1). */
export const TECH_DEPT_GROUPS = new Set(["1", "2", "3", "8", "9", "18"]);
const CLS_GROUPS = new Set(["1", "2", "3"]);
const PROC_GROUPS = new Set(["8", "9", "18"]);

/** Chuẩn hóa MA_NHOM: "08" → "8"; không phải số → null. */
export function normGroup(v: string | null | undefined): string | null {
  const t = String(v ?? "").trim();
  return /^\d{1,3}$/.test(t) ? String(Number(t)) : null;
}

/** Mã chuyển gửi mẫu/người bệnh CLS (.K.WWWWW) hoặc nhận chuyển giao kỹ thuật (.C.WWWWW): có quy tắc riêng, không xét ở đây. */
export const isTransferCode = (code: string) => /\.[KC]\./i.test(code);

/** Mã PL1 (chương.số) từ mã tương đương — đuôi _GT/_TB/_TT không ảnh hưởng vì chỉ đọc phần đầu mã. */
export function pl1Of(code: string): string | null {
  const m = /^(\d{1,2})\.(\d{1,4})(?:\.|_|$)/.exec(code.trim());
  return m ? `${Number(m[1])}.${Number(m[2])}` : null;
}

export type TechDeptContext = {
  /** Mã mục (chữ thường) → khoa (tên chữ thường) được duyệt. Có khóa = kỹ thuật thuộc danh mục được duyệt cho cơ sở (Mẫu 05/DM). */
  approvedDepartments: Map<string, Set<string>>;
  /** Mã mục → khoa → ngày hiệu lực của quyết định duyệt. */
  approvalEffective?: Map<string, Map<string, string | null>>;
  /** Đã nạp danh mục kỹ thuật được duyệt của cơ sở (không đặt = suy từ approvedDepartments có dữ liệu). */
  techniqueCatalogLoaded?: boolean;
  /** Mã mục (chữ thường) → mã PL1 đã tra được (kể cả qua ánh xạ mã HIS). Không có thì tự đọc từ mã. */
  techniqueCodeOf?: Map<string, string>;
  /** Tên khoa (chữ thường) là Khoa Khám bệnh. */
  examDepartments?: Set<string>;
  /** Mẫu 02/DM: mã người thực hiện / số GPHN (chữ thường) → các khoa đăng ký (tên chữ thường; nhân sự có thể làm nhiều khoa, cách nhau ';'). */
  staffDepartments?: Map<string, Set<string>>;
  /** Mẫu 06/DM: mã máy (chữ thường) → khoa quản lý (tên chữ thường). */
  deviceDepartments?: Map<string, Set<string>>;
  /** Đếm lý do không kết luận theo khóa (tech_*) cho báo cáo lần chạy. */
  diag?: Record<string, number>;
};

const lc = (s: string | null | undefined) => (s ? s.trim().toLowerCase() : "");
const splitCodes = (s: string | null | undefined) => String(s ?? "").split(";").map((x) => x.trim().toLowerCase()).filter(Boolean);

/** Mã người thực hiện để tra Mẫu 02/DM (đặc tả parse_practitioner_ids), tách theo ';':
 *  - có ".HD." (điều động) hoặc ".CG." (chuyển giao) → đoạn đầu trước dấu chấm (GPHN gốc);
 *  - "<GPHN>.<CCCD 12 số>" (người đang thực hành) → đoạn đầu (GPHN của người hướng dẫn);
 *  - còn lại giữ nguyên. */
export function parsePractitionerIds(v: string | null | undefined): string[] {
  return practitionerIdsRaw(v).map((x) => x.toLowerCase());
}

/** Như parsePractitionerIds nhưng giữ nguyên chữ hoa/thường (để tra hồ sơ người hành nghề). */
export function practitionerIdsRaw(v: string | null | undefined): string[] {
  const out: string[] = [];
  for (const raw of String(v ?? "").split(";").map((x) => x.trim()).filter(Boolean)) {
    const segs = raw.split(".");
    const last = segs[segs.length - 1];
    const take = /\.(HD|CG)\./.test(raw) || (segs.length > 1 && /^\d{12}$/.test(last));
    out.push(take ? segs[0] : raw);
  }
  return out;
}

/** Các khoa suy ra từ một danh sách mã (mã máy hoặc người thực hiện). */
function deptsFrom(codes: string[], map: Map<string, Set<string>> | undefined): string[] {
  if (!map) return [];
  const out: string[] = [];
  for (const c of codes) for (const d of map.get(c) ?? []) if (!out.includes(d)) out.push(d);
  return out;
}

/** Khoa thực hiện của dòng (XML3): `exec_department` do máy chủ tính từ cột MA_KHOA của XML3, không dùng cột XML1.
 *  Dòng không mang thông tin này (dữ liệu dựng tay, không qua bộ đọc file) thì dùng `department`. */
export function execDeptOf(l: ReviewLine): { dept: string | null; raw: string | null } {
  if (l.exec_department_raw !== undefined) return { dept: l.exec_department ? lc(l.exec_department) : null, raw: l.exec_department_raw };
  return { dept: l.department ? lc(l.department) : null, raw: l.department };
}

/** Tiền nguy cơ tầng 1: THANH_TIEN_BH × MUC_HUONG/100. Chỉ tính khi file có đúng cột tiền BHYT và mức hưởng hợp lệ (không tạm tính 100%). */
export function tier1Amount(l: ReviewLine): number | null {
  if (l.amount_basis !== "BH" || typeof l.amount !== "number" || !Number.isFinite(l.amount)) return null;
  const r = l.benefit_rate;
  if (typeof r !== "number" || !Number.isFinite(r) || r < 0 || r > 100) return null;
  return Math.round(l.amount * (r / 100));
}

export function checkTechniqueDept(l: ReviewLine, ctx: TechDeptContext, R: EvidenceRecorder): FindingDraft | null {
  const bump = (k: string) => { if (ctx.diag) ctx.diag[k] = (ctx.diag[k] ?? 0) + 1; };
  const group = normGroup(l.group_code);
  if (!group) { R.noData(TECH_RULE, "Dòng thiếu MA_NHOM nên không xác định được phạm vi kiểm tra"); return null; }
  if (!TECH_DEPT_GROUPS.has(group)) return null;
  if (isTransferCode(l.item_code)) return null;
  const code = l.item_code.toLowerCase();
  const base = { line_id: l.line_id ?? null, case_ref: l.case_ref, department: l.department, item_code: l.item_code, item_name: l.item_name, order_date: l.order_date, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff };
  const { dept: khoa, raw } = execDeptOf(l);

  // Bước 2: thiếu mã khoa thực hiện trên XML3 → lỗi dữ liệu, không quy là chưa duyệt.
  if (!lc(raw)) {
    R.ok(TECH_RULE);
    return { ...base, rule_code: TECH_RULE, issue_type: "SAI_MA_DICH_VU", risk_level: "LOW", amount_at_risk: 0, description: "Lỗi dữ liệu XML3: thiếu mã khoa thực hiện (MA_KHOA). Không lấy khoa của XML1 thay thế; bổ sung MA_KHOA trên XML3." };
  }

  // Bước 3 – tầng 1: kỹ thuật có thuộc danh mục được duyệt cho cơ sở (Mẫu 05/DM) không.
  const catalogLoaded = ctx.techniqueCatalogLoaded ?? ctx.approvedDepartments.size > 0;
  const approved = ctx.approvedDepartments.get(code);
  if (!approved) {
    if (!catalogLoaded) { bump("tech_catalog_empty"); R.noRef(TECH_RULE, "Chưa nạp danh mục kỹ thuật được duyệt (Mẫu 05/DM)"); return null; }
    const pl1 = ctx.techniqueCodeOf?.get(code) ?? pl1Of(l.item_code);
    if (!pl1) { bump("tech_not_in_catalog"); R.noRef(TECH_RULE, "Mã dịch vụ không đọc được mã kỹ thuật (chương.số) để tra Mẫu 05/DM"); return null; }
    R.ok(TECH_RULE);
    const amt = tier1Amount(l);
    return { ...base, rule_code: TECH_RULE, issue_type: "KY_THUAT_NGOAI_DANH_MUC", risk_level: "HIGH", amount_at_risk: amt,
      description: `Kỹ thuật ${pl1} chưa có trong danh mục kỹ thuật được phê duyệt cho cơ sở (Mẫu 05/DM).${amt === null ? " File thiếu THANH_TIEN_BH hoặc MUC_HUONG nên chưa tính tiền nguy cơ." : " Tiền nguy cơ = THANH_TIEN_BH × MUC_HUONG."}` };
  }

  // Khoa thực hiện chưa nhận dạng được (mã khoa chưa cấu hình) → không so được với danh mục theo khoa.
  if (!khoa) { bump("tech_dept_missing"); R.noData(TECH_RULE, "Mã khoa thực hiện trên XML3 chưa có trong cấu hình mã khoa"); return null; }

  // Bước 4 – tầng 2: đã duyệt cho khoa thực hiện.
  if (approved.has(khoa)) {
    const eff = ctx.approvalEffective?.get(code)?.get(khoa);
    if (ctx.approvalEffective?.get(code)?.has(khoa)) {
      if (eff == null) bump("tech_approval_date_missing");
      else if (!l.order_date) bump("tech_service_date_missing");
    }
    if (eff && l.order_date && l.order_date < eff) {
      R.ok(TECH_RULE);
      return { ...base, rule_code: TECH_RULE, issue_type: "KY_THUAT_NGOAI_DANH_MUC", risk_level: "MEDIUM", amount_at_risk: 0, description: `Kỹ thuật được duyệt cho khoa ${raw} nhưng quyết định duyệt có hiệu lực từ ${eff}, sau ngày y lệnh ${l.order_date}; cần đối chiếu quyết định duyệt.` };
    }
    R.ok(TECH_RULE);
    return null;
  }

  // Bước 5: XML3 ghi Khoa Khám bệnh (HIS xuất khoa chỉ định thay khoa thực hiện).
  if (ctx.examDepartments?.has(khoa)) {
    if (CLS_GROUPS.has(group)) {
      const byDevice = deptsFrom(splitCodes(l.device_code), ctx.deviceDepartments);
      const candidates = byDevice.length ? byDevice : deptsFrom(parsePractitionerIds(l.performing_staff), ctx.staffDepartments);
      const inferred = candidates.find((d) => approved.has(d)) ?? null;
      R.ok(DEPT_MAP_RULE);
      if (inferred) return { ...base, rule_code: DEPT_MAP_RULE, issue_type: "SAI_MA_DICH_VU", risk_level: "LOW", amount_at_risk: 0, description: `HIS xuất nhầm khoa chỉ định (${raw}); kỹ thuật đã duyệt tại khoa thực hiện (${inferred}).` };
      return { ...base, rule_code: DEPT_MAP_RULE, issue_type: "SAI_MA_DICH_VU", risk_level: "LOW", amount_at_risk: 0, description: `Cận lâm sàng chỉ định từ Khoa Khám bệnh nhưng HIS đang ghi MA_KHOA=${raw}; kiểm tra ánh xạ khoa thực hiện (xét nghiệm/chẩn đoán hình ảnh).` };
    }
    if (PROC_GROUPS.has(group)) {
      const byStaff = deptsFrom(parsePractitionerIds(l.performing_staff), ctx.staffDepartments).find((d) => !ctx.examDepartments!.has(d) && approved.has(d)) ?? null;
      if (byStaff) {
        R.ok(DEPT_MAP_RULE);
        return { ...base, rule_code: DEPT_MAP_RULE, issue_type: "SAI_MA_DICH_VU", risk_level: "LOW", amount_at_risk: 0, description: `HIS xuất nhầm khoa chỉ định (${raw}); người thực hiện thuộc khoa ${byStaff} đã được duyệt kỹ thuật.` };
      }
    }
  }

  // Bước 6: đã duyệt cho cơ sở nhưng chưa gán cho khoa thực hiện (hoặc thủ thuật làm tại Khoa Khám bệnh chưa khai báo).
  R.ok(TECH_RULE);
  return { ...base, rule_code: TECH_RULE, issue_type: "KY_THUAT_NGOAI_DANH_MUC", risk_level: "MEDIUM", amount_at_risk: 0, description: `Kỹ thuật đã duyệt cho cơ sở nhưng chưa gán cho khoa ${raw} (rà lại cấu hình khoa/Mẫu 05/DM). Chỉ cảnh báo rà soát, không tự gắn tiền xuất toán.` };
}
