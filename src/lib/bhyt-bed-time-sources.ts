import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";

/**
 * Hai nguồn thời gian giường chạy song song (chế độ đối chứng).
 *  - "order"  : NGAY_YL → NGAY_KQ của dòng XML3 (nguồn chuẩn hiện hành, KHÔNG đổi).
 *  - "period" : TU_NGAY+TU_GIO → DEN_NGAY+DEN_GIO — chỉ có ở file đã xử lý/xuất từ công cụ giám định (không thuộc XML3 chuẩn).
 *
 * Ý nghĩa trường (suy ra từ file thực "Giường xử lý", 529 chi phí/1.271 dòng; CHƯA có văn bản chính thức):
 *  - Mọi dòng cùng ID_CP trùng MA_LK, mã chi phí, y lệnh/kết quả, giường, khoa, TU/DEN, số lượng, đơn giá; mỗi dòng là một NGAY_TK nằm trong [TU_NGAY, DEN_NGAY].
 *  - THONG_TIN_TRUNG = "<id XML1 kia>:<ID_CP kia>:<số giờ trùng trong ngày NGAY_TK>"; số giờ này khớp 1.239/1.279 cặp khi tính theo [TU,DEN] hoặc [YL,KQ] (khoảng [TU,DEN] một mình khớp 85%).
 * Vì thế "period" chỉ được dùng như nguồn ĐỐI CHỨNG: bổ sung phát hiện cho chi phí mà nguồn chuẩn không bắt, gắn nhãn nguồn, không thay thế.
 */
export type BedFileKind = "XML3_STANDARD" | "PERIOD_COLUMNS_ONLY" | "PROCESSED_EXPANDED";

const pad4 = (v: string) => v.replace(/\D/g, "").padStart(4, "0").slice(-4);
/** "20260102" + "0000" → "2026-01-02 00:00"; thiếu ngày/giờ hoặc sai → null (không đoán giờ). */
export function periodWall(date: string | null | undefined, time: string | null | undefined): string | null {
  const d = (date ?? "").replace(/\D/g, "");
  const tRaw = (time ?? "").replace(/\D/g, "");
  if (d.length !== 8 || tRaw.length < 1 || tRaw.length > 4) return null;
  const t = pad4(tRaw);
  const hh = Number(t.slice(0, 2)), mm = Number(t.slice(2));
  if (hh > 23 || mm > 59) return null;
  const iso = `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`;
  const probe = new Date(`${iso}T00:00:00Z`);
  if (!Number.isFinite(probe.getTime()) || probe.toISOString().slice(0, 10) !== iso) return null;
  return `${iso} ${t.slice(0, 2)}:${t.slice(2)}`;
}

export function detectBedFileKind(lines: Pick<ReviewLine, "period_from_at" | "period_to_at" | "cost_line_id">[]): BedFileKind {
  if (!lines.some((l) => l.period_from_at && l.period_to_at)) return "XML3_STANDARD";
  const seen = new Set<string>();
  for (const l of lines) { if (!l.cost_line_id) continue; if (seen.has(l.cost_line_id)) return "PROCESSED_EXPANDED"; seen.add(l.cost_line_id); }
  return "PERIOD_COLUMNS_ONLY";
}

/** Dòng dùng khoảng [TU..DEN] làm order_at/result_at để chạy lại cùng thuật toán nằm ghép; dòng thiếu kỳ bị bỏ (không đoán). */
export function toPeriodLines(lines: ReviewLine[]): ReviewLine[] {
  return lines.filter((l) => l.period_from_at && l.period_to_at).map((l) => ({ ...l, order_at: l.period_from_at!, result_at: l.period_to_at!, order_date: l.period_from_at!.slice(0, 10), result_date: l.period_to_at!.slice(0, 10) }));
}

const costKey = (d: Pick<FindingDraft, "line_id" | "case_ref">, costOf: Map<string, string>) => { const c = d.line_id ? costOf.get(d.line_id) : undefined; return c ? `${d.case_ref}|${c}` : `line:${d.line_id ?? ""}`; };

/** Ghép phát hiện đối chứng vào phát hiện chuẩn: chỉ nhận phát hiện kỳ TU–DEN cho chi phí CHƯA có phát hiện cùng quy tắc theo nguồn chuẩn (không cộng trùng tiền). */
export function mergePeriodFindings(primary: FindingDraft[], period: FindingDraft[], lines: Pick<ReviewLine, "line_id" | "cost_line_id">[]): { drafts: FindingDraft[]; added: number } {
  const costOf = new Map<string, string>();
  for (const l of lines) if (l.line_id && l.cost_line_id) costOf.set(l.line_id, l.cost_line_id);
  const have = new Set(primary.map((d) => `${d.rule_code}|${costKey(d, costOf)}`));
  const out = [...primary]; let added = 0;
  for (const d of period) {
    const k = `${d.rule_code}|${costKey(d, costOf)}`;
    if (have.has(k)) continue;
    have.add(k); added++;
    out.push({ ...d, description: `[Đối chứng theo kỳ TU_NGAY–DEN_NGAY của file; nguồn NGAY_YL–NGAY_KQ không đạt ngưỡng] ${d.description}` });
  }
  return { drafts: out, added };
}
