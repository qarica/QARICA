// đánh giá nội bộ HSBA: nhiều mẫu bảng kiểm (template) cho mỗi loại audit, mỗi mẫu có
// nhiều phiên bản (Nháp/Đã phát hành/Ngừng dùng) - xem migration
// 20261022_hsba_checklist_templates_v1.sql để biết lý do kiến trúc.
export const CHECKLIST_VERSION_STATUSES = ["DRAFT", "PUBLISHED", "RETIRED"] as const;
export type ChecklistVersionStatus = (typeof CHECKLIST_VERSION_STATUSES)[number];

export const CHECKLIST_VERSION_STATUS_LABEL: Record<ChecklistVersionStatus, string> = {
  DRAFT: "Nháp",
  PUBLISHED: "Đã phát hành",
  RETIRED: "Ngừng dùng",
};

export type ChecklistVersionSummary = {
  id: string;
  version_no: number;
  status: ChecklistVersionStatus;
  published_at: string | null;
  item_count: number;
  /** Căn cứ QTKT Bộ Y tế của các tiêu chí lấy từ Bộ Y tế ("QĐ 1296 · QT 190"); rỗng nếu mẫu do bệnh viện tự soạn. */
  byt_refs: string[];
};

export type ChecklistLinkedDocument = { id: string; title: string; document_code: string | null; version_label: string | null };

export type ChecklistTemplateSummary = {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  document: ChecklistLinkedDocument | null;
  document_review_needed: boolean;
  published_version: ChecklistVersionSummary | null;
  draft_version: ChecklistVersionSummary | null;
};
