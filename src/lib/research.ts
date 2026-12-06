// Sổ nghiên cứu khoa học: đề tài/sáng kiến, hội đồng đạo đức, tiến độ, kết quả và công bố.
export const RESEARCH_LEVELS = ["CO_SO", "THANH_PHO", "BO", "QUOC_GIA", "KHAC"] as const;
export type ResearchLevel = (typeof RESEARCH_LEVELS)[number];
export const LEVEL_LABEL: Record<ResearchLevel, string> = { CO_SO: "Cấp cơ sở", THANH_PHO: "Cấp thành phố/tỉnh", BO: "Cấp Bộ", QUOC_GIA: "Cấp quốc gia", KHAC: "Khác" };
export const RESEARCH_STATUSES = ["PROPOSED", "ETHICS_REVIEW", "APPROVED", "ONGOING", "COMPLETED", "PUBLISHED", "CANCELLED"] as const;
export type ResearchStatus = (typeof RESEARCH_STATUSES)[number];
export const RESEARCH_STATUS_LABEL: Record<ResearchStatus, string> = { PROPOSED: "Đề xuất", ETHICS_REVIEW: "Chờ hội đồng đạo đức", APPROVED: "Đã duyệt", ONGOING: "Đang thực hiện", COMPLETED: "Đã nghiệm thu", PUBLISHED: "Đã công bố", CANCELLED: "Hủy" };
export type Research = {
  id: string; title: string; level: ResearchLevel; lead_name: string; department_id: string | null; members: string | null; involves_human_subjects: boolean;
  start_date: string | null; end_date: string | null; status: ResearchStatus; ethics_decision_no: string | null; ethics_approved_at: string | null;
  funding_source: string | null; result_summary: string | null; publication_ref: string | null; notes: string | null;
};
export const RESEARCH_SELECT = "id,title,level,lead_name,department_id,members,involves_human_subjects,start_date,end_date,status,ethics_decision_no,ethics_approved_at,funding_source,result_summary,publication_ref,notes,updated_at";
const NEXT: Record<ResearchStatus, ResearchStatus[]> = {
  PROPOSED: ["ETHICS_REVIEW", "APPROVED", "CANCELLED"],
  ETHICS_REVIEW: ["APPROVED", "CANCELLED"],
  APPROVED: ["ONGOING", "CANCELLED"],
  ONGOING: ["COMPLETED", "CANCELLED"],
  COMPLETED: ["PUBLISHED"],
  PUBLISHED: [],
  CANCELLED: [],
};
/** Quy tắc chuyển bước: nghiên cứu trên người chỉ được duyệt/triển khai khi có quyết định đạo đức; nghiệm thu cần kết quả; công bố cần nơi công bố. */
export function validateResearchTransition(from: ResearchStatus, to: ResearchStatus, r: Pick<Research, "involves_human_subjects" | "ethics_decision_no" | "ethics_approved_at" | "result_summary" | "publication_ref">): string | null {
  if (from === to) return null;
  if (!NEXT[from].includes(to)) return `Không chuyển được từ "${RESEARCH_STATUS_LABEL[from]}" sang "${RESEARCH_STATUS_LABEL[to]}".`;
  if ((to === "APPROVED" || to === "ONGOING") && r.involves_human_subjects && (!(r.ethics_decision_no || "").trim() || !r.ethics_approved_at)) return "Nghiên cứu trên người cần số quyết định và ngày phê duyệt của hội đồng đạo đức trước khi duyệt/triển khai.";
  if (to === "COMPLETED" && !(r.result_summary || "").trim()) return "Cần tóm tắt kết quả khi nghiệm thu.";
  if (to === "PUBLISHED" && !(r.publication_ref || "").trim()) return "Cần ghi nơi công bố (tạp chí/hội nghị/sáng kiến).";
  return null;
}
