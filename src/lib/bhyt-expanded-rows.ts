import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";

/**
 * File "tách theo ngày thống kê": một chi phí nguồn (cùng ID_CP) xuất hiện trên nhiều dòng file, mỗi dòng một ngày (NGAY_TK).
 * Trên file thực đã kiểm: mọi dòng cùng ID_CP trùng MA_LK, mã chi phí, y lệnh/kết quả, giường, khoa, TU_NGAY/DEN_NGAY, số lượng và đơn giá; không có hai ID_CP nào trùng toàn bộ các trường đó.
 * Engine đánh giá từng dòng file nên cùng một quy tắc báo lặp trên cùng một chi phí (đếm và cộng tiền nhiều lần). Hàm này giữ MỘT phát hiện cho mỗi (quy tắc, chi phí nguồn).
 * Không đụng tới cách tính thời gian giường; chỉ chống đếm lặp. Dòng không có cost_line_id giữ nguyên.
 */
export function collapseExpandedRowFindings(drafts: FindingDraft[], lines: Pick<ReviewLine, "line_id" | "cost_line_id">[]): { drafts: FindingDraft[]; collapsed: number } {
  const costOf = new Map<string, string>();
  for (const l of lines) if (l.line_id && l.cost_line_id) costOf.set(l.line_id, l.cost_line_id);
  if (!costOf.size) return { drafts, collapsed: 0 };
  const seen = new Set<string>();
  const out: FindingDraft[] = [];
  let collapsed = 0;
  for (const d of drafts) {
    const cost = d.line_id ? costOf.get(d.line_id) : undefined;
    if (!cost) { out.push(d); continue; }
    const k = `${d.rule_code}|${d.case_ref}|${cost}`;
    if (seen.has(k)) { collapsed++; continue; }
    seen.add(k); out.push(d);
  }
  return { drafts: out, collapsed };
}
