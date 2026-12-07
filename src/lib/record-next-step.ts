// Gợi ý bước kế tiếp cho một hồ sơ (hàm thuần, chỉ hiển thị; không đổi trạng thái, quyền hay gate).

export type NextStepInput = {
  recordType: string;
  lifecycleStatus?: string | null;
  workflowStatus?: string | null;
  dueDate?: string | null; // hạn xử lý / hạn đánh giá hiệu quả (YYYY-MM-DD)
  hasRca?: boolean | null; // CAPA: đã có rca_analysis_id
  hasLinkedCapa?: boolean | null; // điểm chưa đạt: đã có CAPA liên kết
  hasOwner?: boolean;
  today: string; // YYYY-MM-DD
};
export type NextStep = { tone: "info" | "warn" | "danger"; text: string };

const CLOSED = new Set(["CLOSED", "CANCELLED", "CANCELED", "RETIRED", "VOIDED"]);

function dayNumber(iso?: string | null): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
  return m ? Math.floor(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86400000) : null;
}

export function suggestNextSteps(i: NextStepInput): NextStep[] {
  const status = String(i.workflowStatus || "").toUpperCase();
  const life = String(i.lifecycleStatus || "").toUpperCase();
  if (CLOSED.has(status) || CLOSED.has(life)) return [];
  const steps: NextStep[] = [];
  const t = dayNumber(i.today);
  const d = dayNumber(i.dueDate);
  const daysToDue = t !== null && d !== null ? d - t : null;

  if (i.hasOwner === false) steps.push({ tone: "warn", text: "Chưa có người phụ trách: gán người phụ trách để hồ sơ không bị bỏ quên." });

  // Trạng thái thực trong DB (đã đối chiếu): Điểm chưa đạt OPEN/ASSIGNED/IN_PROGRESS/RETURNED/ESCALATED_TO_CAPA/CLOSED;
  // CAPA DRAFT/PENDING_APPROVAL/ROOT_CAUSE_ANALYSIS/IN_PROGRESS/EFFECTIVENESS_REVIEW/EFFECTIVE/CLOSED.
  // ESCALATED_TO_CAPA nghĩa là đã chuyển thành CAPA nên không gợi ý tạo CAPA nữa.
  if (i.recordType === "FINDING" && i.hasLinkedCapa === false && status !== "ESCALATED_TO_CAPA") {
    steps.push({ tone: "info", text: "Điểm chưa đạt chưa có CAPA/RCA liên kết: nếu cần khắc phục, tạo CAPA và phân tích nguyên nhân gốc (RCA) từ finding này." });
  }
  if (i.recordType === "CAPA") {
    if (i.hasRca === false && status !== "DRAFT") steps.push({ tone: "warn", text: "CAPA chưa có phân tích nguyên nhân gốc (RCA): hoàn tất RCA trước khi triển khai hành động." });
    if (status === "PENDING_APPROVAL") steps.push({ tone: "info", text: "CAPA đang chờ phê duyệt: nhắc người duyệt xử lý." });
    if (status === "ROOT_CAUSE_ANALYSIS" && i.hasRca === false) steps.push({ tone: "info", text: "CAPA đang ở bước phân tích nguyên nhân gốc: gắn RCA đã hoàn tất rồi mới chuyển sang triển khai." });
    if (status === "EFFECTIVE") steps.push({ tone: "info", text: "Đánh giá hiệu quả đạt: đóng CAPA." });
    if (status === "EFFECTIVENESS_REVIEW") steps.push({ tone: "info", text: "Đến bước đánh giá hiệu quả: ghi nhận kết quả đánh giá để đóng CAPA." });
  }
  if (daysToDue !== null) {
    if (daysToDue < 0) steps.push({ tone: "danger", text: `Đã quá hạn ${-daysToDue} ngày: nhắc người phụ trách hoặc gia hạn có lý do.` });
    else if (daysToDue <= 7) steps.push({ tone: "warn", text: `Còn ${daysToDue} ngày đến hạn: nhắc người phụ trách hoàn tất.` });
  }
  return steps;
}
