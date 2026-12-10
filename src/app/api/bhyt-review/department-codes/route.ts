import { NextResponse } from "next/server";
import { bhytApiContext, bhytAudit } from "@/lib/bhyt-review-server";

// Mã khoa trong dữ liệu HIS/XML (MA_KHOA) ↔ khoa của tổ chức. Đọc: bhyt_review.view; ghi: bhyt_review.manage.
export async function GET() {
  const ctx = await bhytApiContext("bhyt_review.view");
  if (!ctx.ok) return ctx.response;
  const { data, error } = await ctx.admin.from("bhyt_department_codes").select("his_code,department_id").eq("organization_id", ctx.organizationId).order("his_code");
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, items: data ?? [] });
}

// Thay toàn bộ danh sách: { items: [{ his_code, department_id }] }.
export async function PUT(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.manage");
  if (!ctx.ok) return ctx.response;
  const b = await request.json().catch(() => ({}));
  const raw: { his_code?: unknown; department_id?: unknown }[] = Array.isArray(b.items) ? b.items : [];
  if (raw.length > 500) return NextResponse.json({ error: "Tối đa 500 mã khoa." }, { status: 400 });
  const items = raw.map((i) => ({ his_code: String(i.his_code ?? "").trim().slice(0, 40), department_id: String(i.department_id ?? "") })).filter((i) => i.his_code && i.department_id);
  const seen = new Set<string>();
  for (const i of items) { const k = i.his_code.toLowerCase(); if (seen.has(k)) return NextResponse.json({ error: `Mã khoa "${i.his_code}" bị trùng.` }, { status: 400 }); seen.add(k); }
  const { data: deps } = await ctx.admin.from("departments").select("id").eq("organization_id", ctx.organizationId);
  const ok = new Set((deps ?? []).map((d: any) => d.id as string));
  if (items.some((i) => !ok.has(i.department_id))) return NextResponse.json({ error: "Có khoa không thuộc tổ chức." }, { status: 400 });
  const del = await ctx.admin.from("bhyt_department_codes").delete().eq("organization_id", ctx.organizationId);
  if (del.error) return NextResponse.json({ error: del.error.message }, { status: 400 });
  if (items.length) {
    const ins = await ctx.admin.from("bhyt_department_codes").insert(items.map((i) => ({ ...i, organization_id: ctx.organizationId })));
    if (ins.error) return NextResponse.json({ error: ins.error.message }, { status: 400 });
  }
  await bhytAudit(ctx.admin, ctx.user.id, ctx.organizationId, "BHYT_DEPARTMENT_CODES_SAVE", null, { count: items.length, items }, "Cập nhật mã khoa HIS ↔ khoa.");
  return NextResponse.json({ ok: true, count: items.length });
}
