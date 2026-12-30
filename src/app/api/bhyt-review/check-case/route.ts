import { NextResponse } from "next/server";
import { vnToday } from "@/lib/bhyt-review";
import { bhytApiContext } from "@/lib/bhyt-review-server";
import { evaluateReviewRows } from "@/lib/bhyt-review-evaluate";
import { buildRuleCatalog } from "@/lib/bhyt-rule-catalog";
import { withDefaultSettings } from "@/lib/bhyt-rule-defaults";
import { checkCaseRows, summarizeCheckCase, validateCheckCase, type CheckCaseInput } from "@/lib/bhyt-check-case";

export const runtime = "nodejs";
export const maxDuration = 60;

// Kiểm một ca nhập tay (Tra cứu nhanh), CHỈ ĐỌC (bhyt_review.view): dựng các dòng chi phí như file HIS rồi chạy cùng bộ máy rà soát với nạp file.
// Không ghi phát hiện, không lưu dữ liệu ca. Quy tắc đã tắt trong Cấu hình không được tính.
export async function GET(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.view");
  if (!ctx.ok) return ctx.response;
  const raw = new URL(request.url).searchParams.get("c") ?? "";
  if (raw.length > 20000) return NextResponse.json({ error: "Dữ liệu ca quá dài." }, { status: 400 });
  let input: CheckCaseInput | null = null;
  try { input = JSON.parse(raw) as CheckCaseInput; } catch { input = null; }
  const invalid = validateCheckCase(input);
  if (invalid) return NextResponse.json({ error: invalid }, { status: 400 });
  try {
    const rows = checkCaseRows(input!, vnToday());
    const run = await evaluateReviewRows(ctx, rows, () => undefined, { partialCases: null, batchId: null });
    if ("response" in run) return run.response;
    const settings = withDefaultSettings(run.ruleSettings as never);
    const off = new Set(settings.filter((s) => !s.enabled).map((s) => s.rule_code));
    const summary = summarizeCheckCase(run.ruleEvidence as never, run.drafts as never, buildRuleCatalog(), (code) => !off.has(code));
    return NextResponse.json({ ok: true, ...summary });
  } catch (e) {
    const msg = e instanceof Error && /^Không /.test(e.message) ? e.message : "Không kiểm được ca này do lỗi hệ thống; vui lòng thử lại.";
    return NextResponse.json({ error: msg }, { status: 503 });
  }
}
