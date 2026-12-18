// Sổ rà soát rủi ro BHYT: hằng số/nhãn dùng chung giữa API, trang và test. Không chứa dữ liệu theo bệnh viện nào.
export const ISSUE_TYPES = ["CHI_DINH_KHONG_PHU_HOP_CHAN_DOAN", "THUOC_NGOAI_PHAC_DO", "VTTH_KHONG_HOP_LE", "CAN_LAM_SANG_LAP", "KY_THUAT_NGOAI_DANH_MUC", "THIEU_HO_SO", "SAI_MA_DICH_VU", "KHAC"] as const;
export type IssueType = (typeof ISSUE_TYPES)[number];
export const ISSUE_LABEL: Record<IssueType, string> = {
  CHI_DINH_KHONG_PHU_HOP_CHAN_DOAN: "Chỉ định không phù hợp chẩn đoán",
  THUOC_NGOAI_PHAC_DO: "Thuốc ngoài phác đồ",
  VTTH_KHONG_HOP_LE: "VTTH không hợp lệ",
  CAN_LAM_SANG_LAP: "Cận lâm sàng lặp/không cần thiết",
  KY_THUAT_NGOAI_DANH_MUC: "Kỹ thuật ngoài danh mục/phạm vi",
  THIEU_HO_SO: "Thiếu hồ sơ/chứng từ",
  SAI_MA_DICH_VU: "Sai mã/giá dịch vụ",
  KHAC: "Khác",
};
export const RISK_LEVELS = ["LOW", "MEDIUM", "HIGH"] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];
export const RISK_LABEL: Record<RiskLevel, string> = { LOW: "Thấp", MEDIUM: "Trung bình", HIGH: "Cao" };
export const FINDING_STATUSES = ["OPEN", "EXPLAINED", "CORRECTED", "REJECTED", "CLOSED"] as const;
export type FindingStatus = (typeof FINDING_STATUSES)[number];
export const STATUS_LABEL: Record<FindingStatus, string> = { OPEN: "Mới phát hiện", EXPLAINED: "Đã giải trình", CORRECTED: "Đã điều chỉnh", REJECTED: "Bị xuất toán", CLOSED: "Đã đóng" };

export type Finding = {
  updated_at?: string; status_source?: StatusSource; refund_decision?: "AGREE" | "DISAGREE" | null; line_amount?: number | null;
  id: string; review_date: string; department_id: string | null; case_ref: string; patient_code: string | null; issue_type: IssueType; risk_level: RiskLevel;
  amount_at_risk: number | null; description: string; technique_id: string | null; status: FindingStatus; resolution_note: string | null;
  due_date?: string | null; sent_at?: string | null; source_file?: string | null; batch_id?: string | null; source_row_no?: number | null; ordering_staff_code: string | null; performing_staff_code: string | null; ordering_practitioner_id: string | null; performing_practitioner_id: string | null;
};
/** Giá trị lọc "chưa gắn khoa" (department_id=NONE). */
export const NO_DEPARTMENT = "NONE";
export const FINDING_SELECT = "id,review_date,department_id,case_ref,patient_code,issue_type,risk_level,amount_at_risk,description,technique_id,status,resolution_note,updated_at,due_date,sent_at,source_file,batch_id,source_row_no,ordering_staff_code,performing_staff_code,ordering_practitioner_id,performing_practitioner_id";
export const clean = (v: unknown) => (typeof v === "string" ? v.trim() : "");
export const cleanOrNull = (v: unknown) => clean(v) || null;
export const isDate = (v: unknown) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

// Đóng ca hoặc ghi nhận kết quả xử lý (đã điều chỉnh/bị xuất toán/đã đóng) phải có ghi chú xử lý; ca đã đóng không đổi trạng thái khác.
/**
 * Trạng thái được chọn theo nguồn của ca (loại lô). Ca tự kiểm tra và ca BHXH gửi trước chưa phải khoản BHXH nêu chính thức nên không có
 * "Đã giải trình" / "Bị xuất toán". Dùng chung giữa giao diện và API để hai lớp không lệch nhau. Ca không thuộc lô nào coi như chính thức.
 */
export type StatusSource = "self_audit" | "pre_notice" | "official";
export const statusSourceOf = (batchKind: string | null | undefined): StatusSource => (batchKind === "SELF_CHECK" ? "self_audit" : batchKind === "PRE_NOTICE" ? "pre_notice" : "official");
export const ALLOWED_STATUSES: Record<StatusSource, readonly FindingStatus[]> = {
  self_audit: ["OPEN", "CORRECTED", "CLOSED"],
  pre_notice: ["OPEN", "CORRECTED", "CLOSED"],
  official: FINDING_STATUSES,
};
const SOURCE_STATUS_LABEL: Partial<Record<StatusSource, Partial<Record<FindingStatus, string>>>> = {
  self_audit: { OPEN: "Chưa sửa", CORRECTED: "Đã sửa trên HIS (tránh được)", CLOSED: "Bỏ qua (cảnh báo giả)" },
  pre_notice: { OPEN: "Đang rà soát", CORRECTED: "Đã sửa trước khi chốt", CLOSED: "Đã chuyển sang file chính thức / đóng" },
};
export const statusLabelFor = (src: StatusSource, s: FindingStatus): string => SOURCE_STATUS_LABEL[src]?.[s] ?? STATUS_LABEL[s];
export const validateStatusForSource = (src: StatusSource, to: FindingStatus): string | null => (ALLOWED_STATUSES[src].includes(to) ? null : `Trạng thái “${STATUS_LABEL[to]}” không áp dụng cho ca thuộc nguồn này (chưa phải khoản BHXH nêu chính thức).`);

export function validateStatusChange(from: FindingStatus, to: FindingStatus, note: string | null): string | null {
  if (from === "CLOSED" && to !== "CLOSED") return "Ca đã đóng, không đổi trạng thái.";
  if (to !== "OPEN" && to !== "EXPLAINED" && !(note || "").trim()) return "Cần ghi chú xử lý khi điều chỉnh, ghi nhận xuất toán hoặc đóng ca.";
  return null;
}

/** "2026-Q3" → [2026-07-01, 2026-10-01). Không hợp lệ → null (không lọc). */
export function quarterRange(v: string | null | undefined): { from: string; to: string } | null {
  const m = /^(\d{4})-Q([1-4])$/.exec(v ?? "");
  if (!m) return null;
  const y = Number(m[1]), qn = Number(m[2]);
  const from = `${y}-${String((qn - 1) * 3 + 1).padStart(2, "0")}-01`;
  const to = qn === 4 ? `${y + 1}-01-01` : `${y}-${String(qn * 3 + 1).padStart(2, "0")}-01`;
  return { from, to };
}

/** Mẫu ghi chú xử lý dùng chung (chọn một mẫu rồi sửa tiếp); không chứa dữ liệu theo bệnh viện nào. */
export const NOTE_TEMPLATES: { label: string; text: string }[] = [
  { label: "Đã sửa trên HIS", text: "Khoa đã điều chỉnh chỉ định/dữ liệu trên HIS trước khi gửi quyết toán." },
  { label: "Giải trình: đúng chỉ định", text: "Chỉ định phù hợp tình trạng người bệnh theo hồ sơ bệnh án; đính kèm giải trình của bác sĩ điều trị." },
  { label: "Giải trình: ghi sai mã", text: "Sai sót khi nhập mã/khoa trên HIS, thực tế chỉ định đúng quy định; đã chỉnh lại." },
  { label: "Chấp nhận rủi ro", text: "Chấp nhận khả năng bị xuất toán, không điều chỉnh được hồ sơ." },
  { label: "Không đồng ý với kết luận", text: "Bệnh viện không đồng ý với kết luận; đề nghị giám định xem xét lại theo quy định." },
];

/** Bộ lọc dùng chung cho danh sách, tổng theo bộ lọc, thao tác hàng loạt và xuất file (một nguồn sự thật). */
export function applyFindingFilters(qb: any, organizationId: string, sp: URLSearchParams, todayVn: string, scope?: { all: boolean; departmentIds: string[] }) {
  qb = qb.eq("organization_id", organizationId);
  // Người xem theo khoa: chỉ ca đã gửi về khoa mình (chưa gửi là bản nháp của phòng QLCL, khoa không thấy).
  if (scope && !scope.all) qb = scope.departmentIds.length ? qb.in("department_id", scope.departmentIds).not("sent_at", "is", null) : qb.eq("id", "00000000-0000-0000-0000-000000000000");
  const statusFilter = clean(sp.get("status"));
  if (statusFilter === "NOT_CLOSED") qb = qb.neq("status", "CLOSED"); else if (statusFilter) qb = qb.eq("status", statusFilter);
  // Lựa chọn xuất toán của dòng (đặt cho mọi phát hiện của dòng): NONE = chưa chọn.
  const refund = clean(sp.get("refund"));
  if (refund === "NONE") qb = qb.is("refund_decision", null); else if (refund === "AGREE" || refund === "DISAGREE") qb = qb.eq("refund_decision", refund);
  for (const [param, col] of [["issue_type", "issue_type"], ["risk_level", "risk_level"], ["department_id", "department_id"], ["ordering_practitioner_id", "ordering_practitioner_id"]] as const) { const v = clean(sp.get(param)); if (!v) continue; qb = param === "department_id" && v === NO_DEPARTMENT ? qb.is(col, null) : qb.eq(col, v); }
  const range = quarterRange(clean(sp.get("quarter")));
  if (range) qb = qb.gte("review_date", range.from).lt("review_date", range.to);
  // origin=INSURER: ca do BHXH nêu (mã quy tắc BHXH_*); new_days=N: ca nhập vào sổ trong N ngày qua.
  if (clean(sp.get("origin")) === "INSURER") qb = qb.like("rule_code", "BHXH\\_%");
  // (Không có mã quy tắc nào khác bắt đầu bằng "DQ" ngoài DQ_*.)
  // group=main: bỏ cảnh báo dữ liệu (DQ_*) khỏi danh sách lỗi/xuất toán (giữ dòng không có mã quy tắc); group=data: chỉ cảnh báo dữ liệu.
  const group = clean(sp.get("group"));
  if (group === "main") qb = qb.or("rule_code.is.null,rule_code.not.like.DQ_*"); else if (group === "data") qb = qb.like("rule_code", "DQ\\_%");
  const newDays = Number(sp.get("new_days")); if (Number.isInteger(newDays) && newDays > 0 && newDays <= 90) qb = qb.gte("created_at", new Date(Date.now() - newDays * 86400_000).toISOString());
  // sent=1: đã gửi khoa; sent=0: chưa gửi; overdue=1: đã gửi, quá hạn trả lời mà ca vẫn "Mới phát hiện".
  const sent = clean(sp.get("sent")); if (sent === "1") qb = qb.not("sent_at", "is", null); else if (sent === "0") qb = qb.is("sent_at", null);
  if (clean(sp.get("overdue")) === "1") qb = qb.eq("status", "OPEN").not("due_date", "is", null).lt("due_date", todayVn);
  // Lô nhập: một lô (file) hoặc nhiều lô cùng loại; nhóm lỗi = mã quy tắc (mỗi sheet BHXH là một nhóm).
  const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const batchId = clean(sp.get("batch_id"));
  if (batchId && uuidRe.test(batchId)) qb = qb.eq("batch_id", batchId);
  else { const ids = clean(sp.get("batch_ids")).split(",").map((x) => x.trim()).filter((x) => uuidRe.test(x)).slice(0, 200); if (ids.length) qb = qb.in("batch_id", ids); }
  const ruleCode = clean(sp.get("rule_code")); if (ruleCode && /^[A-Za-z0-9_]{1,80}$/.test(ruleCode)) qb = qb.eq("rule_code", ruleCode);
  const staff = clean(sp.get("staff"));
  if (staff) qb = qb.ilike("ordering_staff_code", staff.replace(/[%_\\,()]/g, " ").trim());
  const q = clean(sp.get("q"));
  if (q) { const needle = `%${q.replace(/[%_\\,()]/g, " ").trim()}%`; qb = qb.or(`case_ref.ilike.${needle},patient_code.ilike.${needle},item_code.ilike.${needle},ordering_staff_code.ilike.${needle},description.ilike.${needle}${scope?.all ? `,source_file.ilike.${needle}` : ""}`); }
  return qb;
}
export const vnToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
