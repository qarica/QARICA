import { NextResponse } from "next/server";
import { bhytApiContext, bhytAudit } from "@/lib/bhyt-review-server";
import { fetchAllRows } from "@/lib/bhyt-async";

// Mã khoa trong dữ liệu HIS/XML (MA_KHOA) ↔ khoa của tổ chức. Đọc: bhyt_review.view; ghi: bhyt_review.manage.
export async function GET() {
  const ctx = await bhytApiContext("bhyt_review.view");
  if (!ctx.ok) return ctx.response;
  const { data, error } = await ctx.admin.from("bhyt_department_codes").select("his_code,department_id,his_name,kind,exam_tables,beds_approved,beds_actual,beds_hstc,beds_hscc,effective_from,effective_to,facility_code").eq("organization_id", ctx.organizationId).order("his_code");
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, items: data ?? [] });
}

// Thay toàn bộ danh sách: { items: [{ his_code, department_id }] }.
export async function PUT(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.manage");
  if (!ctx.ok) return ctx.response;
  const b = await request.json().catch(() => ({}));
  const raw: Record<string, unknown>[] = Array.isArray(b.items) ? b.items : [];
  if (raw.length > 500) return NextResponse.json({ error: "Tối đa 500 mã khoa." }, { status: 400 });
  const int = (v: unknown) => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? null : Math.max(0, Math.min(100000, Math.round(Number(v)))));
  const date = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
  const items = raw.map((i) => ({
    his_code: String(i.his_code ?? "").trim().slice(0, 40), department_id: i.department_id ? String(i.department_id) : null, his_name: i.his_name ? String(i.his_name).trim().slice(0, 200) : null,
    kind: i.kind === "CHUYEN_KHOA" ? "CHUYEN_KHOA" : "KHOA", exam_tables: int(i.exam_tables), beds_approved: int(i.beds_approved), beds_actual: int(i.beds_actual), beds_hstc: int(i.beds_hstc), beds_hscc: int(i.beds_hscc),
    effective_from: date(i.effective_from), effective_to: date(i.effective_to), facility_code: i.facility_code ? String(i.facility_code).trim().slice(0, 20) : null,
  })).filter((i) => i.his_code);
  const seen = new Set<string>();
  for (const i of items) { const k = i.his_code.toLowerCase(); if (seen.has(k)) return NextResponse.json({ error: `Mã khoa "${i.his_code}" bị trùng.` }, { status: 400 }); seen.add(k); }
  const { data: deps } = await ctx.admin.from("departments").select("id").eq("organization_id", ctx.organizationId);
  const ok = new Set((deps ?? []).map((d: any) => d.id as string));
  if (items.some((i) => i.department_id && !ok.has(i.department_id))) return NextResponse.json({ error: "Có khoa không thuộc tổ chức." }, { status: 400 });
  // Ưu tiên RPC nguyên tử (migration 20261213000007); nếu hàm chưa có trên CSDL thì dùng phương án sao lưu–khôi phục bên dưới.
  const rpc = await ctx.admin.rpc("bhyt_replace_department_codes", { p_org: ctx.organizationId, p_items: items });
  if (!rpc.error) {
    await bhytAudit(ctx.admin, ctx.user.id, ctx.organizationId, "BHYT_DEPARTMENT_CODES_SAVE", null, { count: items.length, atomic: true, items: items.map((i) => ({ his_code: i.his_code, department_id: i.department_id })) }, "Cập nhật mã khoa HIS ↔ khoa.");
    return NextResponse.json({ ok: true, count: items.length });
  }
  const rpcMissing = /could not find the function|function .* does not exist|schema cache/i.test(rpc.error.message);
  if (!rpcMissing) return NextResponse.json({ error: rpc.error.message }, { status: 400 });
  // Không có giao dịch qua PostgREST: chụp lại cấu hình cũ trước khi xóa; nếu bước chèn lỗi thì khôi phục để không mất cấu hình (giảm rủi ro; chưa nguyên tử tuyệt đối khi tiến trình chết giữa chừng).
  let backup: Record<string, unknown>[];
  try { backup = await fetchAllRows<Record<string, unknown>>("cấu hình mã khoa hiện có", (a, b) => ctx.admin.from("bhyt_department_codes").select("*").eq("organization_id", ctx.organizationId).order("id").range(a, b)); }
  catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : "Không tải được cấu hình mã khoa hiện có." }, { status: 500 }); }
  const del = await ctx.admin.from("bhyt_department_codes").delete().eq("organization_id", ctx.organizationId);
  if (del.error) return NextResponse.json({ error: del.error.message }, { status: 400 });
  if (items.length) {
    const ins = await ctx.admin.from("bhyt_department_codes").insert(items.map((i) => ({ ...i, organization_id: ctx.organizationId })));
    if (ins.error) {
      const restored = backup.length ? await ctx.admin.from("bhyt_department_codes").insert(backup) : { error: null };
      return NextResponse.json({ error: `${ins.error.message}${restored.error ? " — KHÔNG khôi phục được cấu hình cũ, hãy nhập lại." : " Cấu hình cũ đã được giữ nguyên."}` }, { status: 400 });
    }
  }
  await bhytAudit(ctx.admin, ctx.user.id, ctx.organizationId, "BHYT_DEPARTMENT_CODES_SAVE", null, { count: items.length, items: items.map((i) => ({ his_code: i.his_code, department_id: i.department_id })) }, "Cập nhật mã khoa HIS ↔ khoa.");
  return NextResponse.json({ ok: true, count: items.length });
}
