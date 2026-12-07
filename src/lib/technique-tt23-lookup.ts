// Trạng thái tra cứu một kỹ thuật chuẩn TT23 (Phụ lục 1) so với danh mục của viện.
export const TT23_LOOKUP_STATUSES = ["APPROVED", "PROPOSED", "NOT_APPROVED", "NOT_IN_CATALOG"] as const;
export type Tt23LookupStatus = (typeof TT23_LOOKUP_STATUSES)[number];
export const TT23_LOOKUP_LABEL: Record<Tt23LookupStatus, string> = {
  APPROVED: "Đã được duyệt",
  PROPOSED: "Đang chờ duyệt",
  NOT_APPROVED: "Chưa được duyệt",
  NOT_IN_CATALOG: "Chưa có trong danh mục viện",
};
export const TT23_LOOKUP_TONE: Record<Tt23LookupStatus, string> = { APPROVED: "success", PROPOSED: "warning", NOT_APPROVED: "danger", NOT_IN_CATALOG: "muted" };
