import { NextResponse } from "next/server";
import { applyFindingFilters, vnToday } from "@/lib/bhyt-review";
import { bhytApiContext } from "@/lib/bhyt-review-server";
import { fetchAllRows } from "@/lib/bhyt-async";

// Nội dung giải trình theo từng dòng của MỘT lô (file BHXH gửi) để trình duyệt ghi vào cột cuối của chính file đó. Chỉ đọc;
// không trả dữ liệu định danh người bệnh. Người xem theo khoa chỉ nhận ca đã gửi về khoa mình (cùng phạm vi với sổ rà soát).
export async function GET(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.view");
  if (!ctx.ok) return ctx.response;
  const batchId = (new URL(request.url).searchParams.get("batch_id") ?? "").trim();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(batchId)) return NextResponse.json({ error: "Chọn một lô (file) trước." }, { status: 400 });
  const { data: batch, error: batchError } = await ctx.admin.from("bhyt_import_batches").select("id,label,source_file").eq("id", batchId).eq("organization_id", ctx.organizationId).maybeSingle();
  if (batchError) return NextResponse.json({ error: "Không tải được lô." }, { status: 503 });
  if (!batch) return NextResponse.json({ error: "Không tìm thấy lô." }, { status: 404 });
  const sp = new URLSearchParams({ batch_id: batchId });
  try {
    // Lựa chọn xuất toán (refund_decision) chỉ có sau migration 20261218000001; chưa có → bỏ cột đó (cột "Xuất toán" để trống).
    const load = (cols: string) => fetchAllRows<any>("nội dung giải trình của lô", (x, y) => applyFindingFilters(ctx.admin.from("bhyt_review_findings").select(cols), ctx.organizationId, sp, vnToday(), ctx.scope).order("id").range(x, y));
    let findings: any[];
    try { findings = await load("id,line_id,case_ref,item_code,status,resolution_note,rule_code,source_file,refund_decision"); } catch { findings = await load("id,line_id,case_ref,item_code,status,resolution_note,rule_code,source_file"); }
    return NextResponse.json({ batch: { id: batch.id, label: batch.label, source_file: ctx.scope.all ? batch.source_file : null }, findings: findings.map((f) => ({ line_id: f.line_id, case_ref: f.case_ref, item_code: f.item_code, status: f.status, resolution_note: f.resolution_note, rule_code: f.rule_code ?? null, source_file: f.source_file ?? null, refund_decision: f.refund_decision ?? null })) });
  } catch {
    return NextResponse.json({ error: "Không tải được nội dung giải trình." }, { status: 503 });
  }
}
