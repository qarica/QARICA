import { invalidateTechniqueAggregates } from "@/lib/technique-cache";
import { NextResponse } from "next/server";
import { mapImportRows } from "@/lib/technique-catalog";
import { techniqueApiContext, techniqueAudit } from "@/lib/technique-catalog-server";

const MAX_ROWS = 3000;

// Import danh mục từ file CSV/Excel đã đọc ở trình duyệt: cột bắt buộc Mã + Tên; tùy chọn Nhóm, Loại, Mã TT23.
// Mã đã có thì cập nhật tên/nhóm/loại (và mã TT23 nếu file có); mã mới thì thêm. Không xóa kỹ thuật nào.
export async function POST(request: Request) {
  const ctx = await techniqueApiContext("technique_catalog.manage");
  if (!ctx.ok) return ctx.response;
  const body = await request.json().catch(() => ({}));
  const rows = Array.isArray(body.rows) ? (body.rows as unknown[][]) : [];
  if (rows.length > MAX_ROWS + 1) return NextResponse.json({ error: `Mỗi lần import tối đa ${MAX_ROWS} dòng.` }, { status: 400 });
  const { items, skipped } = mapImportRows(rows);
  if (!items.length) return NextResponse.json({ error: "Không đọc được dòng nào. File cần có hàng tiêu đề với cột Mã và Tên kỹ thuật." }, { status: 400 });

  const seen = new Map<string, (typeof items)[number]>();
  for (const it of items) seen.set(it.code.toLowerCase(), it);
  const unique = Array.from(seen.values());

  // PostgREST giới hạn 1000 dòng mỗi lần đọc nên phải đọc theo trang, nếu không mã đã có sẽ bị coi là mới và gây trùng khóa.
  const existing: { id: string; code: string }[] = [];
  for (let from = 0; ; from += 1000) {
    const { data: part, error: existingError } = await ctx.admin.from("technique_catalog_items").select("id,code").eq("organization_id", ctx.organizationId).order("id").range(from, from + 999);
    if (existingError) return NextResponse.json({ error: existingError.message }, { status: 400 });
    existing.push(...((part ?? []) as { id: string; code: string }[]));
    if ((part ?? []).length < 1000) break;
  }
  const idByCode = new Map(existing.map((e) => [String(e.code).toLowerCase(), e.id as string]));

  const toInsert = unique.filter((it) => !idByCode.has(it.code.toLowerCase()));
  const toUpdate = unique.filter((it) => idByCode.has(it.code.toLowerCase()));
  let inserted = 0;
  for (let i = 0; i < toInsert.length; i += 500) {
    const batch = toInsert.slice(i, i + 500).map((it) => ({
      organization_id: ctx.organizationId,
      code: it.code,
      name: it.name,
      group_name: it.group_name,
      technique_class: it.technique_class,
      tt23_code: it.tt23_code,
      tt23_status: it.tt23_code ? "CONVERTED" : "NOT_CONVERTED",
      created_by: ctx.user.id,
      updated_by: ctx.user.id,
    }));
    const { error } = await ctx.admin.from("technique_catalog_items").insert(batch);
    if (error) return NextResponse.json({ error: `Đã thêm ${inserted} kỹ thuật rồi dừng ở lô ${i / 500 + 1}: ${error.message}` }, { status: 400 });
    inserted += batch.length;
  }
  let updated = 0;
  for (const it of toUpdate) {
    const patch: Record<string, unknown> = { name: it.name, updated_by: ctx.user.id, updated_at: new Date().toISOString() };
    if (it.group_name) patch.group_name = it.group_name;
    if (it.technique_class) patch.technique_class = it.technique_class;
    if (it.tt23_code) { patch.tt23_code = it.tt23_code; patch.tt23_status = "CONVERTED"; }
    const { error } = await ctx.admin.from("technique_catalog_items").update(patch).eq("id", idByCode.get(it.code.toLowerCase())!).eq("organization_id", ctx.organizationId);
    if (error) return NextResponse.json({ error: `Đã thêm ${inserted}, cập nhật ${updated} rồi dừng ở mã ${it.code}: ${error.message}` }, { status: 400 });
    updated++;
  }
  await techniqueAudit(ctx.admin, ctx.user.id, "technique_catalog_items", ctx.organizationId, "TECHNIQUE_IMPORT", null, { inserted, updated, skipped }, "Import danh mục kỹ thuật.");
  invalidateTechniqueAggregates(ctx.organizationId);
  return NextResponse.json({ ok: true, inserted, updated, skipped });
}
