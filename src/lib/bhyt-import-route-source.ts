import { readFileSync } from "node:fs";
import path from "node:path";

// Chỉ dùng trong kiểm tra tĩnh: mã nạp file (route import) gọi bộ máy rà soát dùng chung ở bhyt-review-evaluate.ts.
// Ghép lại đúng thứ tự như một khối (thân evaluateReviewRows đặt vào chỗ lời gọi) để các kiểm tra đọc mã nguồn vẫn thấy toàn bộ luồng nạp file.
export function importRouteSource(): string {
  const root = process.cwd();
  const route = readFileSync(path.join(root, "src/app/api/bhyt-review/import/route.ts"), "utf8");
  const lib = readFileSync(path.join(root, "src/lib/bhyt-review-evaluate.ts"), "utf8");
  const start = lib.indexOf("export async function evaluateReviewRows");
  const bodyStart = lib.indexOf("\n", lib.indexOf("{\n", start)) + 1;
  const bodyEnd = lib.lastIndexOf("\n}");
  const body = lib.slice(bodyStart, bodyEnd);
  const call = route.indexOf("  const evaluated = await evaluateReviewRows(");
  if (call < 0) return `${route}\n${lib}`;
  const callEnd = route.indexOf("\n", route.indexOf("const { lines, drafts, summary", call));
  return `${lib.slice(0, start)}\n${route.slice(0, call)}${body}\n${route.slice(callEnd + 1)}`;
}
