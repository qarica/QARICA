import { NextResponse } from "next/server";
import { RESEARCH_LEVELS, RESEARCH_SELECT, RESEARCH_STATUSES, validateResearchTransition, type Research, type ResearchStatus } from "@/lib/research";
import { clean, cleanOrNull, dateOrNull } from "@/lib/register-utils";
import { registerApiContext, registerAudit } from "@/lib/register-server";

// Cập nhật thông tin đề tài (trừ khi đã công bố/hủy) và chuyển bước theo quy tắc: đạo đức → duyệt → thực hiện → nghiệm thu → công bố.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await registerApiContext("research.manage");
  if (!ctx.ok) return ctx.response;
  const { id } = await params;
  const b = await request.json().catch(() => ({}));
  const { data: cur } = await ctx.admin.from("research_projects").select(RESEARCH_SELECT).eq("id", id).eq("organization_id", ctx.organizationId).maybeSingle();
  if (!cur) return NextResponse.json({ error: "Không tìm thấy đề tài." }, { status: 404 });
  if (cur.status === "PUBLISHED" || cur.status === "CANCELLED") return NextResponse.json({ error: "Đề tài đã công bố hoặc đã hủy, không sửa." }, { status: 400 });
  const next: Research = { ...(cur as unknown as Research) };
  const patch: Record<string, unknown> = {};
  const setText = (f: keyof Research, max = 4000) => { if (b[f] !== undefined) { const v = cleanOrNull(b[f]); if (v && v.length > max) throw new Error(`Nội dung quá dài (${String(f)}).`); (patch as any)[f] = v; (next as any)[f] = v; } };
  try {
    for (const f of ["members", "ethics_decision_no", "funding_source", "result_summary", "publication_ref", "notes"] as (keyof Research)[]) setText(f);
  } catch (e: any) { return NextResponse.json({ error: e.message }, { status: 400 }); }
  if (b.title !== undefined) { if (!clean(b.title)) return NextResponse.json({ error: "Tên đề tài không được trống." }, { status: 400 }); patch.title = next.title = clean(b.title); }
  if (b.lead_name !== undefined) { if (!clean(b.lead_name)) return NextResponse.json({ error: "Chủ nhiệm không được trống." }, { status: 400 }); patch.lead_name = next.lead_name = clean(b.lead_name); }
  if (b.level !== undefined) { if (!(RESEARCH_LEVELS as readonly string[]).includes(b.level)) return NextResponse.json({ error: "Cấp đề tài không hợp lệ." }, { status: 400 }); patch.level = next.level = b.level; }
  if (b.involves_human_subjects !== undefined) { patch.involves_human_subjects = next.involves_human_subjects = b.involves_human_subjects !== false; }
  for (const f of ["start_date", "end_date", "ethics_approved_at"] as const) if (b[f] !== undefined) { const d = dateOrNull(b[f]); if (d === undefined) return NextResponse.json({ error: "Ngày không hợp lệ." }, { status: 400 }); (patch as any)[f] = d; (next as any)[f] = d; }
  if (next.start_date && next.end_date && next.end_date < next.start_date) return NextResponse.json({ error: "Ngày kết thúc phải sau ngày bắt đầu." }, { status: 400 });
  if (b.status !== undefined) {
    if (!(RESEARCH_STATUSES as readonly string[]).includes(b.status)) return NextResponse.json({ error: "Trạng thái không hợp lệ." }, { status: 400 });
    const problem = validateResearchTransition(cur.status as ResearchStatus, b.status, next);
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });
    if (b.status !== cur.status) patch.status = b.status;
  }
  if (!Object.keys(patch).length) return NextResponse.json({ error: "Không có thay đổi." }, { status: 400 });
  const { data, error } = await ctx.admin.from("research_projects").update({ ...patch, updated_by: ctx.user.id, updated_at: new Date().toISOString() }).eq("id", id).eq("organization_id", ctx.organizationId).select(RESEARCH_SELECT).single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await registerAudit(ctx.admin, ctx.user.id, "research_projects", id, patch.status ? "RESEARCH_STATUS" : "RESEARCH_UPDATE", cur, data, "Cập nhật đề tài nghiên cứu.");
  return NextResponse.json({ ok: true, item: data });
}
