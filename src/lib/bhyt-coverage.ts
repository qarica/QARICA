// Sáu trạng thái kết quả của một (dòng, quy tắc). Hệ thống KHÔNG lưu bản ghi cho mọi cặp: chỉ FAIL / REVIEW_REQUIRED thành bản ghi phát hiện;
// PASS và NOT_APPLICABLE được tổng hợp; INSUFFICIENT_DATA và REFERENCE_MISSING được tổng hợp thành "độ phủ" (coverage) kèm nguyên nhân để không ai hiểu nhầm
// "không có phát hiện" là "đã kiểm tra đạt".
export const RESULT_STATUSES = ["PASS", "FAIL", "REVIEW_REQUIRED", "INSUFFICIENT_DATA", "REFERENCE_MISSING", "NOT_APPLICABLE"] as const;
export type ResultStatus = (typeof RESULT_STATUSES)[number];
export const RESULT_STATUS_LABEL: Record<ResultStatus, string> = {
  PASS: "Đạt", FAIL: "Sai phạm đủ căn cứ", REVIEW_REQUIRED: "Cần đối chiếu hồ sơ", INSUFFICIENT_DATA: "Không đủ dữ liệu để đánh giá", REFERENCE_MISSING: "Thiếu danh mục tham chiếu", NOT_APPLICABLE: "Không áp dụng",
};
export type CoverageInput = {
  rulesTotal: number;
  referenceGaps?: { rule_codes: string[]; reason: string }[];
  staffScope?: { lines: number; assessed: number; notAssessed: number; byReason: Record<string, number>; referenceMissing: string[] } | null;
  bed?: { considered: number; missingPatient: number; missingTime: number; badQuantity: number; assessed: number } | null;
  unassessable?: Partial<Record<"age" | "death" | "drug_route_unknown" | "interval" | "staff_same_time" | "staff_reg_no_data" | "staff_reg_date_missing" | "staff_reg_dept_unresolved" | "staff_reg_time_unknown" | "staff_reg_list_incomplete" | "staff_reg_exec_missing" | "cross_family_skipped", number>>;
  unknownDepartmentLines?: number;
  referenceExtra?: { rule_codes: string[]; reason: string }[];
  /** Số phần (chunk) file được chia khi gửi lên; >1 thì các quy tắc liên người bệnh/toàn viện chỉ đánh giá trong từng phần. */
  chunkTotal?: number;
};
/** Quy tắc cần so sánh GIỮA các người bệnh (giường ghép, lượt giường, nhân sự trùng giờ, công suất khám, hạn mức toàn viện): chỉ đánh giá trọn vẹn khi cả file nằm trong một phần. */
export const CROSS_PATIENT_RULES = ["BED_SHARED_UNDERPAID_RATIO", "BED_DAILY_TURNOVER_OVER_6", "BED_OVER_CAPACITY", "ADMIN_STAFF_SAME_TIME_MULTI_PATIENT", "EXAM_OVER_CAPACITY", "ADMIN_EXAM_OVER_65_PER_DESK", "LIMIT_EXCEEDED"] as const;
/**
 * Họ quy tắc liên người bệnh và cách chia nhóm độc lập (kết quả không phụ thuộc cách chia lô):
 *  - staff: ADMIN_STAFF_SAME_TIME_MULTI_PATIENT — khóa = người thực hiện (mỗi người độc lập) → chia được theo người.
 *  - bedshared/capacity/exam: phân vùng theo khóa do MÁY CHỦ tính (giường vật lý / khoa / bàn khám), xem bhyt-cross-partition.ts.
 *  - limit: giới hạn ca/ngày TOÀN VIỆN (chỉ nhánh FACILITY_DAY); giới hạn theo ca/ngày-ca nằm trong từng lô local.
 */
export const CROSS_FAMILIES = {
  staff: ["ADMIN_STAFF_SAME_TIME_MULTI_PATIENT"],
  bedshared: ["BED_SHARED_UNDERPAID_RATIO", "BED_DAILY_TURNOVER_OVER_6"],
  capacity: ["BED_OVER_CAPACITY"],
  exam: ["EXAM_OVER_CAPACITY", "ADMIN_EXAM_OVER_65_PER_DESK"],
  limit: ["LIMIT_EXCEEDED"],
  interaction: ["DRUG_SAFETY_PAIR"],
  /** Quy tắc khoảng cách giữa các đợt (INTERVAL_*, mã động theo chuyên đề): khóa = mã người bệnh; lọc theo tiền tố mã, không theo danh sách tĩnh. */
  interval: [],
} as const satisfies Record<string, readonly string[]>;
export type CrossFamily = keyof typeof CROSS_FAMILIES;
/** Phát hiện cần thấy toàn file: quy tắc liên người bệnh, riêng LIMIT_EXCEEDED chỉ khi là giới hạn toàn viện (cross=true). */
export const isCrossDraft = (d: { rule_code: string; cross?: boolean }): boolean => d.rule_code === "LAB_PROCALCITONIN_OVER_ONCE_PER_DAY" || d.rule_code === "DVKT_JOINT_INJECTION_OVER_CASE_CAP" || d.rule_code.startsWith("INTERVAL_") || d.rule_code.startsWith("LAB_INTERVAL_") || d.rule_code.startsWith("CDHA_INTERVAL_") ? true : d.rule_code === "DRUG_SAFETY_PAIR" ? d.cross === true : (CROSS_PATIENT_RULES as readonly string[]).includes(d.rule_code) && (d.rule_code !== "LIMIT_EXCEEDED" || d.cross === true);
export type Coverage = {
  statuses: readonly ResultStatus[];
  rules_total: number;
  /** Quy tắc hoàn toàn không đánh giá được vì thiếu danh mục tham chiếu (REFERENCE_MISSING). */
  reference_missing: { rule_codes: string[]; reason: string }[];
  rules_reference_missing: number;
  /** Nhóm dòng/hồ sơ không đủ dữ liệu (INSUFFICIENT_DATA), kèm số lượng và nguyên nhân. */
  insufficient_data: { key: string; count: number; reason: string }[];
  /** Lý do chi tiết phần kiểm tra phạm vi hành nghề và giường. */
  staff_scope: CoverageInput["staffScope"];
  bed: CoverageInput["bed"];
};
const REASON: Record<string, string> = {
  age: "Thiếu ngày sinh/tuổi nên không đánh giá được các quy tắc theo tuổi.",
  drug_route_unknown: "Dòng thuốc có quy tắc theo đường dùng (vd Galantamin tiêm/uống) nhưng tên thuốc không cho biết đường dùng (hoặc vừa có dấu hiệu tiêm vừa có dấu hiệu uống): không đánh giá được, không mặc định đường dùng.",
  death: "Hồ sơ tử vong thiếu mã người bệnh hoặc ngày ra viện nên không đánh giá được.",
  interval: "Thiếu mã người bệnh (MA_BN) hoặc ngày y lệnh nên không đánh giá được quy tắc khoảng cách liên hồ sơ.",
  staff_same_time: "Thiếu mã người bệnh nên không đánh giá được nhân sự thực hiện trùng giờ nhiều người.",
  cross_family_skipped: "Có nhóm quy tắc liên người bệnh KHÔNG thể gửi đủ toàn file trong một lượt (quá lớn): các quy tắc đó chưa được đánh giá toàn file (INSUFFICIENT_DATA), không phải đạt.",
  staff_reg_no_data: "Danh sách nhân sự đăng ký KCB BHYT CHƯA nạp (REFERENCE_MISSING): không đánh giá được người thực hiện có đăng ký hay không.",
  staff_reg_date_missing: "Dòng có người thực hiện nhưng thiếu ngày thực hiện: không xét được hiệu lực đăng ký KCB BHYT.",
  staff_reg_dept_unresolved: "Mã khoa của dòng trống hoặc ghi nhiều khoa: không so được với khoa đăng ký KCB BHYT.",
  staff_reg_time_unknown: "Đăng ký có khung giờ/thứ nhưng dòng thiếu giờ thực hiện hoặc đăng ký thiếu thứ: không kết luận ngoài khung giờ.",
  staff_reg_list_incomplete: "Danh sách nhân sự đăng ký KCB BHYT chưa được xác nhận là ĐẦY ĐỦ: thiếu tên trong danh sách ≠ chưa đăng ký, nên không kết luận chưa đăng ký/sai khoa/ngoài giờ (INSUFFICIENT_DATA).",
  staff_reg_exec_missing: "Dòng thiếu ngày thực hiện dịch vụ (NGAY_TH_YL) nên không xét được hiệu lực đăng ký tại thời điểm thực hiện; không dùng ngày chỉ định thay thế.",
  tech_catalog_empty: "Danh mục kỹ thuật được phê duyệt theo khoa CHƯA nạp (REFERENCE_MISSING): không đánh giá được kỹ thuật chưa duyệt. Danh sách rỗng KHÔNG có nghĩa là chưa được duyệt.",
  tech_not_in_catalog: "Mã dịch vụ không tìm thấy/không ánh xạ được vào danh mục kỹ thuật (mã HIS chưa ánh xạ, mã tương đương thiếu hoặc mâu thuẫn) nên chưa kết luận kỹ thuật có được duyệt hay không. Không đồng nghĩa với 'chưa được phê duyệt'.",
  tech_dept_missing: "Dòng thiếu khoa hoặc khoa chưa ánh xạ được vào danh mục khoa nên không đối chiếu được phê duyệt theo khoa.",
  tech_service_date_missing: "Dòng thiếu ngày thực hiện/y lệnh nên không xét được hiệu lực phê duyệt tại thời điểm thực hiện.",
  tech_approval_date_missing: "Bản ghi phê duyệt khoa thiếu ngày hiệu lực nên không xét được 'đã duyệt nhưng chưa có hiệu lực'; hệ thống không tự giả định ngày.",
  price_catalog_empty: "Danh mục giá BHYT (NQ) chưa nạp nên không đối chiếu được đơn giá.",
  price_conflict_or_undated: "Có nhiều mức giá mâu thuẫn/chồng lấn hoặc thiếu kỳ hiệu lực cho mã này tại ngày thực hiện nên không tự chọn giá; cần làm rõ danh mục giá.",
};
const STAFF_REASON: Record<string, string> = {
  MISSING_PERFORMER: "Thiếu mã người thực hiện", PRACTITIONER_UNMAPPED: "Không ánh xạ được nhân sự", PRACTITIONER_AMBIGUOUS: "Mã nhân sự trùng nhiều người",
  TECHNIQUE_UNMAPPED: "Không ánh xạ được kỹ thuật", SCOPE_CATALOG_MISSING: "Thiếu danh mục phạm vi hành nghề", SCOPE_NOT_CONFIGURED: "Phạm vi hành nghề chưa cấu hình",
  LICENSE_EXPIRED_AT_SERVICE: "GPHN không còn hiệu lực tại ngày thực hiện (cần đối chiếu)", LICENSE_DATE_UNKNOWN: "Không xác định được hiệu lực GPHN do thiếu ngày", UNRECOGNIZED_STATUS: "Kết quả tra phạm vi không nhận diện được", AUTHORIZATION_DATE_UNKNOWN: "Có phân quyền kỹ thuật nhưng dòng thiếu ngày thực hiện nên không xét được hiệu lực tại thời điểm thực hiện",
};
export function buildCoverage(i: CoverageInput): Coverage {
  const reference_missing = [...(i.referenceGaps ?? []), ...(i.referenceExtra ?? [])];
  const missingCodes = new Set(reference_missing.flatMap((g) => g.rule_codes));
  const insufficient_data: Coverage["insufficient_data"] = [];
  for (const [k, n] of Object.entries(i.unassessable ?? {})) if (n && n > 0) insufficient_data.push({ key: k, count: n, reason: REASON[k] ?? "Thiếu dữ liệu bắt buộc." });
  if ((i.chunkTotal ?? 1) > 1) insufficient_data.push({ key: "cross_chunk", count: i.chunkTotal!, reason: `File được chia ${i.chunkTotal} phần: các quy tắc so sánh giữa nhiều người bệnh/toàn viện (${CROSS_PATIENT_RULES.join(", ")}) chỉ được đánh giá trong từng phần, chưa phải toàn file; một phát hiện liên người bệnh nằm khác phần có thể bị bỏ sót.` });
  if (i.unknownDepartmentLines) insufficient_data.push({ key: "department", count: i.unknownDepartmentLines, reason: "Khoa không nhận dạng được (chưa cấu hình mã khoa) nên bỏ qua kiểm tra theo khoa." });
  if (i.staffScope) for (const [r, n] of Object.entries(i.staffScope.byReason)) if (n && STAFF_REASON[r]) insufficient_data.push({ key: `staff_scope:${r}`, count: n, reason: STAFF_REASON[r] });
  for (const m of i.staffScope?.referenceMissing ?? []) reference_missing.push({ rule_codes: ["REF_STAFF_OUT_OF_SCOPE"], reason: m }), missingCodes.add("REF_STAFF_OUT_OF_SCOPE");
  if (i.bed) {
    if (i.bed.missingPatient) insufficient_data.push({ key: "bed:missing_patient", count: i.bed.missingPatient, reason: "Dòng giường thiếu mã người bệnh nên không kết luận giường ghép/lượt giường." });
    if (i.bed.missingTime) insufficient_data.push({ key: "bed:missing_time", count: i.bed.missingTime, reason: "Dòng giường thiếu giờ bắt đầu/kết thúc hợp lệ." });
    if (i.bed.badQuantity) insufficient_data.push({ key: "bed:bad_quantity", count: i.bed.badQuantity, reason: "Dòng giường có số lượng ≤ 0 hoặc thiếu." });
  }
  return { statuses: RESULT_STATUSES, rules_total: i.rulesTotal, reference_missing, rules_reference_missing: missingCodes.size, insufficient_data, staff_scope: i.staffScope ?? null, bed: i.bed ?? null };
}

/** Cộng dồn độ phủ của nhiều phần (chunk) của cùng một file: lý do thiếu tham chiếu gộp theo nội dung; số lượng thiếu dữ liệu cộng theo khóa. */
export type CoverageAgg = { reference_missing: { rule_codes: string[]; reason: string }[]; insufficient_data: { key: string; count: number; reason: string }[] };
export const newCoverageAgg = (): CoverageAgg => ({ reference_missing: [], insufficient_data: [] });
export function mergeCoverage(agg: CoverageAgg, c: Pick<Coverage, "reference_missing" | "insufficient_data"> | null | undefined) {
  if (!c) return agg;
  for (const g of c.reference_missing ?? []) if (!agg.reference_missing.some((x) => x.reason === g.reason)) agg.reference_missing.push(g);
  for (const d of c.insufficient_data ?? []) {
    const cur = agg.insufficient_data.find((x) => x.key === d.key);
    if (cur) { if (d.key !== "cross_chunk") cur.count += d.count; } else agg.insufficient_data.push({ ...d });
  }
  return agg;
}
export type RiskAgg = { sum_all: number; lower_bound: number; undetermined: number; overlap_lines: number; independent_amount: number; overlap_amount_max: number; overlap_amount_sum: number };
export const newRiskAgg = (): RiskAgg => ({ sum_all: 0, lower_bound: 0, undetermined: 0, overlap_lines: 0, independent_amount: 0, overlap_amount_max: 0, overlap_amount_sum: 0 });
export function mergeRisk(agg: RiskAgg, r: Partial<RiskAgg> | null | undefined) {
  if (!r) return agg;
  agg.sum_all += r.sum_all ?? 0; agg.lower_bound += r.lower_bound ?? 0; agg.undetermined += r.undetermined ?? 0; agg.overlap_lines += r.overlap_lines ?? 0;
  agg.independent_amount += r.independent_amount ?? 0; agg.overlap_amount_max += r.overlap_amount_max ?? 0; agg.overlap_amount_sum += r.overlap_amount_sum ?? 0;
  return agg;
}
