import { NextResponse } from "next/server";
import readXlsxFile from "read-excel-file/node";
import { bhytApiContext, bhytAudit } from "@/lib/bhyt-review-server";
import { GRADES, REFERENCE_KINDS, equipRequiredKey, equipRequiredStats, parseReferenceRows, type ReferenceKind } from "@/lib/bhyt-reference-data";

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
  // Danh sách bắt buộc mã máy: ngày hiệu lực chung cho cả file (nếu dòng không tự có cột hiệu lực).
  const isoDay = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
  const fileFrom = isoDay(form?.get("valid_from")), fileTo = isoDay(form?.get("valid_to"));
  if (kind === "EQUIP_REQUIRED") {
    if ((form?.get("valid_from") && !fileFrom) || (form?.get("valid_to") && !fileTo)) return NextResponse.json({ error: "Ngày hiệu lực không hợp lệ (định dạng YYYY-MM-DD)." }, { status: 400 });
    if (fileFrom && fileTo && fileFrom > fileTo) return NextResponse.json({ error: "Hiệu lực từ ngày phải trước hoặc bằng đến ngày." }, { status: 400 });
    for (const i of parsed.items) { if (!i.valid_from && fileFrom) i.valid_from = fileFrom; if (!i.valid_to && fileTo) i.valid_to = fileTo; }
  }
  const extra = kind === "EQUIP_REQUIRED" ? equipRequiredStats(parsed.items) : null;
  const seen = new Set<string>();
  const unique = parsed.items.filter((i) => { const k = kind === "EQUIP_REQUIRED" ? `${equipRequiredKey(i.code)}|${i.valid_from ?? ""}|${i.valid_to ?? ""}` : `${(i.code ?? "").toLowerCase()}|${i.name_key ?? ""}|${i.period ?? ""}|${i.valid_from ?? ""}`; if (seen.has(k)) return false; seen.add(k); return true; });
  let notInShared: number | null = null;
  if (kind === "EQUIP_REQUIRED") {
    // Đối chiếu với bảng mã dùng chung (theo mã dịch vụ hoặc mã tương đương) để biết độ phủ trước khi lưu.
    const codes = [...new Set(unique.map((i) => (i.code ?? "").trim()).filter(Boolean))]; const known = new Set<string>();
    for (let i = 0; i < codes.length; i += 200) {
      const part = codes.slice(i, i + 200);
      const [a, b] = await Promise.all([ctx.admin.from("technique_shared_codes").select("ma_dich_vu").in("ma_dich_vu", part), ctx.admin.from("technique_shared_codes").select("equiv_code").in("equiv_code", part)]);
      for (const r of (a.data ?? []) as { ma_dich_vu: string }[]) known.add(r.ma_dich_vu); for (const r of (b.data ?? []) as { equiv_code: string }[]) known.add(r.equiv_code);
    }
    notInShared = codes.filter((c) => !known.has(c)).length;
  }
  const summary = { kind, count: unique.length, skipped: parsed.skipped + (parsed.items.length - unique.length), ...(extra ? { ...extra, not_in_shared_codes: notInShared, valid_from: fileFrom, valid_to: fileTo } : {}) };
  if (form?.get("commit") !== "1") return NextResponse.json({ ok: true, preview: true, ...summary });
  const del = await ctx.admin.from("bhyt_reference_items").delete().eq("organization_id", ctx.organizationId).eq("kind", kind);
  if (del.error) return NextResponse.json({ error: del.error.message }, { status: 400 });
  for (let i = 0; i < unique.length; i += 500) {
    const ins = await ctx.admin.from("bhyt_reference_items").insert(unique.slice(i, i + 500).map((r) => ({ ...r, organization_id: ctx.organizationId, source_ref: file.name.slice(0, 200), created_by: ctx.user.id })));
    if (ins.error) return NextResponse.json({ error: ins.error.message }, { status: 400 });
  }
  await bhytAudit(ctx.admin, ctx.user.id, ctx.organizationId, "BHYT_REFERENCE_IMPORT", null, { kind, count: unique.length, file: file.name, ...(extra ? { ...extra, not_in_shared_codes: notInShared, valid_from: fileFrom, valid_to: fileTo } : {}) }, "Nhập dữ liệu tham chiếu");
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
