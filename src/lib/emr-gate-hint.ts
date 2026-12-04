// Giải thích HIỂN THỊ vì sao Go-live gate chưa PASS / vì sao một nút bị khoá.
// Không quyết định gate: logic PASS thật nằm ở API dashboard (DONE + minh chứng + đã xác minh).
// Hàm này chỉ liệt kê điều kiện còn thiếu để người dùng biết cần làm gì; không nới lỏng điều kiện nào.

export type GateHintInput = { is_go_live_gate: boolean; status: string; evidence_url?: string | null; verified: boolean };

export function gateMissingSteps(i: GateHintInput): string[] {
  if (!i.is_go_live_gate) return [];
  const steps: string[] = [];
  if (i.status !== "DONE") steps.push("Chuyển trạng thái sang Hoàn thành");
  if (!(i.evidence_url || "").trim()) steps.push("Nhập minh chứng / liên kết xác minh");
  if (!i.verified) steps.push("Người có quyền xác minh hoàn thành dựa trên minh chứng");
  return steps;
}

export function lockReason(i: { canManage: boolean; scopeLocked: boolean }): string | null {
  if (!i.canManage) return "Bạn chỉ có quyền xem; cần quyền quản lý EMR để thao tác.";
  if (i.scopeLocked) return "Cần duyệt phát hành mục này trước khi gán khoa/phòng.";
  return null;
}
