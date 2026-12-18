import { findLinesHeader, locateColumns, parseRuleWorkbook } from "./bhyt-review-engine";
import { parseTopicSheets } from "./bhyt-topics";
import { parseTopicFile } from "./bhyt-topic-file";

export type FileKind = "LINES" | "INSURER" | "TOPICS" | "RULES" | "UNKNOWN";
type Sheet = { sheet: string; rows: unknown[][] };

/** Sheet là bảng dòng dịch vụ xuất từ HIS: có cả cột mã ca/mã liên kết và cột mã dịch vụ. */
export function isLinesSheet(rows: unknown[][]): boolean {
  const cols = locateColumns(rows[findLinesHeader(rows)] ?? []);
  return cols.case_ref !== undefined && cols.item_code !== undefined;
}

/** Một đầu vào duy nhất: tự nhận diện file là dòng HIS, thư viện chuyên đề hay quy tắc chẩn đoán (người dùng không phải chọn loại). */
export function detectFileKind(sheets: Sheet[]): FileKind {
  if (sheets.some((s) => isLinesSheet(s.rows))) return "LINES"; // mọi file dòng dịch vụ đều chạy thẳng bộ quy tắc (không rẽ nhánh theo tên sheet/cột lý do)
  const named = sheets.map((s) => ({ name: s.sheet, rows: s.rows }));
  if (parseTopicSheets(named).topics.length || parseTopicFile(sheets).rows.length) return "TOPICS";
  if (parseRuleWorkbook(named).rules.length) return "RULES";
  return "UNKNOWN";
}
