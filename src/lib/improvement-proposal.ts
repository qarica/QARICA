/** Danh mục và quy tắc sàng lọc đề xuất cải tiến chất lượng. */
export const PROPOSAL_SOURCES = [
  { value: "INCIDENT", label: "Sự cố y khoa" },
  { value: "FEEDBACK", label: "Phản ánh / khảo sát hài lòng" },
  { value: "INDICATOR", label: "Chỉ số chất lượng" },
  { value: "ASSESSMENT", label: "Tự đánh giá / kiểm tra" },
  { value: "AUDIT", label: "Đánh giá nội bộ / truy vết" },
  { value: "STAFF_IDEA", label: "Ý tưởng của nhân viên" },
  { value: "DIRECTIVE", label: "Chỉ đạo của Ban Giám đốc" },
  { value: "OTHER", label: "Khác" },
] as const;

/** Hồ sơ cũ có thể lưu nguồn dạng chữ tự do: hiển thị nguyên văn. */
export function proposalSourceLabel(value: string | null | undefined): string | null {
  const v = String(value ?? "").trim();
  if (!v) return null;
  return PROPOSAL_SOURCES.find((s) => s.value === v.toUpperCase())?.label ?? v;
}

export const PRIORITY_CRITERIA = [
  { key: "priority_impact", label: "Mức tác động", hint: "Ảnh hưởng tới an toàn người bệnh, chất lượng, số người bị ảnh hưởng" },
  { key: "priority_feasibility", label: "Tính khả thi", hint: "Nguồn lực, chi phí, thời gian, quyền chủ động của khoa/phòng" },
  { key: "priority_urgency", label: "Mức cấp thiết", hint: "Yêu cầu của cơ quan quản lý, rủi ro nếu chậm xử lý" },
] as const;

export type PriorityScores = { priority_impact?: unknown; priority_feasibility?: unknown; priority_urgency?: unknown };

export function validScore(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : null;
}

/** Tổng 3 tiêu chí (3-15); null nếu thiếu hoặc sai điểm nào. */
export function priorityTotal(s: PriorityScores | null | undefined): number | null {
  if (!s) return null;
  const parts = [validScore(s.priority_impact), validScore(s.priority_feasibility), validScore(s.priority_urgency)];
  if (parts.some((x) => x === null)) return null;
  return (parts as number[]).reduce((a, b) => a + b, 0);
}

export type PriorityLevel = { code: "HIGH" | "MEDIUM" | "LOW"; label: string };

export function priorityLevel(total: number | null): PriorityLevel | null {
  if (total === null || !Number.isFinite(total)) return null;
  if (total >= 12) return { code: "HIGH", label: "Ưu tiên cao" };
  if (total >= 8) return { code: "MEDIUM", label: "Ưu tiên trung bình" };
  return { code: "LOW", label: "Ưu tiên thấp" };
}
