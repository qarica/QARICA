// Gom phát hiện theo DÒNG FILE GỐC: một dòng chi phí trong file HIS/BHXH = một dòng trên sổ rà soát,
// mọi quy tắc bắt lỗi trên dòng đó nằm chung trong dòng (thay vì mỗi quy tắc sinh một dòng rời).
// Không đổi cách lưu: mỗi phát hiện vẫn là một bản ghi (giữ trạng thái, nhật ký, gửi khoa theo từng quy tắc);
// việc gom chỉ diễn ra khi đọc, nên dữ liệu cũ dùng được ngay mà không phải chuyển đổi.

/** Trường tối thiểu để xác định một phát hiện thuộc dòng nào. */
export type LineKeyFields = {
  id: string;
  batch_id?: string | null;
  line_id?: string | null;
  case_ref?: string | null;
  item_code?: string | null;
  review_date?: string | null;
  source_row_no?: number | null;
};

/** line_id dạng `R<sheet>.<dòng Excel>-<vân tay>` (file nhập từ 16/12/2026) → số dòng Excel; dạng khác → null. */
export function srcRowOfLineId(lineId: string | null | undefined): number | null {
  const m = /^R(?:\d+\.)?(\d+)-/.exec(lineId ?? "");
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

/**
 * Khóa dòng:
 *  - có line_id (một dòng chi phí cụ thể trong file) → lô + line_id;
 *  - không có line_id nhưng thuộc một lô (file BHXH nêu, quy tắc cấp ca) → lô + mã ca + mã mục + ngày;
 *  - ghi nhận tay (không thuộc lô) → chính bản ghi đó.
 */
export function lineKeyOf(f: LineKeyFields): string {
  const batch = f.batch_id ?? "";
  if (f.line_id) return `${batch}|L|${f.line_id}`;
  if (!batch) return `ID|${f.id}`;
  return `${batch}|C|${String(f.case_ref ?? "").trim().toLowerCase()}|${String(f.item_code ?? "").trim().toLowerCase()}|${f.review_date ?? ""}`;
}

export type LineGroup<T extends LineKeyFields> = { key: string; rows: T[] };

/** Gom theo khóa dòng, giữ thứ tự xuất hiện đầu tiên của mỗi dòng trong `rows`. */
export function groupByLine<T extends LineKeyFields>(rows: readonly T[]): LineGroup<T>[] {
  const byKey = new Map<string, LineGroup<T>>();
  for (const r of rows) {
    const k = lineKeyOf(r);
    const g = byKey.get(k);
    if (g) g.rows.push(r); else byKey.set(k, { key: k, rows: [r] });
  }
  return [...byKey.values()];
}

const RISK_RANK: Record<string, number> = { HIGH: 3, MEDIUM: 2, LOW: 1 };
/** Mức nguy cơ cao nhất trong dòng. */
export function lineRisk(rows: readonly { risk_level?: string | null }[]): string {
  let best = "LOW";
  for (const r of rows) if ((RISK_RANK[r.risk_level ?? ""] ?? 0) > (RISK_RANK[best] ?? 0)) best = r.risk_level as string;
  return best;
}
/**
 * Tiền nguy cơ của một dòng = số LỚN NHẤT trong các phát hiện của dòng (không cộng):
 * nhiều quy tắc cùng bắt một dòng chi phí thì phần tiền có thể mất vẫn chỉ là tiền của dòng đó.
 * Không phát hiện nào có tiền → null ("cần rà soát").
 */
export function lineAmount(rows: readonly { amount_at_risk?: number | null }[]): number | null {
  let best: number | null = null;
  for (const r of rows) if (typeof r.amount_at_risk === "number" && Number.isFinite(r.amount_at_risk) && (best === null || r.amount_at_risk > best)) best = r.amount_at_risk;
  return best;
}
/** Số dòng trong file của nhóm: ưu tiên số dòng Excel trong line_id, sau đó số thứ tự đã lưu. */
export function lineRowNo(rows: readonly LineKeyFields[]): number | null {
  let best: number | null = null;
  for (const r of rows) { const n = srcRowOfLineId(r.line_id) ?? r.source_row_no ?? null; if (n !== null && (best === null || n < best)) best = n; }
  return best;
}

/** Thứ tự dòng: trong một lô theo đúng thứ tự file; ngoài lô mới nhất trước. */
export function sortLineGroups<T extends LineKeyFields & { created_at?: string | null }>(groups: LineGroup<T>[], inBatch: boolean): LineGroup<T>[] {
  const first = (g: LineGroup<T>) => g.rows.reduce((a, r) => ((r.created_at ?? "") < a ? (r.created_at ?? "") : a), g.rows[0]?.created_at ?? "");
  const day = (g: LineGroup<T>) => g.rows.reduce((a, r) => ((r.review_date ?? "") > a ? (r.review_date ?? "") : a), "");
  const rowNo = (g: LineGroup<T>) => lineRowNo(g.rows) ?? Number.MAX_SAFE_INTEGER;
  return [...groups].sort((a, b) => inBatch
    ? rowNo(a) - rowNo(b) || (first(a) < first(b) ? -1 : first(a) > first(b) ? 1 : 0) || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0)
    : (day(a) > day(b) ? -1 : day(a) < day(b) ? 1 : 0) || (first(a) > first(b) ? -1 : first(a) < first(b) ? 1 : 0) || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}
