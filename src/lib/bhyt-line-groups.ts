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
/** Vị trí của dòng trong file gốc: `sheet` = thứ tự sheet (0 = sheet đầu) khi line_id có ghi sheet; `known` = vị trí lấy từ line_id. */
export type LinePos = { sheet: number; row: number; known: boolean };

/** line_id `R<sheet>.<dòng>-…` → { sheet, row }; dạng cũ `R<dòng>-…` → sheet 0. */
export function srcPosOfLineId(lineId: string | null | undefined): { sheet: number; row: number } | null {
  const m = /^R(?:(\d+)\.)?(\d+)-/.exec(lineId ?? "");
  if (!m) return null;
  const sheet = m[1] === undefined ? 0 : Number(m[1]), row = Number(m[2]);
  return Number.isSafeInteger(sheet) && sheet >= 0 && Number.isSafeInteger(row) && row > 0 ? { sheet, row } : null;
}

/** Vị trí nhỏ nhất (theo sheet rồi dòng) của nhóm: ưu tiên line_id, sau đó số thứ tự đã lưu. */
export function linePos(rows: readonly LineKeyFields[]): LinePos | null {
  let best: LinePos | null = null;
  for (const r of rows) {
    const p = srcPosOfLineId(r.line_id);
    const cand: LinePos | null = p ? { ...p, known: true } : typeof r.source_row_no === "number" && r.source_row_no > 0 ? { sheet: 0, row: r.source_row_no, known: false } : null;
    if (cand && (!best || cand.sheet < best.sheet || (cand.sheet === best.sheet && cand.row < best.row))) best = cand;
  }
  return best;
}

/** Số dòng trong file của nhóm: ưu tiên số dòng Excel trong line_id, sau đó số thứ tự đã lưu. */
export function lineRowNo(rows: readonly LineKeyFields[]): number | null {
  return linePos(rows)?.row ?? null;
}

/**
 * Nhãn vị trí cho người đọc: file nhiều sheet → "<tên sheet> – dòng N" (để tìm đúng dòng trong file BHXH gửi);
 * file một sheet hoặc không biết tên sheet → "dòng N". Không có vị trí → "".
 */
export function linePosLabel(pos: LinePos | null, sheetNames?: readonly string[] | null): string {
  if (!pos) return "";
  if (pos.known && sheetNames && sheetNames.length > 1) return `${String(sheetNames[pos.sheet] ?? "").trim() || `Sheet ${pos.sheet + 1}`} – dòng ${pos.row}`;
  return `dòng ${pos.row}`;
}

/** Ô "Dòng trong file" khi xuất Excel: file một sheet giữ số (lọc/sắp được trong Excel), nhiều sheet ghi kèm tên sheet. */
export function linePosCell(pos: LinePos | null, sheetNames?: readonly string[] | null): string | number | null {
  if (!pos) return null;
  return pos.known && sheetNames && sheetNames.length > 1 ? linePosLabel(pos, sheetNames) : pos.row;
}

/** So sánh vị trí: theo sheet rồi dòng; không có vị trí xếp cuối. */
export function comparePos(a: LinePos | null, b: LinePos | null): number {
  if (!a || !b) return a ? -1 : b ? 1 : 0;
  return a.sheet - b.sheet || a.row - b.row;
}

/**
 * Thứ tự dòng trên sổ: luôn theo đúng thứ tự file gốc (sheet rồi dòng), vì giải trình làm trên chính file BHXH gửi.
 * Nhiều lô cùng hiện (không lọc theo lô): lô nhập sau đứng trước, trong mỗi lô vẫn theo thứ tự file.
 * Ghi nhận tay (không thuộc lô) xếp sau các lô, mới nhất trước.
 * `inBatch` giữ cho tương thích (đang xem một lô): khi đó mọi dòng cùng một lô nên kết quả như nhau.
 */
export function sortLineGroups<T extends LineKeyFields & { created_at?: string | null }>(groups: LineGroup<T>[], inBatch: boolean): LineGroup<T>[] {
  void inBatch;
  const first = (g: LineGroup<T>) => g.rows.reduce((a, r) => ((r.created_at ?? "") < a ? (r.created_at ?? "") : a), g.rows[0]?.created_at ?? "");
  const day = (g: LineGroup<T>) => g.rows.reduce((a, r) => ((r.review_date ?? "") > a ? (r.review_date ?? "") : a), "");
  const batchOf = (g: LineGroup<T>) => g.rows.find((r) => r.batch_id)?.batch_id ?? "";
  // Thời điểm nhập của lô = bản ghi sớm nhất của lô trong tập đang xem.
  const batchStart = new Map<string, string>();
  for (const g of groups) { const b = batchOf(g); if (!b) continue; const t = first(g); const cur = batchStart.get(b); if (cur === undefined || t < cur) batchStart.set(b, t); }
  const cmpStr = (x: string, y: string) => (x < y ? -1 : x > y ? 1 : 0);
  return [...groups].sort((a, b) => {
    const ba = batchOf(a), bb = batchOf(b);
    if (ba && bb) {
      if (ba !== bb) return cmpStr(batchStart.get(bb) ?? "", batchStart.get(ba) ?? "") || cmpStr(ba, bb);
      return comparePos(linePos(a.rows), linePos(b.rows)) || cmpStr(first(a), first(b)) || cmpStr(a.key, b.key);
    }
    if (ba || bb) return ba ? -1 : 1;
    return cmpStr(day(b), day(a)) || cmpStr(first(b), first(a)) || cmpStr(a.key, b.key);
  });
}
