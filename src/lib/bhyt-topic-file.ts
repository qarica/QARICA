import { normHeader } from "./technique-sources";

// Thư viện chuyên đề theo file (18/12/2026): mỗi sheet có cột "Tên chuyên đề…" là một bảng chuyên đề; giữ nguyên
// tên sheet, thứ tự dòng và mọi cột (tiêu đề + nội dung) để tab Chuyên đề hiện đúng như file. Hàm thuần.

export type TopicFileColumn = { h: string; v: string };
export type TopicFileRow = {
  sheet_name: string; sort_order: number; code: string | null; group_name: string | null; name: string;
  legal_basis: string | null; payment_basis: string | null; audit_rule: string | null; source_ref: string | null;
  file_columns: TopicFileColumn[];
};

export const TOPIC_FILE_MAX_ROWS = 2000;
export const TOPIC_FILE_MAX_COLS = 40;
const MAX_CELL = 4000;

const text = (v: unknown) => {
  if (v === null || v === undefined) return "";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  return String(v).replace(/\u00a0/g, " ").trim();
};
const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n) : s);
const orNull = (s: string, n: number) => (s ? clip(s, n) : null);

/** Dòng tiêu đề: trong 5 dòng đầu, dòng có ô bắt đầu bằng "Tên chuyên đề". */
function headerIndex(rows: unknown[][]): number {
  for (let i = 0; i < Math.min(5, rows.length); i++) if ((rows[i] ?? []).some((c) => normHeader(text(c)).startsWith("ten chuyen de"))) return i;
  return -1;
}

function firstCol(norm: string[], prefixes: string[]): number {
  for (const p of prefixes) { const i = norm.findIndex((n) => n.startsWith(p)); if (i >= 0) return i; }
  return -1;
}

/** Đọc các sheet chuyên đề của file; sheet không có cột "Tên chuyên đề" (tổng quan, danh mục văn bản) bỏ qua. */
export function parseTopicFile(sheets: { sheet: string; rows: unknown[][] }[]): { rows: TopicFileRow[]; sheets: { sheet_name: string; count: number }[] } {
  const out: TopicFileRow[] = []; const counts: { sheet_name: string; count: number }[] = [];
  for (const s of sheets) {
    const hi = headerIndex(s.rows);
    if (hi < 0) continue;
    const header = (s.rows[hi] ?? []).map(text);
    let width = header.length; while (width > 0 && !header[width - 1]) width--;
    width = Math.min(width, TOPIC_FILE_MAX_COLS);
    const norm = header.slice(0, width).map((h) => normHeader(h));
    const at = {
      name: firstCol(norm, ["ten chuyen de"]), code: firstCol(norm, ["ma chuyen de"]), group: firstCol(norm, ["nhom"]),
      legal: firstCol(norm, ["can cu phap ly", "co so phap ly", "can cu"]), payment: firstCol(norm, ["noi dung quy dinh", "co so thanh toan"]),
      rule: firstCol(norm, ["dau hieu sai sot", "quy tac giam dinh", "hoat chat"]), source: firstCol(norm, ["nguon tai lieu", "nguon"]),
    };
    const sheetName = clip(text(s.sheet), 120) || `Sheet ${counts.length + 1}`;
    let n = 0;
    for (const r of s.rows.slice(hi + 1)) {
      const cells = Array.from({ length: width }, (_, i) => clip(text(r?.[i]), MAX_CELL));
      const name = cells[at.name] ?? "";
      if (!name) continue; // dòng trống / dòng ghi chú không có tên chuyên đề
      const get = (i: number, max: number) => (i >= 0 ? orNull(cells[i] ?? "", max) : null);
      out.push({
        sheet_name: sheetName, sort_order: out.length + 1, name: clip(name, 500),
        code: get(at.code, 40), group_name: get(at.group, 80), legal_basis: get(at.legal, 4000), payment_basis: get(at.payment, 4000),
        audit_rule: get(at.rule, 4000), source_ref: get(at.source, 200),
        file_columns: cells.map((v, i) => ({ h: header[i] || `Cột ${i + 1}`, v })),
      });
      n++;
      if (out.length >= TOPIC_FILE_MAX_ROWS) break;
    }
    if (n) counts.push({ sheet_name: sheetName, count: n });
    if (out.length >= TOPIC_FILE_MAX_ROWS) break;
  }
  return { rows: out, sheets: counts };
}

/** Khóa dòng trong bảng: theo lần nạp + thứ tự (lần nạp mới thêm trước rồi mới xóa bản cũ, không có lúc thư viện trống). */
export const topicFileKey = (stamp: string, order: number) => `file|${stamp}|${String(order).padStart(5, "0")}`;
