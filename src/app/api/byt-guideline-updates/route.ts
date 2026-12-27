import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
import { bhytApiContext } from "@/lib/bhyt-review-server";
import { DOCUMENT_FILE_BUCKET } from "@/lib/document-publication-file-limits";

// Văn bản phác đồ Bộ Y tế mới (văn bản công khai của Bộ, không phải dữ liệu người bệnh). Đặt ngoài /api/bhyt-review vì các route rà soát BHYT
// giữ nguyên tắc không dùng Storage (docs/bhyt/security-migration-audit.md); file PDF lưu ở bucket tài liệu riêng tư như Thư viện văn bản.
// Quyền vẫn theo bhyt_review.view / bhyt_review.manage, tổ chức lấy từ hồ sơ người gọi.
const audit = (admin: any, actor: string, id: string, action: string, oldValue: unknown, newValue: unknown, reason: string) =>
  admin.from("audit_logs").insert({ actor_user_id: actor, table_name: "byt_guideline_doc_updates", row_id: id, action_type: action, old_value: oldValue ?? null, new_value: newValue ?? null, reason });
const SCOPES = new Set(["FULL", "PARTIAL", "NEW"]);
const MAX_FILE = 20 * 1024 * 1024;
const COLS = "id,doc_no,title,issued_on,replaces_no,scope,scope_note,group_ids,file_name,file_path,note,created_at";
const str = (v: FormDataEntryValue | null, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
const view = (r: any) => ({ id: r.id, doc_no: r.doc_no, title: r.title, issued_on: r.issued_on, replaces_no: r.replaces_no, scope: r.scope, scope_note: r.scope_note, group_ids: r.group_ids ?? [], file_name: r.file_name, has_file: !!r.file_path, note: r.note, created_at: r.created_at });

// Văn bản phác đồ Bộ Y tế mới đã nhập (bhyt_review.view).
export async function GET() {
  const ctx = await bhytApiContext("bhyt_review.view");
  if (!ctx.ok) return ctx.response;
  const { data, error } = await ctx.admin.from("byt_guideline_doc_updates").select(COLS).eq("organization_id", ctx.organizationId).is("archived_at", null).order("created_at", { ascending: false }).limit(500);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, updates: (data ?? []).map(view) }, { headers: { "Cache-Control": "no-store" } });
}

// Thêm văn bản mới, kèm PDF (bhyt_review.manage). Nhận multipart/form-data.
export async function POST(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.manage");
  if (!ctx.ok) return ctx.response;
  const form = await request.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Dữ liệu gửi lên không đọc được." }, { status: 400 });
  const doc_no = str(form.get("doc_no"), 80);
  const title = str(form.get("title"), 400);
  if (!doc_no || doc_no.length < 3) return NextResponse.json({ error: "Nhập số văn bản, ví dụ QĐ 1234/QĐ-BYT." }, { status: 400 });
  if (!title || title.length < 3) return NextResponse.json({ error: "Nhập tên văn bản." }, { status: 400 });
  const issued = str(form.get("issued_on"), 10);
  if (issued && !/^\d{4}-\d{2}-\d{2}$/.test(issued)) return NextResponse.json({ error: "Ngày ban hành không hợp lệ." }, { status: 400 });
  const scope = str(form.get("scope"), 10) ?? "NEW";
  if (!SCOPES.has(scope)) return NextResponse.json({ error: "Phạm vi thay không hợp lệ." }, { status: 400 });
  const replaces_no = scope === "NEW" ? null : str(form.get("replaces_no"), 80);
  if (scope !== "NEW" && (!replaces_no || replaces_no.length < 3)) return NextResponse.json({ error: "Nhập số văn bản cũ bị thay." }, { status: 400 });
  const groupIds = (str(form.get("group_ids"), 4000) ?? "").split(",").map((s) => s.trim()).filter((s) => /^[a-z0-9-]{1,60}$/.test(s)).slice(0, 50);
  const id = crypto.randomUUID();
  let file_path: string | null = null; let file_name: string | null = null;
  const file = form.get("file");
  if (file && typeof file !== "string" && file.size > 0) {
    if (file.size > MAX_FILE) return NextResponse.json({ error: "File lớn hơn 20 MB." }, { status: 400 });
    const head = new Uint8Array(await file.slice(0, 5).arrayBuffer());
    if (String.fromCharCode(...head) !== "%PDF-") return NextResponse.json({ error: "Chỉ nhận file PDF." }, { status: 400 });
    file_path = `byt-guidelines/${ctx.organizationId}/${id}.pdf`;
    file_name = file.name.slice(0, 300) || "van-ban.pdf";
    const { error: upErr } = await ctx.admin.storage.from(DOCUMENT_FILE_BUCKET).upload(file_path, Buffer.from(await file.arrayBuffer()), { contentType: "application/pdf", upsert: false });
    if (upErr) return NextResponse.json({ error: `Không lưu được file: ${upErr.message}` }, { status: 400 });
  }
  const row = { id, organization_id: ctx.organizationId, doc_no, title, issued_on: issued, replaces_no, scope, scope_note: str(form.get("scope_note"), 1000), group_ids: groupIds, file_bucket: file_path ? DOCUMENT_FILE_BUCKET : null, file_path, file_name, note: str(form.get("note"), 2000), created_by: ctx.user.id };
  const { data, error } = await ctx.admin.from("byt_guideline_doc_updates").insert(row).select(COLS).single();
  if (error) {
    if (file_path) await ctx.admin.storage.from(DOCUMENT_FILE_BUCKET).remove([file_path]);
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  await audit(ctx.admin, ctx.user.id, id, "BYT_GUIDELINE_DOC_ADD", null, { doc_no, replaces_no, scope }, `Thêm văn bản phác đồ ${doc_no}.`);
  return NextResponse.json({ ok: true, update: view(data) });
}

// Gỡ văn bản đã nhập (ẩn, giữ file để tra lại) (bhyt_review.manage).
export async function DELETE(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.manage");
  if (!ctx.ok) return ctx.response;
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Thiếu mã văn bản." }, { status: 400 });
  const { data, error } = await ctx.admin.from("byt_guideline_doc_updates").update({ archived_at: new Date().toISOString() }).eq("organization_id", ctx.organizationId).eq("id", id).is("archived_at", null).select("doc_no").maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  if (!data) return NextResponse.json({ error: "Không thấy văn bản." }, { status: 404 });
  await audit(ctx.admin, ctx.user.id, id, "BYT_GUIDELINE_DOC_ARCHIVE", { doc_no: data.doc_no }, null, `Gỡ văn bản phác đồ ${data.doc_no}.`);
  return NextResponse.json({ ok: true });
}
