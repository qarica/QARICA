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
  id: string; review_date: string; department_id: string | null; case_ref: string; patient_code: string | null; issue_type: IssueType; risk_level: RiskLevel;
  amount_at_risk: number | null; description: string; technique_id: string | null; status: FindingStatus; resolution_note: string | null;
  ordering_staff_code: string | null; performing_staff_code: string | null; ordering_practitioner_id: string | null; performing_practitioner_id: string | null;
};
export const FINDING_SELECT = "id,review_date,department_id,case_ref,patient_code,issue_type,risk_level,amount_at_risk,description,technique_id,status,resolution_note,updated_at,ordering_staff_code,performing_staff_code,ordering_practitioner_id,performing_practitioner_id";
export const clean = (v: unknown) => (typeof v === "string" ? v.trim() : "");
export const cleanOrNull = (v: unknown) => clean(v) || null;
export const isDate = (v: unknown) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

// Đóng ca hoặc ghi nhận kết quả xử lý (đã điều chỉnh/bị xuất toán/đã đóng) phải có ghi chú xử lý; ca đã đóng không đổi trạng thái khác.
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
