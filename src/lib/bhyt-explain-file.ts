import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";

// Trả giải trình cho giám định viên BHXH trên CHÍNH file họ gửi: giữ nguyên mọi sheet, dòng, ô, định dạng;
// chỉ thêm MỘT cột ở cuối bảng ghi nội dung giải trình của dòng đó. Chạy trên trình duyệt (file có dữ liệu định danh,
// không gửi lên máy chủ). Sửa thẳng XML của sheet trong gói .xlsx nên các phần khác của file giữ nguyên nội dung.

export const EXPLAIN_COLUMN_TITLE = "Nội dung giải trình";

export type ExplainFinding = { line_id: string | null; case_ref: string | null; item_code: string | null; status?: string | null; resolution_note: string | null };
export type ExplainLine = { sheet: number; row: number; case_ref: string; item_code: string; findings: number; text: string };

/** `R<sheet>.<dòng Excel>-<vân tay>` → vị trí trên file gốc; line_id cũ/không có số dòng → null. */
export function sheetRowOfLineId(id: string | null | undefined): { sheet: number; row: number } | null {
  const m = /^R(?:(\d+)\.)?(\d+)-/.exec(id ?? "");
  return m ? { sheet: m[1] === undefined ? 0 : Number(m[1]), row: Number(m[2]) } : null;
}

/** Gom phát hiện theo dòng file gốc; nội dung = các giải trình khác nhau của dòng (đánh số khi có nhiều). */
export function explainLines(findings: ExplainFinding[]): { lines: ExplainLine[]; unmapped: number } {
  const by = new Map<string, { sheet: number; row: number; case_ref: string; item_code: string; findings: number; notes: string[] }>();
  let unmapped = 0;
  for (const f of findings) {
    const pos = sheetRowOfLineId(f.line_id);
    if (!pos) { unmapped++; continue; }
    const k = `${pos.sheet}.${pos.row}`;
    const e = by.get(k) ?? { ...pos, case_ref: String(f.case_ref ?? ""), item_code: String(f.item_code ?? ""), findings: 0, notes: [] };
    e.findings++;
    const note = String(f.resolution_note ?? "").trim();
    if (note && !e.notes.includes(note)) e.notes.push(note);
    by.set(k, e);
  }
  const lines = [...by.values()].sort((a, b) => a.sheet - b.sheet || a.row - b.row).map(({ notes, ...e }) => ({ ...e, text: notes.length > 1 ? notes.map((n, i) => `${i + 1}) ${n}`).join("; ") : notes[0] ?? "" }));
  return { lines, unmapped };
}

/** Luồng xuất toán (18/12/2026): file tải về là chính file đã nhập, thêm hai cột cuối bảng: lỗi phần mềm bắt và lựa chọn xuất toán. */
export const ERRORS_COLUMN_TITLE = "Lỗi QARICA bắt";
export const REFUND_COLUMN_TITLE = "Xuất toán";
export type RefundFileFinding = ExplainFinding & { rule_code?: string | null; refund_decision?: string | null };
export type RefundFileLine = ExplainLine & { decision: string };
const DECISION_TEXT: Record<string, string> = { AGREE: "Đồng ý xuất toán", DISAGREE: "Không đồng ý xuất toán" };

/** Gom theo dòng file gốc: `text` = các lỗi của dòng (đánh số khi nhiều), `decision` = lựa chọn của dòng (trống nếu chưa chọn). */
export function refundFileLines(findings: RefundFileFinding[], titleOf: (f: RefundFileFinding) => string): { lines: RefundFileLine[]; unmapped: number } {
  const by = new Map<string, { sheet: number; row: number; case_ref: string; item_code: string; findings: number; titles: string[]; decisions: Set<string> }>();
  let unmapped = 0;
  for (const f of findings) {
    const pos = sheetRowOfLineId(f.line_id);
    if (!pos) { unmapped++; continue; }
    const k = `${pos.sheet}.${pos.row}`;
    const e = by.get(k) ?? { ...pos, case_ref: String(f.case_ref ?? ""), item_code: String(f.item_code ?? ""), findings: 0, titles: [], decisions: new Set<string>() };
    e.findings++;
    const t = titleOf(f).trim();
    if (t && !e.titles.includes(t)) e.titles.push(t);
    e.decisions.add(f.refund_decision ?? "");
    by.set(k, e);
  }
  const lines = [...by.values()].sort((a, b) => a.sheet - b.sheet || a.row - b.row).map(({ titles, decisions, ...e }) => {
    const [only] = decisions.size === 1 ? [...decisions] : [""];
    return { ...e, text: titles.length > 1 ? titles.map((n, i) => `${i + 1}) ${n}`).join("; ") : titles[0] ?? "", decision: DECISION_TEXT[only] ?? "" };
  });
  return { lines, unmapped };
}

const norm = (v: unknown) => String(v ?? "").trim().toLowerCase();
/** Đối chiếu file anh chọn với lô: dòng phải còn đúng vị trí và có cùng mã ca (và mã dịch vụ nếu tìm thấy ô đó). */
export function checkAgainstFile<T extends ExplainLine>(lines: T[], sheets: unknown[][][]): { matched: T[]; mismatched: T[] } {
  const matched: T[] = [], mismatched: T[] = [];
  for (const l of lines) {
    const r = sheets[l.sheet]?.[l.row - 1];
    const cells = (r ?? []).map(norm);
    const caseOk = !!l.case_ref && cells.includes(norm(l.case_ref));
    (caseOk ? matched : mismatched).push(l);
  }
  return { matched, mismatched };
}

export function colLetters(n: number): string { let s = ""; for (let x = n; x > 0; x = Math.floor((x - 1) / 26)) s = String.fromCharCode(65 + ((x - 1) % 26)) + s; return s; }
export function colIndex(letters: string): number { let n = 0; for (const ch of letters.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64); return n; }
const esc = (s: string) => s.replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const attr = (attrs: string, name: string) => new RegExp(`\\s${name}="([^"]*)"`).exec(attrs)?.[1];

/** Thêm một cột vào XML của một sheet: tiêu đề ở dòng `header`, nội dung ở các dòng trong `notes`. Trả về XML mới. */
export function appendColumnToSheetXml(xml: string, header: number, notes: Map<number, string>, title = EXPLAIN_COLUMN_TITLE): string {
  const p = /<([A-Za-z_][\w.-]*:)?worksheet\b/.exec(xml)?.[1] ?? "";
  const open = new RegExp(`<${p}sheetData\\b([^>]*?)(/?)>`).exec(xml);
  if (!open) throw new Error("Sheet không có vùng dữ liệu.");
  const close = open[2] ? -1 : xml.indexOf(`</${p}sheetData>`, open.index);
  if (!open[2] && close < 0) throw new Error("Sheet không có vùng dữ liệu.");
  const bodyFrom = open.index + open[0].length;
  const body = open[2] ? "" : xml.slice(bodyFrom, close);
  const sdEnd = open[2] ? bodyFrom : close + `</${p}sheetData>`.length;
  // Cột cuối cùng đang dùng (theo địa chỉ ô); ô không ghi địa chỉ thì không xác định được vị trí an toàn.
  const cellRe = new RegExp(`<${p}c\\b([^>]*?)(?:/>|>)`, "g");
  let maxCol = 0;
  for (const m of body.matchAll(cellRe)) { const r = attr(m[1], "r"); if (!r) throw new Error("File có ô không ghi địa chỉ; mở bằng Excel, lưu lại rồi thử lại."); maxCol = Math.max(maxCol, colIndex(/^[A-Z]+/i.exec(r)![0])); }
  const col = maxCol + 1, L = colLetters(col);
  const values = new Map<number, { text: string; header: boolean }>([[header, { text: title, header: true }]]);
  for (const [row, text] of notes) if (text && row !== header) values.set(row, { text, header: false });
  const cellXml = (row: number, v: { text: string }, style?: string) => `<${p}c r="${L}${row}"${style ? ` s="${style}"` : ""} t="inlineStr"><${p}is><${p}t xml:space="preserve">${esc(v.text)}</${p}t></${p}is></${p}c>`;
  const rowRe = new RegExp(`<${p}row\\b([^>]*?)(/>|>([\\s\\S]*?)</${p}row>)`, "g");
  const seen = new Set<number>();
  const rowNo = (attrs: string, inner?: string) => Number(attr(attrs, "r") ?? /\sr="[A-Z]+(\d+)"/i.exec(inner ?? "")?.[1]);
  let newBody = body.replace(rowRe, (whole, attrs: string, _end: string, inner: string | undefined) => {
    const r = rowNo(attrs, inner);
    const v = values.get(r);
    if (!v) return whole;
    seen.add(r);
    const cells = inner ?? "";
    // Ô tiêu đề mới mượn định dạng của ô cuối dòng tiêu đề để trông như các tiêu đề khác.
    const lastStyle = v.header ? [...cells.matchAll(cellRe)].map((m) => attr(m[1], "s")).filter(Boolean).pop() : undefined;
    const a = attrs.replace(/\sspans="[^"]*"/, "");
    return `<${p}row${a}>${cells}${cellXml(r, v, lastStyle)}</${p}row>`;
  });
  // Dòng chưa có thẻ <row> (hiếm): chèn đúng thứ tự.
  const missing = [...values.keys()].filter((r) => !seen.has(r)).sort((a, b) => a - b);
  for (const r of missing) {
    const add = `<${p}row r="${r}">${cellXml(r, values.get(r)!)}</${p}row>`;
    let at = -1;
    for (const m of newBody.matchAll(rowRe)) { if (rowNo(m[1], m[3]) > r) { at = m.index!; break; } }
    newBody = at < 0 ? newBody + add : newBody.slice(0, at) + add + newBody.slice(at);
  }
  let out = xml.slice(0, open.index) + `<${p}sheetData${open[1]}>${newBody}</${p}sheetData>` + xml.slice(sdEnd);
  // Vùng dữ liệu khai báo: nới tới cột mới.
  out = out.replace(new RegExp(`(<${p}dimension\\b[^>]*\\sref=")([A-Z]+)(\\d+)(?::([A-Z]+)(\\d+))?(")`), (_w, a: string, c1: string, r1: string, c2: string | undefined, r2: string | undefined, z: string) => {
    const endCol = Math.max(col, colIndex(c2 ?? c1)), endRow = Math.max(Number(r2 ?? r1), ...values.keys());
    return `${a}${c1}${r1}:${colLetters(endCol)}${endRow}${z}`;
  });
  // Độ rộng cột mới (chỉ khi chưa có khai báo cột nào phủ vị trí này).
  const colsRe = new RegExp(`<${p}cols\\b[^>]*>([\\s\\S]*?)</${p}cols>`);
  const colDef = `<${p}col min="${col}" max="${col}" width="60" customWidth="1"/>`;
  const cols = colsRe.exec(out);
  if (cols) {
    const covered = [...cols[1].matchAll(new RegExp(`<${p}col\\b([^>]*)/?>`, "g"))].some((m) => Number(attr(m[1], "min")) <= col && col <= Number(attr(m[1], "max")));
    if (!covered) out = out.replace(colsRe, (w) => w.replace(new RegExp(`</${p}cols>$`), `${colDef}</${p}cols>`));
  } else {
    const at = out.search(new RegExp(`<${p}sheetData\\b`));
    out = out.slice(0, at) + `<${p}cols>${colDef}</${p}cols>` + out.slice(at);
  }
  return out;
}

const resolvePath = (target: string) => (target.startsWith("/") ? target.slice(1) : `xl/${target}`).replace(/\/\.\//g, "/");

/** Gói .xlsx gốc → gói mới có thêm cột giải trình ở các sheet được chỉ định (theo TÊN sheet). Các phần khác giữ nguyên. */
export function appendExplainColumn(xlsx: Uint8Array, sheets: { name: string; header: number; notes: Map<number, string> }[], title = EXPLAIN_COLUMN_TITLE): Uint8Array {
  const files = unzipSync(xlsx);
  const wb = files["xl/workbook.xml"], rels = files["xl/_rels/workbook.xml.rels"];
  if (!wb || !rels) throw new Error("Không đọc được cấu trúc file .xlsx.");
  const wbXml = strFromU8(wb), relXml = strFromU8(rels);
  const target = new Map([...relXml.matchAll(/<(?:\w+:)?Relationship\b([^>]*)\/?>/g)].map((m) => [attr(m[1], "Id") ?? "", attr(m[1], "Target") ?? ""]));
  const pathOf = new Map([...wbXml.matchAll(/<(?:\w+:)?sheet\b([^>]*)\/?>/g)].map((m) => [decodeXml(attr(m[1], "name") ?? ""), resolvePath(target.get(attr(m[1], "r:id") ?? /\s[\w]+:id="([^"]*)"/.exec(m[1])?.[1] ?? "") ?? "")]));
  const out: Record<string, Uint8Array> = { ...files };
  for (const s of sheets) {
    const path = pathOf.get(s.name);
    if (!path || !files[path]) throw new Error(`Không tìm thấy sheet "${s.name}" trong file.`);
    out[path] = strToU8(appendColumnToSheetXml(strFromU8(files[path]), s.header, s.notes, title));
  }
  return zipSync(out);
}

function decodeXml(s: string): string { return s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&apos;/g, "'").replace(/&amp;/g, "&"); }
