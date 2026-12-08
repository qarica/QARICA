// Tình trạng duyệt của một kỹ thuật chuẩn TT23 so với danh mục của viện: chỉ 2 giá trị.
// APPROVED = ít nhất một khoa đã được duyệt thực hiện; NOT_APPROVED = mọi trường hợp còn lại.
export const TT23_LOOKUP_STATUSES = ["APPROVED", "NOT_APPROVED"] as const;
export type Tt23LookupStatus = (typeof TT23_LOOKUP_STATUSES)[number];
export const TT23_LOOKUP_LABEL: Record<Tt23LookupStatus, string> = {
  APPROVED: "Đã được duyệt",
  NOT_APPROVED: "Chưa được duyệt",
};
export const TT23_LOOKUP_TONE: Record<Tt23LookupStatus, string> = { APPROVED: "success", NOT_APPROVED: "danger" };
