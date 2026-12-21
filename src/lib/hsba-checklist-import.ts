// One workbook sheet = one checklist, all rows in source order. No clinical records.
export type ImportCriterion = { group: string; content: string; category: string | null };
export const IMPORT_HEADERS = ["Nhóm tiêu chí", "Nội dung tiêu chí", "Phân loại phụ"];
export const MAX_IMPORT_ROWS = 500;
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").toLowerCase().trim();
const val = (v: unknown) => typeof v === "string" ? v.trim() : v == null ? "" : String(v).trim();

export function validateImportCriteria(input: unknown): ImportCriterion[] {
  if (!Array.isArray(input) || !input.length || input.length > MAX_IMPORT_ROWS) throw new Error("Cần từ 1 đến 500 tiêu chí.");
  const seen = new Set<string>();
  return input.map((row, i) => {
    if (!row || typeof row !== "object") throw new Error("Tiêu chí không hợp lệ.");
    const { group, content, category } = row;
    if (typeof group !== "string" || typeof content !== "string" || (category != null && typeof category !== "string")) throw new Error(`Tiêu chí ${i + 1}: nội dung phải là văn bản.`);
    const g = group.trim(), c = content.trim(), cat = category?.trim() || null;
    if (!g || g.length > 200 || !c || c.length > 500 || (cat && cat.length > 200)) throw new Error(`Tiêu chí ${i + 1}: thiếu nhóm/nội dung hoặc vượt giới hạn (nhóm 200, nội dung 500, phân loại 200 ký tự).`);
    const key = JSON.stringify([g.toLocaleLowerCase("vi"), c.toLocaleLowerCase("vi"), cat?.toLocaleLowerCase("vi")]);
    if (seen.has(key)) throw new Error(`Tiêu chí ${i + 1}: trùng tiêu chí trước đó.`);
    seen.add(key);
    return { group: g, content: c, category: cat };
  });
}
export function parseChecklistSheet(rows: unknown[][]): ImportCriterion[] {
  const header = (rows[0] ?? []).map(v => norm(val(v)));
  const expected = IMPORT_HEADERS.map(norm);
  if (header.length !== 3 || !expected.every((h,i) => header[i] === h)) throw new Error("Tiêu đề phải đúng 3 cột theo file mẫu: Nhóm tiêu chí, Nội dung tiêu chí, Phân loại phụ.");
  const parsed: ImportCriterion[] = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i] ?? [];
    if (!row.some(c => val(c))) continue;
    if (row.slice(3).some(c => val(c))) throw new Error(`Dòng Excel ${i+1}: có dữ liệu ngoài 3 cột cho phép.`);
    if (typeof row[0] !== "string" || typeof row[1] !== "string" || (row[2] != null && typeof row[2] !== "string")) throw new Error(`Dòng Excel ${i+1}: nhập văn bản; định dạng cột là Text.`);
    parsed.push({group:val(row[0]),content:val(row[1]),category:val(row[2])||null});
  }
  return validateImportCriteria(parsed);
}
