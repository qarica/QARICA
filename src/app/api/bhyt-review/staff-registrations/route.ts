import { NextResponse } from "next/server";
import { bhytApiContext, bhytAudit } from "@/lib/bhyt-review-server";

// Danh sách nhân sự đăng ký KCB BHYT (chỉ mã định danh nghề nghiệp, không họ tên). Đọc: bhyt_review.view; ghi: bhyt_review.manage.
// GET chỉ trả số lượng tổng hợp (không liệt kê mã nhân sự) để giảm phơi bày dữ liệu nhân sự.
export const dynamic = "force-dynamic";
export async function GET() {
  const ctx = await bhytApiContext("bhyt_review.view");
  if (!ctx.ok) return ctx.response;
  const { count, error } = await ctx.admin.from("bhyt_kcb_staff_registrations").select("id", { count: "exact", head: true }).eq("organization_id", ctx.organizationId);
  if (error) return NextResponse.json({ ok: true, available: false, count: 0, note: "Bảng đăng ký nhân sự KCB BHYT chưa được áp dụng trên môi trường này." });
  const meta = await ctx.admin.from("bhyt_kcb_staff_registrations").select("list_completeness,as_of_date").eq("organization_id", ctx.organizationId).limit(1);
  const m = meta.error ? null : ((meta.data ?? [])[0] as { list_completeness?: string; as_of_date?: string | null } | undefined);
  return NextResponse.json({ ok: true, available: true, count: count ?? 0, completeness: m?.list_completeness ?? "UNKNOWN", as_of_date: m?.as_of_date ?? null, kinds_supported: !meta.error }, { headers: { "Cache-Control": "no-store" } });
}

const MAX_ITEMS = 20000;
// Thay toàn bộ danh sách: chèn lô mới (load_id mới) rồi mới xóa các lô cũ → không có thời điểm danh sách rỗng; lỗi chèn thì giữ nguyên danh sách cũ.
export async function PUT(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.manage");
  if (!ctx.ok) return ctx.response;
  const b = await request.json().catch(() => ({}));
  const raw: Record<string, unknown>[] = Array.isArray(b.items) ? b.items : [];
  if (!raw.length) return NextResponse.json({ error: "Danh sách trống." }, { status: 400 });
  if (raw.length > MAX_ITEMS) return NextResponse.json({ error: `Tối đa ${MAX_ITEMS} dòng.` }, { status: 400 });
  const date = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
  const time = (v: unknown) => (typeof v === "string" && /^\d{2}:\d{2}$/.test(v) ? v : null);
  // Mức đầy đủ của danh sách do người nạp xác nhận; mặc định UNKNOWN (không kết luận "chưa đăng ký"). Cột chỉ ghi khi đã áp migration 20261213000006.
  const completeness = ["FULL", "PARTIAL", "UNKNOWN"].includes(String(b.list_completeness)) ? String(b.list_completeness) : "UNKNOWN";
  const asOf = date(b.as_of_date);
  const KINDS = ["REGISTERED", "ON_CALL", "REINFORCE", "ROTATION"];
  const hasMeta = !(await ctx.admin.from("bhyt_kcb_staff_registrations").select("reg_kind,list_completeness,as_of_date").limit(1)).error;
  const withMeta = hasMeta;
  if (!hasMeta && (completeness !== "UNKNOWN" || raw.some((r) => r.kind && r.kind !== "REGISTERED"))) return NextResponse.json({ error: "Chưa áp dụng cập nhật CSDL cho mức đầy đủ/ngoại lệ trực – tăng cường – luân chuyển; chưa thể lưu các thông tin này." }, { status: 409 });
  const loadId = crypto.randomUUID();
  const rows = [];
  for (const [i, r] of raw.entries()) {
    const staff = String(r.staff_code ?? "").trim().slice(0, 40), dept = String(r.his_dept_code ?? "").trim().slice(0, 50);
    if (!staff || !dept) return NextResponse.json({ error: `Dòng ${i + 1}: thiếu mã nhân sự hoặc mã khoa.` }, { status: 400 });
    const wd = Array.isArray(r.weekdays) ? [...new Set((r.weekdays as unknown[]).map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 7))] : [];
    const kind = KINDS.includes(String(r.kind)) ? String(r.kind) : "REGISTERED";
    const from = time(r.daily_from), to = time(r.daily_to);
    const vf = date(r.valid_from), vt = date(r.valid_to);
    if ((from === null) !== (to === null)) return NextResponse.json({ error: `Dòng ${i + 1}: khung giờ phải có đủ giờ bắt đầu và kết thúc.` }, { status: 400 });
    if (vf && vt && vf > vt) return NextResponse.json({ error: `Dòng ${i + 1}: hiệu lực đảo ngược.` }, { status: 400 });
    rows.push({ organization_id: ctx.organizationId, load_id: loadId, staff_code: staff, license_number: r.license_number ? String(r.license_number).trim().slice(0, 60) : null, his_dept_code: dept, scope_code: r.scope_code ? String(r.scope_code).trim().slice(0, 40) : null, daily_from: from, daily_to: to, weekdays: wd, valid_from: vf, valid_to: vt, ...(withMeta ? { reg_kind: kind, list_completeness: completeness, as_of_date: asOf } : {}) });
  }
  for (let i = 0; i < rows.length; i += 1000) {
    const ins = await ctx.admin.from("bhyt_kcb_staff_registrations").insert(rows.slice(i, i + 1000));
    if (ins.error) {
      await ctx.admin.from("bhyt_kcb_staff_registrations").delete().eq("organization_id", ctx.organizationId).eq("load_id", loadId); // dọn phần đã chèn của lô lỗi
      return NextResponse.json({ error: "Không lưu được danh sách; danh sách cũ được giữ nguyên." }, { status: 400 });
    }
  }
  const del = await ctx.admin.from("bhyt_kcb_staff_registrations").delete().eq("organization_id", ctx.organizationId).neq("load_id", loadId);
  if (del.error) return NextResponse.json({ error: "Đã nạp danh sách mới nhưng chưa xóa được danh sách cũ; vui lòng lưu lại." }, { status: 500 });
  await bhytAudit(ctx.admin, ctx.user.id, ctx.organizationId, "BHYT_STAFF_REGISTRATIONS_SAVE", null, { count: rows.length }, "Cập nhật danh sách nhân sự đăng ký KCB BHYT");
  return NextResponse.json({ ok: true, count: rows.length });
}
