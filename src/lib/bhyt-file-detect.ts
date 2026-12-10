import { findLinesHeader, locateColumns, parseRuleWorkbook } from "./bhyt-review-engine";
import { parseTopicSheets } from "./bhyt-topics";

export type FileKind = "LINES" | "INSURER" | "TOPICS" | "RULES" | "UNKNOWN";
type Sheet = { sheet: string; rows: unknown[][] };

/** Sheet là bảng dòng dịch vụ xuất từ HIS: có cả cột mã ca/mã liên kết và cột mã dịch vụ. */
export function isLinesSheet(rows: unknown[][]): boolean {
  const cols = locateColumns(rows[findLinesHeader(rows)] ?? []);
  return cols.case_ref !== undefined && cols.item_code !== undefined;
}

/** Một đầu vào duy nhất: tự nhận diện file là dòng HIS, thư viện chuyên đề hay quy tắc chẩn đoán (người dùng không phải chọn loại). */
export function detectFileKind(sheets: Sheet[]): FileKind {
  if (sheets.some((s) => isLinesSheet(s.rows))) return looksLikeInsurerFlagged(sheets) ? "INSURER" : "LINES";
  const named = sheets.map((s) => ({ name: s.sheet, rows: s.rows }));
  if (parseTopicSheets(named).topics.length) return "TOPICS";
  if (parseRuleWorkbook(named).rules.length) return "RULES";
  return "UNKNOWN";
}

const GENERIC_SHEET = /^(sheet|trang|data|du lieu|dulieu|bang ke|chi tiet)?\s*\d*$/i;
/**
 * File BHXH báo lỗi có cấu trúc cột giống file dòng HIS (mã ca + mã dịch vụ), chỉ khác ở chỗ mỗi sheet là một chuyên đề/bảng và thường có
 * dòng ghi chú phía trên tiêu đề. Đây là suy đoán: giao diện luôn cho đổi cách hiểu sau khi nhận diện (không ép người dùng chọn trước).
 */
export function looksLikeInsurerFlagged(sheets: Sheet[]): boolean {
  const lines = sheets.filter((s) => isLinesSheet(s.rows));
  if (lines.length >= 3) return true;
  if (lines.length < 2) return false;
  const named = lines.filter((s) => !GENERIC_SHEET.test(s.sheet.trim())).length;
  const withNote = lines.filter((s) => findLinesHeader(s.rows) > 0).length;
  return named === lines.length && withNote > 0;
}
