// Nhập số liệu chỉ số hàng loạt từ Excel/CSV: mỗi dòng = một kỳ đo đang mở (Nháp / Bị trả lại).
// Hàm thuần (không chạm CSDL) để kiểm tra từng dòng trước khi ghi; việc ghi dùng đúng RPC SAVE của luồng từng kỳ đo.

export const INDICATOR_IMPORT_HEADERS = ["Mã kỳ đo", "Chỉ số / khoa", "Kỳ đo", "Tử số", "Mẫu số", "Giá trị đo", "Ghi chú"] as const;
export const MAX_INDICATOR_IMPORT_ROWS = 2000;

export type EditableMeasurement = { recordId: string; code: string };
export type ParsedIndicatorRow = {
  rowNumber: number;
  code: string;
  errors: string[];
  value: { recordId: string; numerator: number | null; denominator: number | null; raw: number | null; comment: string | null } | null;
};

const norm = (s: unknown) => String(s ?? "").replace(/\*/g, "").trim().toLowerCase();

export function parseNumberCell(cell: unknown): { ok: boolean; value: number | null } {
  if (cell === null || cell === undefined || String(cell).trim() === "") return { ok: true, value: null };
  if (typeof cell === "number") return Number.isFinite(cell) ? { ok: true, value: cell } : { ok: false, value: null };
  // Chấp nhận dấu phẩy thập phân kiểu Việt ("12,5") và bỏ ký hiệu %.
  const text = String(cell).trim().replace(/%$/, "").replace(/\s/g, "").replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(text)) return { ok: false, value: null };
  return { ok: true, value: Number(text) };
}

export function parseIndicatorRows(sheet: unknown[][], editable: Map<string, EditableMeasurement>) {
  const wanted = { code: "mã kỳ đo", num: "tử số", den: "mẫu số", raw: "giá trị đo", note: "ghi chú" };
  const headerIndex = sheet.findIndex((r) => r.some((c) => norm(c) === wanted.code));
  if (headerIndex < 0) return { missing: ["Mã kỳ đo"], results: [] as ParsedIndicatorRow[] };
  const header = sheet[headerIndex].map(norm);
  const col = (name: string) => header.indexOf(name);
  const [cCode, cNum, cDen, cRaw, cNote] = [col(wanted.code), col(wanted.num), col(wanted.den), col(wanted.raw), col(wanted.note)];
  const seen = new Set<string>();
  const results: ParsedIndicatorRow[] = [];
  for (let i = headerIndex + 1; i < sheet.length; i += 1) {
    const row = sheet[i];
    const code = String(row[cCode] ?? "").trim();
    const cells = [cNum, cDen, cRaw].map((c) => (c >= 0 ? row[c] : null));
    if (!code && cells.every((c) => c === null || String(c ?? "").trim() === "")) continue;
    const errors: string[] = [];
    const target = editable.get(code.toLowerCase());
    if (!code) errors.push("Thiếu mã kỳ đo.");
    else if (!target) errors.push("Mã kỳ đo không có trong danh sách kỳ đo đang mở của bạn (đã gửi/khóa hoặc không thuộc phạm vi).");
    else if (seen.has(code.toLowerCase())) errors.push("Mã kỳ đo bị lặp trong file.");
    seen.add(code.toLowerCase());
    const [n, d, r] = cells.map(parseNumberCell);
    if (!n.ok) errors.push("Tử số không phải số.");
    if (!d.ok) errors.push("Mẫu số không phải số.");
    if (!r.ok) errors.push("Giá trị đo không phải số.");
    if (n.value !== null && n.value < 0) errors.push("Tử số không được âm.");
    if (d.value !== null && d.value < 0) errors.push("Mẫu số không được âm.");
    if (r.value !== null && r.value < 0) errors.push("Giá trị đo không được âm.");
    if (d.value !== null && d.value === 0) errors.push("Mẫu số phải lớn hơn 0.");
    if ((n.value === null) !== (d.value === null)) errors.push("Tử số và mẫu số phải nhập cùng nhau.");
    if (n.value === null && d.value === null && r.value === null) errors.push("Chưa có số liệu nào (nhập tử số + mẫu số hoặc giá trị đo).");
    const noteCell = cNote >= 0 ? String(row[cNote] ?? "").trim() : "";
    results.push({
      rowNumber: i + 1,
      code,
      errors,
      value: errors.length || !target ? null : { recordId: target.recordId, numerator: n.value, denominator: d.value, raw: r.value, comment: noteCell || null },
    });
    if (results.length > MAX_INDICATOR_IMPORT_ROWS) break;
  }
  return { missing: [] as string[], results };
}
