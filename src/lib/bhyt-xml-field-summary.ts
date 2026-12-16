import { supplemental, type inspectSheet } from "./bhyt-supplemental";

/**
 * Tổng hợp KẾT QUẢ kiểm tra trường XML (128 trường, XML0–XML15) theo từng lô để lưu cùng báo cáo phạm vi (`run_report`, không cần migration mới).
 * CHỈ chứa số đếm theo (bảng, trường): không có giá trị ô, họ tên, CCCD, mã BHXH, tên sheet hay số dòng cụ thể.
 * Kiểm tra vẫn chạy ở trình duyệt vì các bảng XML này chứa dữ liệu định danh; máy chủ chỉ nhận số đếm và tự làm sạch lại theo danh sách trường hợp lệ.
 */
export type XmlFieldCount = { key: string; present: boolean; ok: number; blank: number; length: number; date: number; number: number };
export type XmlTableSummary = { id: string; rows: number; reversed: number; fields: XmlFieldCount[] };
export type XmlFieldSummary = { version: 1; tables: XmlTableSummary[]; totals: { tables: number; fields_present: number; fields_expected: number; fields_with_errors: number; rows: number } };

const ZERO = { ok: 0, blank: 0, length: 0, date: 0, number: 0 };
const FIELD_STATUS = ["ok", "blank", "length", "date", "number"] as const;

function totalsOf(tables: XmlTableSummary[]): XmlFieldSummary["totals"] {
  return {
    tables: tables.length,
    fields_expected: tables.reduce((n, t) => n + t.fields.length, 0),
    fields_present: tables.reduce((n, t) => n + t.fields.filter((f) => f.present).length, 0),
    fields_with_errors: tables.reduce((n, t) => n + t.fields.filter((f) => f.length + f.date + f.number > 0).length, 0),
    rows: tables.reduce((n, t) => n + t.rows, 0),
  };
}

/** Gộp kết quả `inspectSheet` của mọi sheet XML trong file; nhiều sheet cùng bảng thì cộng dồn số đếm. */
export function summarizeXmlInspection(reports: (ReturnType<typeof inspectSheet> | null | undefined)[]): XmlFieldSummary | null {
  const byTable = new Map<string, XmlTableSummary>();
  for (const r of reports) {
    if (!r) continue;
    const t = byTable.get(r.id) ?? { id: r.id, rows: 0, reversed: 0, fields: supplemental[r.id].map((key) => ({ key, present: false, ...ZERO })) };
    t.rows += r.count; t.reversed += r.reversed.count;
    for (const f of r.fields) {
      const c = t.fields.find((x) => x.key === f.key);
      if (!c || f.index < 0 || f.duplicate) continue;
      c.present = true;
      for (const s of FIELD_STATUS) c[s] += f[s];
    }
    byTable.set(r.id, t);
  }
  if (!byTable.size) return null;
  const tables = [...byTable.values()].sort((a, b) => Number(a.id.slice(3)) - Number(b.id.slice(3)));
  return { version: 1, tables, totals: totalsOf(tables) };
}

const nat = (v: unknown) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n >= 0 && n <= 1e9 ? n : 0; };
/** Máy chủ làm sạch lại dữ liệu từ trình duyệt: chỉ giữ bảng/trường nằm trong danh sách hợp lệ, số đếm là số nguyên không âm; tổng được tính lại. */
export function sanitizeXmlFieldSummary(raw: unknown): XmlFieldSummary | null {
  const src = raw as { tables?: unknown } | null;
  if (!src || !Array.isArray(src.tables)) return null;
  const tables: XmlTableSummary[] = [];
  for (const t of src.tables.slice(0, 40) as Record<string, unknown>[]) {
    const id = String(t?.id ?? "");
    if (!Object.hasOwn(supplemental, id) || tables.some((x) => x.id === id)) continue;
    const given = Array.isArray(t.fields) ? (t.fields as Record<string, unknown>[]) : [];
    const fields: XmlFieldCount[] = supplemental[id].map((key) => {
      const g = given.find((f) => f?.key === key);
      return { key, present: g?.present === true, ok: nat(g?.ok), blank: nat(g?.blank), length: nat(g?.length), date: nat(g?.date), number: nat(g?.number) };
    });
    tables.push({ id, rows: nat(t.rows), reversed: nat(t.reversed), fields });
  }
  return tables.length ? { version: 1, tables, totals: totalsOf(tables) } : null;
}
