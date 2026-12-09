// Chuyển các nguồn dữ liệu sẵn có (CSV, bảng HTML, mảng dòng) thành dòng/ô chuẩn để ghi file .xlsx THẬT.
// Quy ước chung toàn hệ thống: mọi nút "Xuất Excel" đều trả .xlsx (không .xls/.csv). File này thuần hàm, không import "@/...".
export type XlsxCell = string | number;
export type XlsxRows = XlsxCell[][];

/** Số nguyên/thập phân thường → ô SỐ (Excel cộng/lọc được); mã có số 0 đầu (01, 007) giữ nguyên chữ. */
export function toCell(value: unknown): XlsxCell {
  if (typeof value === "number") return Number.isFinite(value) ? value : "";
  const s = String(value ?? "");
  return /^-?(0|[1-9]\d{0,14})(\.\d{1,6})?$/.test(s) ? Number(s) : s;
}

/** CSV (RFC 4180, có thể có BOM) → dòng. */
// keepText: giữ nguyên mọi ô là chuỗi. Bắt buộc khi cột là MÃ (vd "1.10" không được thành số 1.1 làm gộp nhầm với mã "1.1").
export function csvToRows(csv: string, keepText = false, delimiter = ","): XlsxRows {
  const text = csv.replace(/^﻿/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); cell = ""; rows.push(row); row = [];
    } else cell += ch;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  const kept = rows.filter((r) => r.some((c) => c !== ""));
  return keepText ? kept : kept.map((r) => r.map(toCell));
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
function decode(s: string): string {
  return s.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "")
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e: string) => {
      if (e[0] === "#") { const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return Number.isFinite(n) ? String.fromCodePoint(n) : m; }
      return ENTITIES[e.toLowerCase()] ?? m;
    }).trim();
}

/** Mọi dòng <tr> của mọi <table> trong HTML → dòng (dòng trống giữa các bảng). */
export function htmlToRows(html: string): XlsxRows {
  const out: XlsxRows = [];
  for (const table of html.match(/<table[\s\S]*?<\/table>/gi) || []) {
    if (out.length) out.push([]);
    for (const tr of table.match(/<tr[\s\S]*?<\/tr>/gi) || []) {
      const cells = (tr.match(/<t[dh][\s\S]*?<\/t[dh]>/gi) || []).map((c) => toCell(decode(c)));
      if (cells.length) out.push(cells);
    }
  }
  return out;
}

/** Đổi đuôi tên file về .xlsx (nhận cả tên không đuôi). */
export function toXlsxName(name: string): string {
  return name.replace(/\.(csv|xls|xlsx)$/i, "") + ".xlsx";
}

export const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** Dữ liệu dạng write-excel-file (dòng đầu đậm nếu `header`). Ô trống ở cuối dòng được bù cho đủ cột. */
export function buildSheet(rows: XlsxRows, sheetName: string, header = true) {
  const width = Math.max(1, ...rows.map((r) => r.length));
  const widths = Array.from({ length: width }, (_, c) => Math.min(60, Math.max(10, ...rows.slice(0, 200).map((r) => String(r[c] ?? "").split("\n")[0].length + 2))));
  return {
    sheet: sheetName.slice(0, 31).replace(/[\\/?*[\]:]/g, "-") || "Sheet1",
    data: rows.map((r, i) => Array.from({ length: width }, (_, c) => {
      const v = r[c];
      const base = typeof v === "number" ? { value: v, type: Number } : { value: String(v ?? ""), wrap: true };
      return header && i === 0 ? { ...base, fontWeight: "bold" as const, backgroundColor: "#E5E7EB" } : base;
    })),
    columns: widths.map((w) => ({ width: w })),
    stickyRowsCount: header ? 1 : 0,
  };
}
