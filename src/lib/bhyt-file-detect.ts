import { findLinesHeader, locateColumns, parseRuleWorkbook } from "./bhyt-review-engine";
import { parseTopicSheets } from "./bhyt-topics";
import { normHeader } from "./technique-sources";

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
/** Tên cột ghi LÝ DO/nội dung lỗi do BHXH nêu (không tính "ghi chú" trần vì file XML3 từ HIS cũng có cột GHI_CHU thường để trống). */
const REASON_HEADERS = ["ly do", "ly do tu choi", "ly do xuat toan", "ly do bhxh", "noi dung loi", "mo ta loi", "noi dung bhxh nieu", "ket luan giam dinh", "noi dung sai sot"];
/** Sheet có cột lý do BHXH và ít nhất một ô lý do có nội dung. */
export function hasReasonColumn(rows: unknown[][]): boolean {
  const h = findLinesHeader(rows);
  const idx = (rows[h] ?? []).map((c, i) => ({ i, n: normHeader(String(c ?? "")) })).filter((x) => REASON_HEADERS.some((a) => x.n === a || x.n.startsWith(a))).map((x) => x.i);
  return idx.some((i) => rows.slice(h + 1, h + 400).some((r) => String((r ?? [])[i] ?? "").trim() !== ""));
}
/** Bằng chứng file là danh sách BHXH nêu sai sót: có cột lý do/nội dung lỗi, hoặc (nhiều sheet đặt tên chuyên đề) có dòng ghi chú BHXH phía trên tiêu đề. */
export function hasInsurerEvidence(sheets: Sheet[]): boolean {
  const lines = sheets.filter((s) => isLinesSheet(s.rows));
  if (lines.some((s) => hasReasonColumn(s.rows))) return true;
  if (lines.length < 2) return false;
  const named = lines.filter((s) => !GENERIC_SHEET.test(s.sheet.trim())).length;
  const withNote = lines.filter((s) => findLinesHeader(s.rows) > 0).length;
  return named === lines.length && withNote > 0;
}
/**
 * Mặc định luôn là file dòng HIS (chạy bộ quy tắc). Chỉ hiểu là file BHXH báo lỗi khi có bằng chứng thật (cột lý do BHXH hoặc ghi chú chuyên đề);
 * số sheet hay tên sheet chung chung ("Sheet1") không đủ. Giao diện luôn cho đổi cách hiểu.
 */
export function looksLikeInsurerFlagged(sheets: Sheet[]): boolean {
  return hasInsurerEvidence(sheets);
}
