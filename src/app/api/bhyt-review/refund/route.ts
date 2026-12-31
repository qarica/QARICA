import { NextResponse } from "next/server";
import { fetchAllRows } from "@/lib/bhyt-async";
import { clean } from "@/lib/bhyt-review";
import { bhytApiContext, bhytAudit } from "@/lib/bhyt-review-server";
import { groupByLine, lineKeyOf } from "@/lib/bhyt-line-groups";
import { approveBlocker, decideBlocker, isDataWarning, isRefundDecision, refundRows, refundSummary, type RefundRow } from "@/lib/bhyt-refund";
import { cleanFinalLines, matchFinalFile, refundByOwner, REFUND_OWNER_KINDS, type OwnerRow } from "@/lib/bhyt-refund-final";

// Luồng xuất toán: chọn Đồng ý / Không đồng ý xuất toán cho từng DÒNG file gốc, duyệt cả lô (chốt tiền), mở lại lô.
//  DECIDE        { batch_id, finding_ids, decision: AGREE | DISAGREE | null } — áp cho CẢ dòng chứa các phát hiện đó (mọi quy tắc trên dòng).
//  DECIDE_REST   { batch_id, decision, dry } — chọn cho mọi dòng CHƯA chọn của lô (mặc định chỉ đếm; ghi khi dry === false).
//  APPROVE       { batch_id } — duyệt lô khi mọi dòng đã chọn: khóa lô, chốt tiền xuất toán = tổng tiền dòng Đồng ý.
//  REOPEN        { batch_id } — mở lại lô đã duyệt để chỉnh (bỏ số đã chốt; lựa chọn trên dòng giữ nguyên).
//  APPLY_FINAL   { batch_id, lines, dry } — nạp file chốt BHXH: dòng còn trong file = Đồng ý (tiền theo file chốt nếu có), dòng không còn = Không đồng ý;
//                trả về các dòng file không khớp. Mặc định chỉ đếm; ghi khi dry === false. Nhật ký giữ lựa chọn và tiền cũ của từng dòng đổi.
//  OWNERS        { batch_id } — chỉ đọc: tiền xuất toán (dòng Đồng ý) cộng theo khoa, bác sĩ chỉ định, người thực hiện.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NEEDS_DB = "Cần cập nhật cơ sở dữ liệu cho luồng xuất toán trước khi dùng chức năng này.";

export async function POST(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.manage");
  if (!ctx.ok) return ctx.response;
  if (!ctx.scope.all) return NextResponse.json({ error: "Cần phạm vi quản lý toàn viện." }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Nội dung không hợp lệ." }, { status: 400 });
  const action = clean(body.action);
  const batchId = clean(body.batch_id);
  if (!UUID.test(batchId)) return NextResponse.json({ error: "Chọn một lô (file) trước." }, { status: 400 });
  const { data: batch, error: batchError } = await ctx.admin.from("bhyt_import_batches").select("id,kind,label,refund_approved_at,refund_approved_amount,refund_approved_lines").eq("id", batchId).eq("organization_id", ctx.organizationId).maybeSingle();
  if (batchError) return NextResponse.json({ error: NEEDS_DB }, { status: 503 });
  if (!batch) return NextResponse.json({ error: "Không tìm thấy lô." }, { status: 404 });

  let rows: (RefundRow & OwnerRow & { id: string })[];
  try {
    rows = await fetchAllRows<any>("dòng của lô", (x, y) => ctx.admin.from("bhyt_review_findings").select("id,batch_id,line_id,case_ref,item_code,review_date,source_row_no,rule_code,refund_decision,line_amount,amount_at_risk,department_id,ordering_staff_code,ordering_practitioner_id,performing_staff_code,performing_practitioner_id").eq("organization_id", ctx.organizationId).eq("batch_id", batchId).order("id").range(x, y));
  } catch { return NextResponse.json({ error: NEEDS_DB }, { status: 503 }); }
  // Cảnh báo dữ liệu (DQ_*) không thuộc luồng xuất toán: mọi thao tác dưới đây chỉ trên các phát hiện còn lại.
  // Dòng chỉ có cảnh báo dữ liệu: giữ khóa (mã ca + mã mục) để dòng file chốt trùng các dòng này được ghi rõ, không lẫn vào "không khớp".
  const dqOnly = new Set(rows.filter((r) => isDataWarning(r.rule_code)).map((r) => `${String(r.case_ref ?? "").trim().toLowerCase()}|${String(r.item_code ?? "").trim().toLowerCase()}`));
  rows = refundRows(rows);
  for (const r of rows) dqOnly.delete(`${String(r.case_ref ?? "").trim().toLowerCase()}|${String(r.item_code ?? "").trim().toLowerCase()}`);
  const now = new Date().toISOString();

  const setDecision = async (ids: string[], decision: string | null) => {
    for (let i = 0; i < ids.length; i += 200) {
      const { error } = await ctx.admin.from("bhyt_review_findings").update({ refund_decision: decision, refund_decided_by: decision ? ctx.user.id : null, refund_decided_at: decision ? now : null, updated_by: ctx.user.id, updated_at: now }).eq("organization_id", ctx.organizationId).eq("batch_id", batchId).in("id", ids.slice(i, i + 200));
      if (error) return error.message;
    }
    return null;
  };

  if (action === "DECIDE") {
    const blocked = decideBlocker(batch.kind, batch.refund_approved_at);
    if (blocked) return NextResponse.json({ error: blocked }, { status: 409 });
    const decision = body.decision === null ? null : isRefundDecision(body.decision) ? body.decision : undefined;
    if (decision === undefined) return NextResponse.json({ error: "Lựa chọn không hợp lệ." }, { status: 400 });
    const wanted = new Set((Array.isArray(body.finding_ids) ? body.finding_ids : []).map(String).filter((x: string) => UUID.test(x)).slice(0, 500));
    if (!wanted.size) return NextResponse.json({ error: "Chọn dòng cần ghi." }, { status: 400 });
    // Mở rộng ra cả dòng: lựa chọn là của dòng chi phí, không phải của từng quy tắc.
    const keys = new Set(rows.filter((r) => wanted.has(r.id)).map((r) => lineKeyOf(r)));
    if (!keys.size) return NextResponse.json({ error: "Dòng không thuộc lô này." }, { status: 400 });
    const ids = rows.filter((r) => keys.has(lineKeyOf(r))).map((r) => r.id);
    const err = await setDecision(ids, decision);
    if (err) return NextResponse.json({ error: err }, { status: 400 });
    await bhytAudit(ctx.admin, ctx.user.id, batchId, "BHYT_REFUND_DECIDE", null, { decision, lines: keys.size, finding_ids: ids }, "Chọn xuất toán cho dòng của lô.");
    const after = rows.map((r) => (keys.has(lineKeyOf(r)) ? { ...r, refund_decision: decision } : r));
    return NextResponse.json({ ok: true, lines: keys.size, findings: ids.length, summary: refundSummary(after) });
  }

  if (action === "DECIDE_REST") {
    const blocked = decideBlocker(batch.kind, batch.refund_approved_at);
    if (blocked) return NextResponse.json({ error: blocked }, { status: 409 });
    if (!isRefundDecision(body.decision)) return NextResponse.json({ error: "Lựa chọn không hợp lệ." }, { status: 400 });
    const rest = groupByLine(rows).filter((g) => !g.rows.every((r) => r.refund_decision === g.rows[0].refund_decision && (r.refund_decision === "AGREE" || r.refund_decision === "DISAGREE")));
    const ids = rest.flatMap((g) => g.rows.map((r) => r.id));
    if (body.dry !== false) return NextResponse.json({ ok: true, dry: true, lines: rest.length });
    const err = await setDecision(ids, body.decision);
    if (err) return NextResponse.json({ error: err }, { status: 400 });
    await bhytAudit(ctx.admin, ctx.user.id, batchId, "BHYT_REFUND_DECIDE_REST", null, { decision: body.decision, lines: rest.length, finding_ids: ids }, "Chọn xuất toán cho mọi dòng chưa chọn của lô.");
    const idSet = new Set(ids);
    return NextResponse.json({ ok: true, lines: rest.length, summary: refundSummary(rows.map((r) => (idSet.has(r.id) ? { ...r, refund_decision: body.decision } : r))) });
  }

  if (action === "APPROVE") {
    const s = refundSummary(rows);
    const blocked = approveBlocker(batch.kind, batch.refund_approved_at, s);
    if (blocked) return NextResponse.json({ error: blocked, summary: s }, { status: 409 });
    const { data: updated, error } = await ctx.admin.from("bhyt_import_batches").update({ refund_approved_at: now, refund_approved_by: ctx.user.id, refund_approved_amount: s.agree_amount, refund_approved_lines: s.agree_lines }).eq("id", batchId).eq("organization_id", ctx.organizationId).is("refund_approved_at", null).select("id");
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    if (!updated?.length) return NextResponse.json({ error: "Lô vừa được người khác duyệt. Tải lại trang." }, { status: 409 });
    await bhytAudit(ctx.admin, ctx.user.id, batchId, "BHYT_REFUND_APPROVE", null, { label: batch.label, ...s }, "Duyệt lô: chốt tiền xuất toán.");
    return NextResponse.json({ ok: true, summary: s, approved_at: now });
  }

  if (action === "REOPEN") {
    if (!batch.refund_approved_at) return NextResponse.json({ error: "Lô chưa duyệt." }, { status: 409 });
    const { error } = await ctx.admin.from("bhyt_import_batches").update({ refund_approved_at: null, refund_approved_by: null, refund_approved_amount: null, refund_approved_lines: null }).eq("id", batchId).eq("organization_id", ctx.organizationId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    await bhytAudit(ctx.admin, ctx.user.id, batchId, "BHYT_REFUND_REOPEN", { approved_at: batch.refund_approved_at, amount: batch.refund_approved_amount, lines: batch.refund_approved_lines }, null, "Mở lại lô đã duyệt để chỉnh.");
    return NextResponse.json({ ok: true });
  }

  if (action === "APPLY_FINAL") {
    const blocked = decideBlocker(batch.kind, batch.refund_approved_at);
    if (blocked) return NextResponse.json({ error: blocked }, { status: 409 });
    const lines = cleanFinalLines(body.lines);
    if (!lines.length) return NextResponse.json({ error: "File chốt không có dòng nào đọc được mã liên kết và mã dịch vụ." }, { status: 400 });
    if (!rows.length) return NextResponse.json({ error: "Lô này không có dòng nào có phát hiện." }, { status: 400 });
    const m = matchFinalFile(rows, lines);
    m.unmatched = m.unmatched.map((l) => (dqOnly.has(`${l.case_ref.trim().toLowerCase()}|${l.item_code.trim().toLowerCase()}`) ? { ...l, dq_only: true } : l));
    const changedAmount = m.agree.filter((g) => g.amount !== null && g.rows.some((r) => r.line_amount !== g.amount));
    const result = { agree_lines: m.agree.length, disagree_lines: m.disagree.length, file_lines: lines.length, amount_from_file_lines: m.agree.filter((g) => g.amount !== null).length, amount_changed_lines: changedAmount.length, unmatched: m.unmatched.slice(0, 200), unmatched_count: m.unmatched.length, dq_only_count: m.unmatched.filter((l) => l.dq_only).length };
    const agreeOf = new Map(m.agree.flatMap((g) => g.rows.map((r) => [r.id, g] as const)));
    const after = (r: (typeof rows)[number]) => { const a = agreeOf.get(r.id); return a ? { ...r, refund_decision: "AGREE", line_amount: a.amount ?? r.line_amount } : { ...r, refund_decision: "DISAGREE" }; };
    if (body.dry !== false) return NextResponse.json({ ok: true, dry: true, ...result, summary: refundSummary(rows.map(after)) });
    if (!m.agree.length) return NextResponse.json({ error: "Không dòng nào của file chốt khớp với lô này. Kiểm tra đúng lô và đúng file." }, { status: 400 });
    const before = rows.map((r) => [r.id, r.refund_decision ?? null, r.line_amount ?? null]);
    let err = await setDecision(m.agree.flatMap((g) => g.rows.map((r) => r.id)), "AGREE");
    if (!err) err = await setDecision(m.disagree.flatMap((g) => g.rows.map((r) => r.id)), "DISAGREE");
    // Tiền xuất toán theo file chốt: gom các dòng cùng số tiền để giảm số lần ghi.
    const byAmount = new Map<number, string[]>();
    for (const g of changedAmount) for (const r of g.rows) (byAmount.get(g.amount!) ?? byAmount.set(g.amount!, []).get(g.amount!)!).push(r.id);
    for (const [amount, ids] of byAmount) {
      if (err) break;
      for (let i = 0; i < ids.length && !err; i += 200) {
        const { error } = await ctx.admin.from("bhyt_review_findings").update({ line_amount: amount, updated_by: ctx.user.id, updated_at: now }).eq("organization_id", ctx.organizationId).eq("batch_id", batchId).in("id", ids.slice(i, i + 200));
        if (error) err = error.message;
      }
    }
    await bhytAudit(ctx.admin, ctx.user.id, batchId, "BHYT_REFUND_APPLY_FINAL", { rows: before }, { ...result, unmatched: undefined, error: err ?? undefined }, err ? "Nạp file chốt BHXH: lỗi giữa chừng, xem nhật ký để khôi phục." : "Nạp file chốt BHXH: chọn xuất toán theo file chốt.");
    if (err) return NextResponse.json({ error: `Ghi chưa xong: ${err}. Lựa chọn và tiền cũ của từng dòng đã lưu trong nhật ký.` }, { status: 400 });
    return NextResponse.json({ ok: true, ...result, summary: refundSummary(rows.map(after)) });
  }

  if (action === "OWNERS") {
    const owners = Object.fromEntries(REFUND_OWNER_KINDS.map((k) => [k, refundByOwner(rows, k)]));
    const deptIds = [...new Set(owners.department.map((o) => o.key).filter(Boolean) as string[])];
    const peopleIds = [...new Set([...owners.ordering, ...owners.performing].map((o) => o.practitioner_id).filter(Boolean) as string[])];
    const departments: Record<string, string> = {}, people: Record<string, string> = {};
    if (deptIds.length) { const { data } = await ctx.admin.from("departments").select("id,name").eq("organization_id", ctx.organizationId).in("id", deptIds); for (const d of (data ?? []) as { id: string; name: string }[]) departments[d.id] = d.name; }
    if (peopleIds.length) { const { data } = await ctx.admin.from("practitioner_credentials").select("id,full_name").eq("organization_id", ctx.organizationId).in("id", peopleIds); for (const p of (data ?? []) as { id: string; full_name: string }[]) people[p.id] = p.full_name; }
    return NextResponse.json({ ok: true, owners, departments, people, approved: !!batch.refund_approved_at });
  }

  return NextResponse.json({ error: "Thao tác không hợp lệ." }, { status: 400 });
}
