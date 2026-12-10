import { NextResponse } from "next/server";
import { FINDING_SELECT, ISSUE_LABEL, RISK_LABEL, STATUS_LABEL, applyFindingFilters, vnToday } from "@/lib/bhyt-review";
import { bhytApiContext } from "@/lib/bhyt-review-server";

const cell = (v: unknown) => { let t = v === null || v === undefined ? "" : String(v); if (/^[=+\-@\t\r]/.test(t) && !/^-?\d+(\.\d+)?$/.test(t)) t = "'" + t; /* chống chèn công thức khi mở bằng Excel */ return /[",\n\r;]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };

// Tải danh sách ca theo đúng bộ lọc đang xem (CSV UTF-8, mở được bằng Excel) để gửi khoa/họp giao ban. Chỉ đọc.
export async function GET(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.view");
  if (!ctx.ok) return ctx.response;
  const sp = new URL(request.url).searchParams;
  const { data: deps } = await ctx.admin.from("departments").select("id,name").eq("organization_id", ctx.organizationId);
  const deptName = new Map(((deps ?? []) as any[]).map((d) => [d.id, d.name]));
  const rows: string[] = [["Khoa", "Ngày", "Mã ca (MA_LK)", "Mã người bệnh (MA_BN)", "Mã dịch vụ", "Tên dịch vụ", "Sai lệch", "Nội dung", "Mức nguy cơ", "Tiền nguy cơ", "Trạng thái", "Hạn trả lời", "Ghi chú xử lý", "Nguồn file tải lên"].map(cell).join(",")];
  for (let from = 0; from < 30000; from += 1000) {
    const { data, error } = await applyFindingFilters(ctx.admin.from("bhyt_review_findings").select(FINDING_SELECT + ",item_name,item_code"), ctx.organizationId, sp, vnToday(), ctx.scope).order("department_id", { nullsFirst: false }).order("review_date").order("id").range(from, from + 999);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    for (const f of (data ?? []) as any[]) rows.push([deptName.get(f.department_id) ?? "Chưa gắn khoa", f.review_date, f.case_ref, f.patient_code, f.item_code, f.item_name, (ISSUE_LABEL as Record<string, string>)[f.issue_type] ?? f.issue_type, f.description, (RISK_LABEL as Record<string, string>)[f.risk_level], f.amount_at_risk, (STATUS_LABEL as Record<string, string>)[f.status], f.due_date, f.resolution_note, f.source_file].map(cell).join(","));
    if ((data ?? []).length < 1000) break;
  }
  return new NextResponse("﻿" + rows.join("\r\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="bhyt-ca-${vnToday()}.csv"`, "Cache-Control": "no-store" } });
}
