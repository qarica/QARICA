// Sinh hoạt chuyên môn: hằng số/nhãn dùng chung giữa API, trang và test. Không chứa dữ liệu theo bệnh viện nào.
export const MEETING_TYPES = ["BINH_BENH_AN", "BINH_DON_THUOC", "KIEM_THAO_TU_VONG", "HOI_CHAN_LIEN_KHOA", "KHAC"] as const;
export type MeetingType = (typeof MEETING_TYPES)[number];
export const MEETING_TYPE_LABEL: Record<MeetingType, string> = {
  BINH_BENH_AN: "Bình bệnh án",
  BINH_DON_THUOC: "Bình đơn thuốc",
  KIEM_THAO_TU_VONG: "Kiểm thảo tử vong",
  HOI_CHAN_LIEN_KHOA: "Hội chẩn liên khoa",
  KHAC: "Khác",
};
export const MEETING_STATUSES = ["PLANNED", "HELD", "CLOSED", "CANCELLED"] as const;
export type MeetingStatus = (typeof MEETING_STATUSES)[number];
export const MEETING_STATUS_LABEL: Record<MeetingStatus, string> = { PLANNED: "Dự kiến", HELD: "Đã họp", CLOSED: "Đã đóng", CANCELLED: "Hủy" };
export const ACTION_STATUSES = ["OPEN", "DONE"] as const;
export type ActionStatus = (typeof ACTION_STATUSES)[number];

export type MeetingAction = { id: string; meeting_id: string; content: string; owner_department_id: string | null; owner_name: string | null; due_date: string | null; status: ActionStatus; done_at: string | null };
export type Meeting = {
  id: string; meeting_type: MeetingType; title: string; meeting_date: string; location: string | null; department_id: string | null;
  chair_name: string | null; secretary_name: string | null; attendee_count: number | null; case_ref: string | null;
  agenda: string | null; conclusion: string | null; status: MeetingStatus; open_actions?: number; overdue_actions?: number; total_actions?: number;
};
export const MEETING_SELECT = "id,meeting_type,title,meeting_date,location,department_id,chair_name,secretary_name,attendee_count,case_ref,agenda,conclusion,status,updated_at";
export const ACTION_SELECT = "id,meeting_id,content,owner_department_id,owner_name,due_date,status,done_at";

export const clean = (v: unknown) => (typeof v === "string" ? v.trim() : "");
export const cleanOrNull = (v: unknown) => clean(v) || null;
export const isDate = (v: unknown) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

// Quy tắc nghiệp vụ: đóng buổi (CLOSED) phải có kết luận; buổi đã đóng không sửa nội dung (chỉ mở lại về HELD để sửa).
export function validateTransition(from: MeetingStatus | null, to: MeetingStatus, conclusion: string | null): string | null {
  if (to === "CLOSED" && !(conclusion || "").trim()) return "Cần ghi kết luận trước khi đóng buổi.";
  if (from === "CLOSED" && to !== "HELD" && to !== "CLOSED") return "Buổi đã đóng: mở lại (Đã họp) trước khi đổi trạng thái khác.";
  return null;
}
