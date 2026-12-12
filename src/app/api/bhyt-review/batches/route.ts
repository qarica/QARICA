import { NextResponse } from "next/server";
import { clean } from "@/lib/bhyt-review";
import { BATCH_KINDS, OBJECT_TYPES, PERIOD_OPTIONAL, isPeriod } from "@/lib/bhyt-batches";
import { bhytApiContext, bhytAudit } from "@/lib/bhyt-review-server";

// Danh sách lô nhập (kèm số ca) — người xem theo khoa chỉ thấy lô có ca của khoa mình (qua số ca đã lọc theo phạm vi).
export async function GET(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.view");
  if (!ctx.ok) return ctx.response;
  const id = clean(new URL(request.url).searchParams.get("id"));
  const { data, error } = await ctx.admin.from("bhyt_import_batches").select("id,kind,label,period,source_file,object_type,rows_checked,created_at").eq("organization_id", ctx.organizationId).order("created_at", { ascending: false }).limit(300);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  const batches = (data ?? []) as any[];
  if (!ctx.scope.all) return NextResponse.json({ ok: true, batches: [] });
  const counts = await Promise.all(batches.map(async (b) => { const { count } = await ctx.admin.from("bhyt_review_findings").select("id", { count: "exact", head: true }).eq("organization_id", ctx.organizationId).eq("batch_id", b.id); return count ?? 0; }));
  const out = batches.map((b, i) => ({ ...b, finding_count: counts[i] }));
  // Nhóm lỗi trong một lô (mỗi sheet BHXH / mỗi quy tắc là một nhóm), theo thứ tự dòng đầu tiên của nhóm trong file.
  let groups: { rule_code: string | null; n: number; amount: number; first_row: number }[] | undefined;
  if (id) {
    const map = new Map<string, { rule_code: string | null; n: number; amount: number; first_row: number }>();
    for (let from = 0; from < 30000; from += 1000) {
      const { data: part, error: e2 } = await ctx.admin.from("bhyt_review_findings").select("rule_code,amount_at_risk,source_row_no").eq("organization_id", ctx.organizationId).eq("batch_id", id).order("source_row_no").range(from, from + 999);
      if (e2) return NextResponse.json({ error: e2.message }, { status: 400 });
      for (const r of (part ?? []) as any[]) { const k = r.rule_code ?? ""; const g = map.get(k) ?? { rule_code: r.rule_code, n: 0, amount: 0, first_row: r.source_row_no ?? 0 }; g.n++; g.amount += r.amount_at_risk ?? 0; map.set(k, g); }
      if ((part ?? []).length < 1000) break;
    }
    groups = [...map.values()].sort((a, b) => a.first_row - b.first_row);
  }
  return NextResponse.json({ ok: true, batches: out, groups });
}

// Tạo một lô nhập (một file = một lô) trước khi ghi ca.
export async function POST(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.manage");
  if (!ctx.ok) return ctx.response;
  const b = await request.json().catch(() => ({}));
  const kind = clean(b.kind);
  const label = clean(b.label).slice(0, 120);
  const period = clean(b.period) || null;
  const objectType = clean(b.object_type) || null;
  if (!(BATCH_KINDS as readonly string[]).includes(kind)) return NextResponse.json({ error: "Chọn loại nhập: tự kiểm tra, BHXH gửi trước, chuyên đề, giám định quý, thanh tra hoặc khác." }, { status: 400 });
  if (!label) return NextResponse.json({ error: "Nhập tên lô (ví dụ: Giám định quý 3/2026)." }, { status: 400 });
  if (period !== null && !isPeriod(period)) return NextResponse.json({ error: "Quý không hợp lệ." }, { status: 400 });
  if (!(PERIOD_OPTIONAL as readonly string[]).includes(kind) && !period) return NextResponse.json({ error: "Chọn quý cho lô chuyên đề/giám định quý/thanh tra." }, { status: 400 });
  if (objectType !== null && !(OBJECT_TYPES as readonly string[]).includes(objectType)) return NextResponse.json({ error: "Loại chi phí không hợp lệ." }, { status: 400 });
  const sourceFile = clean(b.source_file).split(/[\\/]/).pop()!.slice(0, 200) || null;
  const { data, error } = await ctx.admin.from("bhyt_import_batches").insert({ organization_id: ctx.organizationId, kind, label, period, source_file: sourceFile, object_type: objectType, created_by: ctx.user.id }).select("id").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await bhytAudit(ctx.admin, ctx.user.id, data.id, "BHYT_BATCH_CREATE", null, { kind, label, period, source_file: sourceFile, object_type: objectType }, "Tạo lô nhập sổ rà soát BHYT.");
  return NextResponse.json({ ok: true, id: data.id });
}

// Ghi số dòng đã kiểm (tự kiểm tra: "đã kiểm N dòng, phát hiện M ca").
export async function PATCH(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.manage");
  if (!ctx.ok) return ctx.response;
  const b = await request.json().catch(() => ({}));
  const id = clean(b.id);
  const rows = Math.floor(Number(b.rows_checked));
  if (!id || !Number.isFinite(rows) || rows < 0) return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  const { error } = await ctx.admin.from("bhyt_import_batches").update({ rows_checked: rows }).eq("id", id).eq("organization_id", ctx.organizationId);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
