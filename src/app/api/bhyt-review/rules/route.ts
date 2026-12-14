import { NextResponse } from "next/server";
import { fetchAllRows } from "@/lib/bhyt-async";
import { clean } from "@/lib/bhyt-review";
import { bhytApiContext, bhytAudit } from "@/lib/bhyt-review-server";

const MAX_RULES = 5000;

export async function GET() {
  const ctx = await bhytApiContext("bhyt_review.view");
  if (!ctx.ok) return ctx.response;
  try {
    const data = await fetchAllRows<any>("quy tắc chẩn đoán - chỉ định", (a, b) => ctx.admin.from("bhyt_review_rules").select("item_code,icd_prefix,note").eq("organization_id", ctx.organizationId).is("source_ref", null).not("item_code", "is", null).order("id").range(a, b));
    return NextResponse.json({ ok: true, rules: data });
  } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : "Không tải được quy tắc." }, { status: 500 }); }
}

// Thay toàn bộ quy tắc chẩn đoán - chỉ định của bệnh viện bằng danh sách mới (mỗi dòng: mã mục, tiền tố ICD được phép, ghi chú).
export async function PUT(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.manage");
  if (!ctx.ok) return ctx.response;
  const body = await request.json().catch(() => ({}));
  const list = Array.isArray(body?.rules) ? body.rules : null;
  if (!list) return NextResponse.json({ error: "Thiếu danh sách quy tắc." }, { status: 400 });
  if (list.length > MAX_RULES) return NextResponse.json({ error: `Tối đa ${MAX_RULES} quy tắc.` }, { status: 400 });
  const seen = new Set<string>();
  const rows: { item_code: string; icd_prefix: string; note: string | null }[] = [];
  for (const r of list) {
    const item = clean(r?.item_code); const icd = clean(r?.icd_prefix).toUpperCase();
    if (!item || !icd) return NextResponse.json({ error: "Mỗi quy tắc cần mã mục và tiền tố ICD." }, { status: 400 });
    const k = `${item.toLowerCase()}|${icd}`;
    if (seen.has(k)) continue;
    seen.add(k);
    rows.push({ item_code: item, icd_prefix: icd, note: clean(r?.note) || null });
  }
  const { error } = await ctx.admin.rpc("bhyt_replace_rules", {
    p_organization_id: ctx.organizationId, p_actor: ctx.user.id, p_source: null,
    p_rules: rows, p_pairs: [],
  });
  if (error?.code === "23505") return NextResponse.json({ error: "Trùng quy tắc hoặc cặp dịch vụ với nguồn khác. Dữ liệu cũ được giữ nguyên." }, { status: 409 });
  if (error) return NextResponse.json({ error: "Không lưu được quy tắc. Kiểm tra dữ liệu và migration BHYT." }, { status: 503 });
  await bhytAudit(ctx.admin, ctx.user.id, ctx.organizationId, "BHYT_REVIEW_RULES_REPLACE", null, { count: rows.length }, "Cập nhật quy tắc chẩn đoán - chỉ định.");
  return NextResponse.json({ ok: true, count: rows.length });
}
