// Quản lý PHIÊN BẢN căn cứ theo kỳ phát sinh chi phí + quy định chuyển tiếp.
// Nguyên tắc: không áp văn bản mới hồi tố; điều khoản chuyển tiếp của chính văn bản quyết định thời điểm áp dụng.
import { visitKind } from "./bhyt-data-quality";

export type VersionedLine = { visit_type?: string | null; order_date?: string | null; exec_date?: string | null; admit_date?: string | null; discharge_date?: string | null };
export type ApplyDecision =
  | { applies: boolean; basis: "TRANSITION_STAY" | "SERVICE_DATE" | "ALL_DATES_AGREE"; date: string }
  | { applies: null; reason: string };

/** TT 24/2025/TT-BYT: hiệu lực 01/9/2025 (Điều 2 khoản 1; phần mở đầu VBHN 14 ghi "30/6/2025" là ngày ban hành/ký — mâu thuẫn nội bộ, lấy Điều 2). */
export const TT24_2025_EFFECTIVE = "2025-09-01";

const iso = (s?: string | null) => (s ?? "").slice(0, 10);

/**
 * Điều 3 khoản 2 TT 24/2025: người bệnh có thẻ BHYT vào điều trị NỘI TRÚ hoặc BAN NGÀY trước ngày hiệu lực và RA VIỆN từ ngày hiệu lực
 * thì thực hiện theo TT 24 đối với TOÀN BỘ đợt điều trị → nội trú/ban ngày xét theo NGÀY RA VIỆN. Loại khác: theo ngày thực hiện/y lệnh.
 * Không đủ dữ liệu → applies:null (quy tắc phải ghi "thiếu dữ liệu", không kết luận).
 */
export function tt24Applicability(l: VersionedLine): ApplyDecision {
  const kind = visitKind(l.visit_type);
  const d = iso(l.discharge_date), svc = iso(l.exec_date) || iso(l.order_date), adm = iso(l.admit_date);
  if (kind === "INPATIENT" || kind === "DAY_INPATIENT") {
    if (!d) return { applies: null, reason: "Nội trú/ban ngày thiếu ngày ra viện nên không xác định áp dụng chuyển tiếp TT 24/2025 Điều 3 khoản 2" };
    return { applies: d >= TT24_2025_EFFECTIVE, basis: "TRANSITION_STAY", date: d };
  }
  if (kind === "EXAM" || kind === "OUTPATIENT" || kind === "CHRONIC_VISIT" || kind === "CHRONIC_SERVICE" || kind === "MEDICATION_ONLY") {
    if (!svc) return { applies: null, reason: "Thiếu ngày thực hiện/y lệnh để xác định phiên bản TT 24/2025" };
    return { applies: svc >= TT24_2025_EFFECTIVE, basis: "SERVICE_DATE", date: svc };
  }
  // Loại KCB không rõ: chỉ kết luận khi MỌI mốc ngày có mặt cùng nằm một phía của ngày hiệu lực.
  const ds = [adm, d, svc].filter(Boolean);
  if (!ds.length) return { applies: null, reason: "Thiếu mọi mốc ngày để xác định phiên bản TT 24/2025" };
  if (ds.every((x) => x >= TT24_2025_EFFECTIVE)) return { applies: true, basis: "ALL_DATES_AGREE", date: ds[0] };
  // Chỉ có mốc TRƯỚC hiệu lực mà thiếu ngày ra viện: có thể là nội trú ra viện sau 01/9/2025 (chuyển tiếp) → không kết luận.
  if (ds.every((x) => x < TT24_2025_EFFECTIVE) && !d) return { applies: null, reason: "Loại KCB không rõ, thiếu ngày ra viện: không loại trừ trường hợp nội trú ra viện từ 01/9/2025 (Điều 3 khoản 2 TT 24/2025)" };
  if (ds.every((x) => x < TT24_2025_EFFECTIVE)) return { applies: false, basis: "ALL_DATES_AGREE", date: ds[0] };
  return { applies: null, reason: "Loại KCB không rõ và các mốc ngày nằm hai phía ngày hiệu lực TT 24/2025 (01/9/2025)" };
}
