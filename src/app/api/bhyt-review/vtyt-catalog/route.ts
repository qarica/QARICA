import { NextResponse } from "next/server";
import readXlsxFile from "read-excel-file/node";
import { bhytApiContext, bhytAudit } from "@/lib/bhyt-review-server";
import { isFacilityCode, parseVtytCatalogRows } from "@/lib/bhyt-vtyt-catalog";
import { vnToday } from "@/lib/bhyt-review";

// Danh mục VTYT trúng thầu của tổ chức (bảng bhyt_vtyt_catalog). Đọc: bhyt_review.view; nhập/xóa: bhyt_review.manage.
// Nhập file có xem trước (dry-run): không có commit=1 thì chỉ thống kê, không ghi gì. Commit thay các dòng cùng mã cơ sở KCB có trong file.
const MAX_BYTES = 8 * 1024 * 1024;

export async function GET() {
  const ctx = await bhytApiContext("bhyt_review.view");
  if (!ctx.ok) return ctx.response;
  const today = vnToday();
  const base = () => ctx.admin.from("bhyt_vtyt_catalog").select("id", { count: "exact", head: true }).eq("organization_id", ctx.organizationId);
  const [total, expired, active] = await Promise.all([base(), base().lt("den_ngay", today), base().or(`den_ngay.gte.${today},den_ngay.is.null`).or(`tu_ngay.lte.${today},tu_ngay.is.null`)]);
  const err = total.error ?? expired.error ?? active.error;
  if (err) return NextResponse.json({ error: err.message }, { status: 400 });
  return NextResponse.json({ ok: true, total: total.count ?? 0, expired: expired.count ?? 0, active: active.count ?? 0 });
}

export async function POST(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.manage");
  if (!ctx.ok) return ctx.response;
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "Chưa chọn file." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "File quá lớn (tối đa 8MB)." }, { status: 400 });
  const override = String(form?.get("facility_code") ?? "").trim();
  if (override && !isFacilityCode(override)) return NextResponse.json({ error: "Mã cơ sở KCB không hợp lệ (3–12 ký tự chữ/số)." }, { status: 400 });
  let rows: unknown[][];
  try { rows = ((await readXlsxFile(Buffer.from(await file.arrayBuffer()))) as unknown as { data: unknown[][] }[])[0]?.data ?? []; } catch { return NextResponse.json({ error: "Không đọc được file. Dùng file .xlsx." }, { status: 400 }); }
  const parsed = parseVtytCatalogRows(rows, vnToday(), override || null);
  if (parsed.missing.length) return NextResponse.json({ error: "Thiếu cột bắt buộc: MA_VAT_TU." }, { status: 400 });
  if (!parsed.items.length) return NextResponse.json({ error: "Không có dòng hợp lệ trong file." }, { status: 400 });
  if (parsed.items.length > 50000) return NextResponse.json({ error: "Tối đa 50.000 dòng mỗi lần." }, { status: 400 });
  const summary = { count: parsed.items.length, stats: parsed.stats, facilities: parsed.facilities };
  if (form?.get("commit") !== "1") return NextResponse.json({ ok: true, preview: true, ...summary });

  // Thay các dòng của những mã cơ sở KCB có trong file (và các dòng chưa có mã cơ sở); mã cơ sở khác của tổ chức giữ nguyên.
  const facs = [...new Set(parsed.items.map((i) => i.ma_cskcb).filter((c): c is string => !!c))];
  let del = ctx.admin.from("bhyt_vtyt_catalog").delete().eq("organization_id", ctx.organizationId);
  del = facs.length ? del.or(`ma_cskcb.in.(${facs.map((c) => `"${c}"`).join(",")}),ma_cskcb.is.null`) : del.is("ma_cskcb", null);
  const d = await del;
  if (d.error) return NextResponse.json({ error: d.error.message }, { status: 400 });
  const now = new Date().toISOString();
  for (let i = 0; i < parsed.items.length; i += 500) {
    const ins = await ctx.admin.from("bhyt_vtyt_catalog").insert(parsed.items.slice(i, i + 500).map((r) => ({ ...r, organization_id: ctx.organizationId, source_file: file.name.slice(0, 200), created_by: ctx.user.id, imported_at: now, updated_at: now })));
    if (ins.error) return NextResponse.json({ error: ins.error.message }, { status: 400 });
  }
  await bhytAudit(ctx.admin, ctx.user.id, ctx.organizationId, "BHYT_VTYT_CATALOG_IMPORT", null, { count: parsed.items.length, file: file.name, expired: parsed.stats.expired, facilities: facs, normalized: parsed.facilities.normalized }, "Nhập danh mục VTYT trúng thầu");
  return NextResponse.json({ ok: true, committed: true, ...summary });
}

export async function DELETE() {
  const ctx = await bhytApiContext("bhyt_review.manage");
  if (!ctx.ok) return ctx.response;
  const { count } = await ctx.admin.from("bhyt_vtyt_catalog").select("id", { count: "exact", head: true }).eq("organization_id", ctx.organizationId);
  const del = await ctx.admin.from("bhyt_vtyt_catalog").delete().eq("organization_id", ctx.organizationId);
  if (del.error) return NextResponse.json({ error: del.error.message }, { status: 400 });
  await bhytAudit(ctx.admin, ctx.user.id, ctx.organizationId, "BHYT_VTYT_CATALOG_DELETE", null, { removed: count ?? 0 }, "Xóa danh mục VTYT trúng thầu");
  return NextResponse.json({ ok: true, removed: count ?? 0 });
}
