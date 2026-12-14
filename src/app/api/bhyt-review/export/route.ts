import { overlapCaseSet } from "@/lib/bhyt-report";
import { NextResponse } from "next/server";
import { FINDING_SELECT, ISSUE_LABEL, RISK_LABEL, STATUS_LABEL, applyFindingFilters, vnToday } from "@/lib/bhyt-review";
import { bhytApiContext } from "@/lib/bhyt-review-server";
import { caseGuide } from "@/lib/bhyt-explain";
import { xlsxResponse } from "@/lib/xlsx-node";

const cell = (v: unknown): string | number => (typeof v === "number" && Number.isFinite(v) ? v : v === null || v === undefined ? "" : String(v));

// Tải danh sách ca theo đúng bộ lọc đang xem (.xlsx) để gửi khoa/họp giao ban. Chỉ đọc.
export async function GET(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.view");
  if (!ctx.ok) return ctx.response;
  const sp = new URL(request.url).searchParams;
  const { data: deps } = await ctx.admin.from("departments").select("id,name").eq("organization_id", ctx.organizationId);
  const deptName = new Map(((deps ?? []) as any[]).map((d) => [d.id, d.name]));
  const inBatch = /^[0-9a-f-]{36}$/i.test((sp.get("batch_id") ?? "").trim());
  const rows: (string | number)[][] = [["Dòng trong file", "Lỗi gì", "Cần làm", "Khoa", "Ngày", "Mã ca (MA_LK)", "Mã người bệnh (MA_BN)", "Mã dịch vụ", "Tên dịch vụ", "Sai lệch", "Nội dung", "Mức nguy cơ", "Tiền nguy cơ (tham khảo)", "Chồng lấn BHXH/hệ thống", "Trạng thái", "Hạn trả lời", "Ghi chú xử lý", "Nguồn file tải lên"]];
  const rawFindings: any[] = [];
  for (let from = 0; from <= 30000; from += 1000) {
    const base = applyFindingFilters(ctx.admin.from("bhyt_review_findings").select(FINDING_SELECT + ",item_name,item_code,rule_code"), ctx.organizationId, sp, vnToday(), ctx.scope);
    const { data, error } = await (inBatch ? base.order("source_row_no", { nullsFirst: false }).order("id") : base.order("department_id", { nullsFirst: false }).order("review_date").order("id")).range(from, from + 999);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    if (from === 30000 && data?.length) {
      return NextResponse.json({ error: "Danh sách vượt 30.000 ca. Hãy lọc theo khoa hoặc quý trước khi tải Excel." }, { status: 413 });
    }
    for (const f of (data ?? []) as any[]) rawFindings.push(f);
    for (const f of (data ?? []) as any[]) rows.push([f.source_row_no, caseGuide(f.rule_code, f.source_file)?.title ?? f.rule_code, caseGuide(f.rule_code, f.source_file)?.todo, deptName.get(f.department_id) ?? "Chưa gắn khoa", f.review_date, f.case_ref, f.patient_code, f.item_code, f.item_name, (ISSUE_LABEL as Record<string, string>)[f.issue_type] ?? f.issue_type, f.description, (RISK_LABEL as Record<string, string>)[f.risk_level], f.amount_at_risk, "__OV__", (STATUS_LABEL as Record<string, string>)[f.status], f.due_date, f.resolution_note, ctx.scope.all ? f.source_file : null].map(cell));
    if ((data ?? []).length < 1000) break;
  }
  {
    // Cột "Chồng lấn": ca có cả cảnh báo BHXH_* và cảnh báo khác → tiền hai phía có thể là cùng một khoản; không cộng thành xuất toán.
    const ovIdx = rows[0].indexOf("Chồng lấn BHXH/hệ thống");
    const ov = overlapCaseSet(rawFindings);
    rawFindings.forEach((f, i) => { const r = rows[i + 1]; r[ovIdx] = ov.has(String(f.case_ref ?? "").toLowerCase()) ? "Có thể chồng lấn — đối chiếu, không cộng" : "" });
  }
  return xlsxResponse(rows, `bhyt-ca-${vnToday()}.xlsx`, "Ca rà soát");
}
