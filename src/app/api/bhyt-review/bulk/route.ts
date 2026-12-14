import { createHash } from "node:crypto";
import { fetchAllRows } from "@/lib/bhyt-async";
import { NextResponse } from "next/server";
import { FINDING_STATUSES, NO_DEPARTMENT, applyFindingFilters, clean, isDate, validateStatusChange, validateStatusForSource, statusSourceOf, vnToday, type FindingStatus } from "@/lib/bhyt-review";
import { bhytApiContext, bhytAudit } from "@/lib/bhyt-review-server";

const MAX_ROWS = 5000;

// Thao tác hàng loạt trên đúng tập ca đang lọc (cùng bộ lọc với danh sách). Mặc định chỉ XEM TRƯỚC (dry); ghi khi dry === false.
//  SEND: gửi các ca "Mới phát hiện" có khoa về khoa, kèm hạn trả lời (ca chưa gắn khoa bị bỏ qua và được báo lại).
//  SET_STATUS: đổi trạng thái hàng loạt cùng một ghi chú (ca đã đóng không bị đụng tới).
//  ASSIGN_DEPARTMENT: gán khoa cho các ca CHƯA có khoa trong tập đang lọc (ca đã có khoa không bị đổi). Có audit kèm danh sách ca để hoàn tác.
export async function POST(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.manage");
  if (!ctx.ok) return ctx.response;
  if (!ctx.scope.all) return NextResponse.json({ error: "Cần phạm vi quản lý toàn viện." }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Nội dung không hợp lệ." }, { status: 400 });
  const action = clean(body.action);
  const dry = body.dry !== false;
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries((body.filters ?? {}) as Record<string, unknown>)) if (typeof v === "string" && v) sp.set(k, v);
  let toStatus: FindingStatus | null = null;
  let assignDept: { id: string; name: string } | null = null;
  const note = clean(body.note) || null;
  if (note && note.length > 1000) return NextResponse.json({ error: "Ghi chú tối đa 1.000 ký tự." }, { status: 400 });
  if (action === "SEND") {
    if (!isDate(body.due_date)) return NextResponse.json({ error: "Chọn hạn trả lời cho khoa." }, { status: 400 });
    if (String(body.due_date) < vnToday()) return NextResponse.json({ error: "Hạn trả lời không được ở quá khứ." }, { status: 400 });
  } else if (action === "SET_STATUS") {
    if (!(FINDING_STATUSES as readonly string[]).includes(body.status)) return NextResponse.json({ error: "Trạng thái không hợp lệ." }, { status: 400 });
    toStatus = body.status as FindingStatus;
    const problem = validateStatusChange("OPEN", toStatus, note);
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  } else if (action === "ASSIGN_DEPARTMENT") {
    const deptId = clean(body.department_id);
    if (!deptId || deptId === NO_DEPARTMENT) return NextResponse.json({ error: "Chọn khoa cần gán." }, { status: 400 });
    const { data: dept } = await ctx.admin.from("departments").select("id,name").eq("id", deptId).eq("organization_id", ctx.organizationId).eq("is_active", true).maybeSingle();
    if (!dept) return NextResponse.json({ error: "Khoa không tồn tại hoặc đã ngừng hoạt động." }, { status: 400 });
    assignDept = { id: dept.id as string, name: dept.name as string };
  } else return NextResponse.json({ error: "Thao tác không hợp lệ." }, { status: 400 });

  // Chọn đúng tập ca bị tác động.
  const ids: string[] = []; let noDept = 0, amount = 0, skippedBySource = 0;
  // Ca tự kiểm tra / BHXH gửi trước không nhận trạng thái chính thức (giải trình, xuất toán): bỏ qua thay vì ghi sai.
  const restricted = new Set<string>();
  if (action === "SET_STATUS") {
    try {
      const batches = await fetchAllRows<{ id: string; kind: string }>("nguồn ca", (from, to) =>
        ctx.admin.from("bhyt_import_batches").select("id,kind").eq("organization_id", ctx.organizationId)
          .in("kind", ["SELF_CHECK", "PRE_NOTICE"]).order("id").range(from, to));
      for (const b of batches) if (validateStatusForSource(statusSourceOf(b.kind), toStatus!)) restricted.add(b.id);
    } catch {
      return NextResponse.json({ error: "Chưa xác minh được nguồn ca." }, { status: 503 });
    }
  }
  const versions: { id: string; updated_at: string }[] = [];
  for (let from = 0; ; from += 1000) {
    let qb = applyFindingFilters(ctx.admin.from("bhyt_review_findings").select("id,department_id,amount_at_risk,status,batch_id,updated_at"), ctx.organizationId, sp, vnToday(), ctx.scope);
    qb = action === "SEND" ? qb.eq("status", "OPEN") : qb.neq("status", "CLOSED");
    if (action === "ASSIGN_DEPARTMENT") qb = qb.is("department_id", null);
    const { data, error } = await qb.order("id").range(from, from + 999);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    for (const r of (data ?? []) as any[]) {
      if (action === "SEND" && !r.department_id) { noDept++; continue; }
      if (action === "SET_STATUS" && r.batch_id && restricted.has(r.batch_id)) { skippedBySource++; continue; }
      if (action === "SET_STATUS" && r.status === toStatus && !note) continue;
      versions.push({ id: r.id, updated_at: r.updated_at });
      ids.push(r.id); amount += r.amount_at_risk ?? 0;
    }
    if (ids.length > MAX_ROWS || (data ?? []).length < 1000) break;
  }
  if (ids.length > MAX_ROWS) return NextResponse.json({ error: `Quá ${MAX_ROWS} ca một lần: thu hẹp bộ lọc (theo khoa/quý) rồi làm lại.` }, { status: 400 });
  const patch = action === "ASSIGN_DEPARTMENT" ? { department_id: assignDept!.id } :
    action === "SEND" ? { due_date: body.due_date } :
      { status: toStatus, resolution_note: note, ...(toStatus === "EXPLAINED" || toStatus === "CORRECTED" || toStatus === "REJECTED" ? { outcome_status: toStatus } : {}) };
  sp.sort();
  const preview = createHash("sha256").update(JSON.stringify([
    ctx.organizationId, ctx.user.id, action, sp.toString(), patch, versions, amount,
  ])).digest("hex");
  if (dry) return NextResponse.json({ ok: true, dry: true, preview, affected: ids.length, amount, skipped_no_department: noDept, skipped_by_source: skippedBySource });
  const changed = () => NextResponse.json({ error: "Danh sách hoặc nội dung đã thay đổi. Vui lòng xem trước lại." }, { status: 409 });
  if (body.preview !== preview) return changed();
  if (!ids.length) return NextResponse.json({ ok: true, dry: false, affected: 0, amount: 0, skipped_no_department: noDept, skipped_by_source: skippedBySource });
  const { error } = await ctx.admin.rpc("bhyt_bulk_apply", {
    p_organization_id: ctx.organizationId, p_actor: ctx.user.id, p_action: action, p_rows: versions, p_patch: patch,
  });
  if (error?.code === "P0002") return changed();
  if (error) return NextResponse.json({ error: "Không lưu được thao tác hàng loạt. Kiểm tra cấu hình và migration BHYT." }, { status: 503 });
  await bhytAudit(ctx.admin, ctx.user.id, ctx.organizationId, action === "SEND" ? "BHYT_REVIEW_BULK_SEND" : action === "ASSIGN_DEPARTMENT" ? "BHYT_REVIEW_BULK_ASSIGN_DEPT" : "BHYT_REVIEW_BULK_STATUS", { filters: Object.fromEntries(sp) }, { ...patch, ...(assignDept ? { department_name: assignDept.name, previous_department_id: null } : {}), affected: ids.length, finding_ids: ids }, action === "SEND" ? "Gửi ca về khoa kèm hạn trả lời (hàng loạt)." : action === "ASSIGN_DEPARTMENT" ? "Gán khoa cho ca chưa có khoa (hàng loạt)." : "Đổi trạng thái hàng loạt.");
  return NextResponse.json({ ok: true, dry: false, affected: ids.length, amount, skipped_no_department: noDept, skipped_by_source: skippedBySource });
}
