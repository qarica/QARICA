import { NextResponse } from "next/server";
import { FINDING_STATUSES, applyFindingFilters, clean, isDate, validateStatusChange, vnToday, type FindingStatus } from "@/lib/bhyt-review";
import { bhytApiContext, bhytAudit } from "@/lib/bhyt-review-server";

const MAX_ROWS = 5000;

// Thao tác hàng loạt trên đúng tập ca đang lọc (cùng bộ lọc với danh sách). Mặc định chỉ XEM TRƯỚC (dry); ghi khi dry === false.
//  SEND: gửi các ca "Mới phát hiện" có khoa về khoa, kèm hạn trả lời (ca chưa gắn khoa bị bỏ qua và được báo lại).
//  SET_STATUS: đổi trạng thái hàng loạt cùng một ghi chú (ca đã đóng không bị đụng tới).
export async function POST(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.manage");
  if (!ctx.ok) return ctx.response;
  const body = await request.json().catch(() => ({}));
  const action = clean(body.action);
  const dry = body.dry !== false;
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries((body.filters ?? {}) as Record<string, unknown>)) if (typeof v === "string" && v) sp.set(k, v);
  let toStatus: FindingStatus | null = null;
  const note = clean(body.note).slice(0, 1000) || null;
  if (action === "SEND") {
    if (!isDate(body.due_date)) return NextResponse.json({ error: "Chọn hạn trả lời cho khoa." }, { status: 400 });
    if (String(body.due_date) < vnToday()) return NextResponse.json({ error: "Hạn trả lời không được ở quá khứ." }, { status: 400 });
  } else if (action === "SET_STATUS") {
    if (!(FINDING_STATUSES as readonly string[]).includes(body.status)) return NextResponse.json({ error: "Trạng thái không hợp lệ." }, { status: 400 });
    toStatus = body.status as FindingStatus;
    const problem = validateStatusChange("OPEN", toStatus, note);
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  } else return NextResponse.json({ error: "Thao tác không hợp lệ." }, { status: 400 });

  // Chọn đúng tập ca bị tác động.
  const ids: string[] = []; let noDept = 0, amount = 0;
  for (let from = 0; from <= MAX_ROWS; from += 1000) {
    let qb = applyFindingFilters(ctx.admin.from("bhyt_review_findings").select("id,department_id,amount_at_risk,status"), ctx.organizationId, sp, vnToday(), ctx.scope);
    qb = action === "SEND" ? qb.eq("status", "OPEN") : qb.neq("status", "CLOSED");
    const { data, error } = await qb.order("id").range(from, from + 999);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    for (const r of (data ?? []) as any[]) {
      if (action === "SEND" && !r.department_id) { noDept++; continue; }
      if (action === "SET_STATUS" && r.status === toStatus && !note) continue;
      ids.push(r.id); amount += r.amount_at_risk ?? 0;
    }
    if ((data ?? []).length < 1000) break;
  }
  if (ids.length > MAX_ROWS) return NextResponse.json({ error: `Quá ${MAX_ROWS} ca một lần: thu hẹp bộ lọc (theo khoa/quý) rồi làm lại.` }, { status: 400 });
  if (dry) return NextResponse.json({ ok: true, dry: true, affected: ids.length, amount, skipped_no_department: noDept });
  if (!ids.length) return NextResponse.json({ ok: true, dry: false, affected: 0, amount: 0, skipped_no_department: noDept });

  const now = new Date().toISOString();
  const patch = action === "SEND" ? { sent_at: now, sent_by: ctx.user.id, due_date: body.due_date } : { status: toStatus, resolution_note: note, ...(toStatus === "EXPLAINED" || toStatus === "CORRECTED" || toStatus === "REJECTED" ? { outcome_status: toStatus } : {}) };
  for (let i = 0; i < ids.length; i += 200) {
    const { error } = await ctx.admin.from("bhyt_review_findings").update({ ...patch, updated_by: ctx.user.id, updated_at: now }).eq("organization_id", ctx.organizationId).neq("status", "CLOSED").in("id", ids.slice(i, i + 200));
    if (error) return NextResponse.json({ error: error.message, done: i }, { status: 400 });
  }
  await bhytAudit(ctx.admin, ctx.user.id, ctx.organizationId, action === "SEND" ? "BHYT_REVIEW_BULK_SEND" : "BHYT_REVIEW_BULK_STATUS", { filters: Object.fromEntries(sp) }, { ...patch, affected: ids.length, finding_ids: ids }, action === "SEND" ? "Gửi ca về khoa kèm hạn trả lời (hàng loạt)." : "Đổi trạng thái hàng loạt.");
  return NextResponse.json({ ok: true, dry: false, affected: ids.length, amount, skipped_no_department: noDept });
}
