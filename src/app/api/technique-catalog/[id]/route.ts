import { NextResponse } from "next/server";
import { TECHNIQUE_ITEM_SELECT, TT23_STATUSES, clean, cleanOrNull } from "@/lib/technique-catalog";
import { techniqueApiContext, techniqueAudit } from "@/lib/technique-catalog-server";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await techniqueApiContext("technique_catalog.manage");
  if (!ctx.ok) return ctx.response;
  const { id } = await params;
  const { data: before } = await ctx.admin.from("technique_catalog_items").select(TECHNIQUE_ITEM_SELECT).eq("id", id).eq("organization_id", ctx.organizationId).maybeSingle();
  if (!before) return NextResponse.json({ error: "Không tìm thấy kỹ thuật." }, { status: 404 });

  const body = await request.json().catch(() => ({}));
  const patch: Record<string, unknown> = { updated_by: ctx.user.id, updated_at: new Date().toISOString() };
  if ("name" in body) {
    const name = clean(body.name);
    if (!name || name.length > 500) return NextResponse.json({ error: "Tên kỹ thuật bắt buộc (tối đa 500 ký tự)." }, { status: 400 });
    patch.name = name;
  }
  if ("group_name" in body) patch.group_name = cleanOrNull(body.group_name);
  if ("technique_class" in body) patch.technique_class = cleanOrNull(body.technique_class);
  if ("note" in body) patch.note = cleanOrNull(body.note);
  if ("is_active" in body) patch.is_active = !!body.is_active;
  if ("tt23_note" in body) patch.tt23_note = cleanOrNull(body.tt23_note);
  if ("tt23_code" in body) {
    const code = cleanOrNull(body.tt23_code);
    patch.tt23_code = code;
    // Nhập mã Phụ lục 2 => đã chuyển đổi; xóa mã => quay về chưa chuyển đổi (trừ khi đánh dấu Không áp dụng).
    if (!("tt23_status" in body)) patch.tt23_status = code ? "CONVERTED" : before.tt23_status === "NOT_APPLICABLE" ? "NOT_APPLICABLE" : "NOT_CONVERTED";
  }
  if ("tt23_status" in body) {
    const status = clean(body.tt23_status);
    if (!(TT23_STATUSES as readonly string[]).includes(status)) return NextResponse.json({ error: "Trạng thái TT23 không hợp lệ." }, { status: 400 });
    const finalCode = "tt23_code" in patch ? patch.tt23_code : before.tt23_code;
    if (status === "CONVERTED" && !finalCode) return NextResponse.json({ error: "Đánh dấu Đã chuyển đổi cần có mã tương ứng ở Phụ lục 2." }, { status: 400 });
    patch.tt23_status = status;
  }

  const { data, error } = await ctx.admin.from("technique_catalog_items").update(patch).eq("id", id).eq("organization_id", ctx.organizationId).select(TECHNIQUE_ITEM_SELECT).single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await techniqueAudit(ctx.admin, ctx.user.id, "technique_catalog_items", id, "TECHNIQUE_UPDATE", before, data, "Cập nhật kỹ thuật trong danh mục.");
  return NextResponse.json({ ok: true, item: data });
}
