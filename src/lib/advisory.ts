// Sổ kiến nghị tham mưu cho lãnh đạo: nội dung kiến nghị, người nhận, hạn phản hồi, kết quả phản hồi và việc thực hiện.
export const ADVISORY_TOPICS = ["CHUYEN_MON", "QUY_TRINH", "NHAN_SU", "TRANG_THIET_BI", "AN_TOAN_NGUOI_BENH", "BHYT_TAI_CHINH", "KHAC"] as const;
export type AdvisoryTopic = (typeof ADVISORY_TOPICS)[number];
export const TOPIC_LABEL: Record<AdvisoryTopic, string> = { CHUYEN_MON: "Chuyên môn", QUY_TRINH: "Quy trình/Quy định", NHAN_SU: "Nhân sự", TRANG_THIET_BI: "Trang thiết bị", AN_TOAN_NGUOI_BENH: "An toàn người bệnh", BHYT_TAI_CHINH: "BHYT/Tài chính", KHAC: "Khác" };
export const PRIORITIES = ["LOW", "MEDIUM", "HIGH"] as const;
export type Priority = (typeof PRIORITIES)[number];
export const PRIORITY_LABEL: Record<Priority, string> = { LOW: "Thấp", MEDIUM: "Trung bình", HIGH: "Cao" };
export const ADVISORY_STATUSES = ["DRAFT", "SENT", "ACCEPTED", "PARTIALLY_ACCEPTED", "DECLINED", "IMPLEMENTED", "WITHDRAWN"] as const;
export type AdvisoryStatus = (typeof ADVISORY_STATUSES)[number];
export const STATUS_LABEL: Record<AdvisoryStatus, string> = { DRAFT: "Nháp", SENT: "Đã trình, chờ phản hồi", ACCEPTED: "Được chấp thuận", PARTIALLY_ACCEPTED: "Chấp thuận một phần", DECLINED: "Không chấp thuận", IMPLEMENTED: "Đã thực hiện", WITHDRAWN: "Đã rút" };
export type Advisory = {
  id: string; recommendation_date: string; title: string; content: string; topic: AdvisoryTopic; priority: Priority; addressed_to: string;
  response_due_date: string | null; status: AdvisoryStatus; response_note: string | null; responded_at: string | null; implemented_at: string | null; implementation_note: string | null;
};
export const ADVISORY_SELECT = "id,recommendation_date,title,content,topic,priority,addressed_to,response_due_date,status,response_note,responded_at,implemented_at,implementation_note,updated_at";
const NEXT: Record<AdvisoryStatus, AdvisoryStatus[]> = {
  DRAFT: ["SENT", "WITHDRAWN"],
  SENT: ["ACCEPTED", "PARTIALLY_ACCEPTED", "DECLINED", "WITHDRAWN"],
  ACCEPTED: ["IMPLEMENTED"],
  PARTIALLY_ACCEPTED: ["IMPLEMENTED"],
  DECLINED: [],
  IMPLEMENTED: [],
  WITHDRAWN: [],
};
/** Chuyển trạng thái hợp lệ; ghi nhận phản hồi cần ghi chú, ghi nhận đã thực hiện cần mô tả kết quả thực hiện. */
export function validateAdvisoryTransition(from: AdvisoryStatus, to: AdvisoryStatus, note: string | null): string | null {
  if (from === to) return null;
  if (!NEXT[from].includes(to)) return `Không chuyển được từ "${STATUS_LABEL[from]}" sang "${STATUS_LABEL[to]}".`;
  if (["ACCEPTED", "PARTIALLY_ACCEPTED", "DECLINED"].includes(to) && !(note || "").trim()) return "Cần ghi nội dung phản hồi của lãnh đạo.";
  if (to === "IMPLEMENTED" && !(note || "").trim()) return "Cần mô tả kết quả thực hiện.";
  return null;
}
