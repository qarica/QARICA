import { invalidateTechniqueAggregates } from "@/lib/technique-cache";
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

  // Sửa tay mã tương đương và giá: ghi vào bản ghi nguồn HIS (một nguồn sự thật cho giá), không tạo bảng giá song song.
  const priceFields: Record<string, number | null> = {};
  for (const f of ["price_bhyt", "price_fee"] as const) {
    if (!(f in body)) continue;
    const raw = clean(body[f]).replace(/[\s.,]/g, "");
    if (!raw) { priceFields[f] = null; continue; }
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0 || n > 1e12) return NextResponse.json({ error: "Giá phải là số không âm (đồng)." }, { status: 400 });
    priceFields[f] = n;
  }
  const hasEquiv = "equiv_code" in body;
  const equiv = hasEquiv ? cleanOrNull(body.equiv_code) : null;
  if (equiv && (equiv.length > 60 || !/^[0-9A-Za-z._-]+$/.test(equiv))) return NextResponse.json({ error: "Mã tương đương chỉ gồm chữ, số, dấu chấm (ví dụ 01.0002.1778)." }, { status: 400 });

  // Chỉ kỹ thuật thuộc danh sách BYT đã phê duyệt mới có mã tương đương/giá HIS; ngoài danh sách đó không lưu (đúng phạm vi quản lý, giống bước import).
  if (hasEquiv || Object.keys(priceFields).length) {
    const { data: inScope } = await ctx.admin.from("technique_source_records").select("id").eq("organization_id", ctx.organizationId).eq("source", "BYT_APPROVED").ilike("code", String(before.code).replace(/[%_\\]/g, "\\$&")).limit(1).maybeSingle();
    if (!inScope) return NextResponse.json({ error: "Kỹ thuật này không thuộc danh sách BYT đã phê duyệt nên không lưu mã tương đương và giá BHYT trên HIS." }, { status: 400 });
  }
  const { data, error } = await ctx.admin.from("technique_catalog_items").update(patch).eq("id", id).eq("organization_id", ctx.organizationId).select(TECHNIQUE_ITEM_SELECT).single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  if (hasEquiv || Object.keys(priceFields).length) {
    const { data: his } = await ctx.admin.from("technique_source_records").select("id").eq("organization_id", ctx.organizationId).eq("source", "HIS").ilike("code", String(before.code).replace(/[%_\\]/g, "\\$&")).limit(1).maybeSingle();
    const fields: Record<string, unknown> = { ...priceFields, ...(hasEquiv ? { ref_code: equiv } : {}), updated_at: new Date().toISOString() };
    const res = his
      ? await ctx.admin.from("technique_source_records").update({ ...fields, name: data.name }).eq("id", his.id)
      : (hasEquiv && equiv) || Object.values(priceFields).some((v) => v !== null)
        ? await ctx.admin.from("technique_source_records").insert({ organization_id: ctx.organizationId, source: "HIS", code: before.code, name: data.name, imported_by: ctx.user.id, ...fields })
        : { error: null };
    if (res.error) return NextResponse.json({ error: `Đã lưu kỹ thuật nhưng không lưu được mã tương đương/giá: ${res.error.message}` }, { status: 400 });
  }
  await techniqueAudit(ctx.admin, ctx.user.id, "technique_catalog_items", id, "TECHNIQUE_UPDATE", before, data, "Cập nhật kỹ thuật trong danh mục.");
  invalidateTechniqueAggregates(ctx.organizationId);
  return NextResponse.json({ ok: true, item: data });
}
