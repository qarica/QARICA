import { NextResponse } from "next/server";
import readXlsxFile from "read-excel-file/node";
import { bhytApiContext, bhytAudit } from "@/lib/bhyt-review-server";
import { GRADES, REFERENCE_KINDS, parseReferenceRows, type ReferenceKind } from "@/lib/bhyt-reference-data";
import { facilityCodeStats, isFacilityCode, tenderPreviewStats } from "@/lib/bhyt-vtyt-tender";

// Dữ liệu tham chiếu của tổ chức cho rà soát BHYT. Đọc: bhyt_review.view; ghi (nhập file, hạng bệnh viện, xóa): bhyt_review.manage.
const MAX_BYTES = 8 * 1024 * 1024;
const isKind = (v: unknown): v is Exclude<ReferenceKind, "HOSPITAL_PROFILE"> => typeof v === "string" && (REFERENCE_KINDS as readonly string[]).includes(v) && v !== "HOSPITAL_PROFILE";

export async function GET() {
  const ctx = await bhytApiContext("bhyt_review.view");
  if (!ctx.ok) return ctx.response;
  const counts: Record<string, number> = {};
  for (const k of REFERENCE_KINDS) {
    const { count } = await ctx.admin.from("bhyt_reference_items").select("id", { count: "exact", head: true }).eq("organization_id", ctx.organizationId).eq("kind", k);
    counts[k] = count ?? 0;
  }
  const { data: g } = await ctx.admin.from("bhyt_reference_items").select("attrs").eq("organization_id", ctx.organizationId).eq("kind", "HOSPITAL_PROFILE").eq("code", "GRADE").maybeSingle();
  const grade = (g?.attrs as { grade?: string } | null)?.grade ?? null;
  return NextResponse.json({ ok: true, counts, grade });
}

// Nhập file theo loại: multipart { kind, file, commit? }. Không có commit=1 → chỉ xem trước. Commit thay toàn bộ dữ liệu cùng loại.
export async function POST(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.manage");
  if (!ctx.ok) return ctx.response;
  const form = await request.formData().catch(() => null);
  const kind = form?.get("kind"); const file = form?.get("file");
  if (!isKind(kind)) return NextResponse.json({ error: "Loại dữ liệu không hợp lệ." }, { status: 400 });
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "Chưa chọn file." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "File quá lớn (tối đa 8MB)." }, { status: 400 });
  let rows: unknown[][];
  try { rows = ((await readXlsxFile(Buffer.from(await file.arrayBuffer()))) as unknown as { data: unknown[][] }[])[0]?.data ?? []; } catch { return NextResponse.json({ error: "Không đọc được file. Dùng file .xlsx." }, { status: 400 }); }
  const parsed = parseReferenceRows(kind, rows);
  if (parsed.missing.length) return NextResponse.json({ error: `Thiếu cột bắt buộc: ${parsed.missing.join(", ")}.` }, { status: 400 });
  if (!parsed.items.length) return NextResponse.json({ error: "Không có dòng hợp lệ trong file." }, { status: 400 });
  if (parsed.items.length > 50000) return NextResponse.json({ error: "Tối đa 50.000 dòng mỗi lần." }, { status: 400 });
  const seen = new Set<string>();
  const unique = parsed.items.filter((i) => { const k = `${(i.code ?? "").toLowerCase()}|${i.name_key ?? ""}|${i.period ?? ""}|${i.valid_from ?? ""}`; if (seen.has(k)) return false; seen.add(k); return true; });
  // Danh mục VTYT thầu: người nhập có thể gán một mã cơ sở KCB chung cho mọi dòng (sửa lỗi gõ sai trong file nguồn). Để trống thì giữ đúng mã của từng dòng.
  let tender: ReturnType<typeof tenderPreviewStats> | undefined; let facilities: { code: string; rows: number }[] | undefined;
  if (kind === "VTYT_TENDER") {
    const override = String(form?.get("facility_code") ?? "").trim();
    if (override) {
      if (!isFacilityCode(override)) return NextResponse.json({ error: "Mã cơ sở KCB không hợp lệ (3–12 ký tự chữ/số)." }, { status: 400 });
      for (const i of unique) i.attrs = { ...i.attrs, facility_code: override };
    }
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
    tender = tenderPreviewStats(unique, today, { blank: parsed.blank ?? 0, bad_dates: parsed.bad_dates ?? 0 });
    facilities = facilityCodeStats(unique);
  }
  const summary = { kind, count: unique.length, skipped: parsed.skipped + (parsed.items.length - unique.length), ...(tender ? { tender, facilities } : {}) };
  if (form?.get("commit") !== "1") return NextResponse.json({ ok: true, preview: true, ...summary });
  const del = await ctx.admin.from("bhyt_reference_items").delete().eq("organization_id", ctx.organizationId).eq("kind", kind);
  if (del.error) return NextResponse.json({ error: del.error.message }, { status: 400 });
  for (let i = 0; i < unique.length; i += 500) {
    const ins = await ctx.admin.from("bhyt_reference_items").insert(unique.slice(i, i + 500).map((r) => ({ ...r, organization_id: ctx.organizationId, source_ref: file.name.slice(0, 200), created_by: ctx.user.id })));
    if (ins.error) return NextResponse.json({ error: ins.error.message }, { status: 400 });
  }
  await bhytAudit(ctx.admin, ctx.user.id, ctx.organizationId, "BHYT_REFERENCE_IMPORT", null, { kind, count: unique.length, file: file.name }, "Nhập dữ liệu tham chiếu");
  return NextResponse.json({ ok: true, committed: true, ...summary });
}

// Hạng bệnh viện: { grade: "DB"|"I"|"II"|"III"|"IV" }.
export async function PUT(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.manage");
  if (!ctx.ok) return ctx.response;
  const b = await request.json().catch(() => ({}));
  const grade = String(b.grade ?? "");
  if (!(GRADES as readonly string[]).includes(grade)) return NextResponse.json({ error: "Hạng bệnh viện không hợp lệ." }, { status: 400 });
  const del = await ctx.admin.from("bhyt_reference_items").delete().eq("organization_id", ctx.organizationId).eq("kind", "HOSPITAL_PROFILE").eq("code", "GRADE");
  if (del.error) return NextResponse.json({ error: del.error.message }, { status: 400 });
  const ins = await ctx.admin.from("bhyt_reference_items").insert({ organization_id: ctx.organizationId, kind: "HOSPITAL_PROFILE", code: "GRADE", name: "Hạng bệnh viện", attrs: { grade }, created_by: ctx.user.id });
  if (ins.error) return NextResponse.json({ error: ins.error.message }, { status: 400 });
  await bhytAudit(ctx.admin, ctx.user.id, ctx.organizationId, "BHYT_REFERENCE_GRADE", null, { grade }, "Đặt hạng bệnh viện");
  return NextResponse.json({ ok: true, grade });
}

// Xóa toàn bộ một loại dữ liệu: ?kind=...
export async function DELETE(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.manage");
  if (!ctx.ok) return ctx.response;
  const kind = new URL(request.url).searchParams.get("kind");
  if (!isKind(kind)) return NextResponse.json({ error: "Loại dữ liệu không hợp lệ." }, { status: 400 });
  const { count } = await ctx.admin.from("bhyt_reference_items").select("id", { count: "exact", head: true }).eq("organization_id", ctx.organizationId).eq("kind", kind);
  const del = await ctx.admin.from("bhyt_reference_items").delete().eq("organization_id", ctx.organizationId).eq("kind", kind);
  if (del.error) return NextResponse.json({ error: del.error.message }, { status: 400 });
  await bhytAudit(ctx.admin, ctx.user.id, ctx.organizationId, "BHYT_REFERENCE_DELETE", null, { kind, removed: count ?? 0 }, "Xóa dữ liệu tham chiếu");
  return NextResponse.json({ ok: true, removed: count ?? 0 });
}
