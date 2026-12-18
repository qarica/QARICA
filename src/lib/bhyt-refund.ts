// Luồng xuất toán (18/12/2026): giải trình làm ở file Excel bên ngoài. Trên phần mềm, mỗi DÒNG file gốc có phát hiện chỉ có hai lựa chọn
// "Đồng ý xuất toán" / "Không đồng ý xuất toán" (đổi được đến khi duyệt). Khi BHXH đã chốt, người quản lý BHYT duyệt CẢ LÔ: lô bị khóa,
// tiền xuất toán = tổng tiền các dòng Đồng ý. Không đồng ý thì chỉnh lại lựa chọn (lô đã duyệt thì mở lại lô trước).
// Dùng chung giữa API, trang và test.
import { groupByLine, lineAmount, type LineKeyFields } from "@/lib/bhyt-line-groups";
import { statusSourceOf } from "@/lib/bhyt-review";

export const REFUND_DECISIONS = ["AGREE", "DISAGREE"] as const;
export type RefundDecision = (typeof REFUND_DECISIONS)[number];
export const REFUND_LABEL: Record<RefundDecision, string> = { AGREE: "Đồng ý xuất toán", DISAGREE: "Không đồng ý xuất toán" };
export const isRefundDecision = (v: unknown): v is RefundDecision => typeof v === "string" && (REFUND_DECISIONS as readonly string[]).includes(v);

/** Lô có xuất toán: lô BHXH gửi chính thức (sau giám định quý, chuyên đề, thanh tra, khác). Tự kiểm tra và danh sách trước giám định chỉ để xem lỗi. */
export const batchHasRefund = (kind: string | null | undefined) => statusSourceOf(kind) === "official";

export type RefundRow = LineKeyFields & { refund_decision?: string | null; line_amount?: number | null; amount_at_risk?: number | null; rule_code?: string | null };

/**
 * Cảnh báo chất lượng dữ liệu (mã DQ_*, vd số ngày điều trị lệch ngày vào/ra) là việc sửa dữ liệu trên HIS, không phải lý do xuất toán:
 * tách khỏi danh sách xuất toán (không có nút Đồng ý/Không đồng ý, không tính vào số dòng chưa chọn, tiền đồng ý hay duyệt lô).
 */
export const isDataWarning = (code: string | null | undefined) => !!code && code.startsWith("DQ_");
export const refundRows = <T extends { rule_code?: string | null }>(rows: readonly T[]): T[] => rows.filter((r) => !isDataWarning(r.rule_code));

/** Lựa chọn của một dòng: mọi phát hiện của dòng cùng một lựa chọn; chưa chọn hoặc lệch nhau (dữ liệu cũ) = null, coi như chưa chọn. */
export function lineDecision(rows: readonly RefundRow[]): RefundDecision | null {
  const set = new Set(rows.map((r) => r.refund_decision ?? null));
  if (set.size !== 1) return null;
  const [d] = [...set];
  return isRefundDecision(d) ? d : null;
}

/**
 * Tiền xuất toán của một dòng = tiền của DÒNG chi phí trong file (line_amount: cột tiền xuất toán/BHYT từ chối của file BHXH,
 * không có thì THANH_TIEN_BH, không có thì đơn giá × số lượng). Dòng nhập trước khi có line_amount: lấy tiền nguy cơ lớn nhất của dòng.
 * Không có tiền nào → null (cần nhập tay trên file Excel bên ngoài).
 */
export function lineRefundAmount(rows: readonly RefundRow[]): number | null {
  let best: number | null = null;
  for (const r of rows) if (typeof r.line_amount === "number" && Number.isFinite(r.line_amount) && (best === null || r.line_amount > best)) best = r.line_amount;
  return best ?? lineAmount(rows);
}

export type RefundSummary = { lines: number; agree_lines: number; agree_amount: number; agree_no_amount_lines: number; disagree_lines: number; undecided_lines: number };

/** Tổng hợp lựa chọn của một lô theo dòng file gốc (một dòng chỉ tính một lần dù nhiều quy tắc cùng bắt). */
export function refundSummary(rows: readonly RefundRow[]): RefundSummary {
  const s: RefundSummary = { lines: 0, agree_lines: 0, agree_amount: 0, agree_no_amount_lines: 0, disagree_lines: 0, undecided_lines: 0 };
  for (const g of groupByLine(refundRows(rows))) {
    s.lines++;
    const d = lineDecision(g.rows);
    if (d === "AGREE") { s.agree_lines++; const a = lineRefundAmount(g.rows); if (a === null) s.agree_no_amount_lines++; else s.agree_amount += Math.round(a); }
    else if (d === "DISAGREE") s.disagree_lines++;
    else s.undecided_lines++;
  }
  return s;
}

/** Lý do chưa duyệt được lô; null = duyệt được. Duyệt chốt tiền nên mọi dòng phải đã chọn. */
export function approveBlocker(kind: string | null | undefined, approvedAt: string | null | undefined, s: RefundSummary): string | null {
  if (!batchHasRefund(kind)) return "Lô này chỉ để xem lỗi (tự kiểm tra hoặc danh sách trước giám định), không có xuất toán để duyệt.";
  if (approvedAt) return "Lô đã duyệt. Mở lại lô nếu cần chỉnh.";
  if (!s.lines) return "Lô không có dòng nào có phát hiện.";
  if (s.undecided_lines) return `Còn ${s.undecided_lines.toLocaleString("vi-VN")} dòng chưa chọn Đồng ý hoặc Không đồng ý xuất toán.`;
  return null;
}

/** Lý do không đổi được lựa chọn của dòng; null = đổi được. */
export function decideBlocker(kind: string | null | undefined, approvedAt: string | null | undefined): string | null {
  if (!batchHasRefund(kind)) return "Lô này chỉ để xem lỗi, không chọn xuất toán.";
  if (approvedAt) return "Lô đã duyệt nên đã khóa. Mở lại lô nếu cần chỉnh.";
  return null;
}
