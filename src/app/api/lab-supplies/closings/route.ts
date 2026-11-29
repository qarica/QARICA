import { NextResponse } from "next/server";
import { isIsoDate } from "@/lib/lab-supplies";
import { clean, cleanOrNull, labSuppliesContext, writeAudit } from "@/lib/lab-supplies-api";

export async function GET() {
  const ctx = await labSuppliesContext("lab_supplies.view");
  if (!ctx.ok) return ctx.response;
  const [closingsRes, reopenRes] = await Promise.all([
    ctx.admin
      .from("lab_supply_period_closings")
      .select("id,period_start,period_end,note,created_by,created_at")
      .eq("organization_id", ctx.organizationId)
      .order("period_end", { ascending: false })
      .limit(60),
    // Lịch sử mở lại kỳ (bất biến) để sổ đã chốt luôn truy vết được ai đã mở lại, lúc nào, vì sao.
    ctx.admin
      .from("lab_supply_period_reopenings")
      .select("id,period_end,reason,closed_by,closed_at,reopened_by,reopened_at")
      .eq("organization_id", ctx.organizationId)
      .order("reopened_at", { ascending: false })
      .limit(60),
  ]);
  if (closingsRes.error) return NextResponse.json({ error: closingsRes.error.message }, { status: 400 });
  const closings = (closingsRes.data ?? []) as any[];
  const reopenings = (reopenRes.data ?? []) as any[];
  const ids = Array.from(new Set([...closings.map((c) => c.created_by), ...reopenings.flatMap((r) => [r.closed_by, r.reopened_by])].filter(Boolean)));
  const profiles = ids.length ? await ctx.admin.from("profiles").select("user_id,full_name,email").in("user_id", ids) : { data: [] as any[] };
  const name = new Map<string, string>(((profiles.data ?? []) as any[]).map((p) => [p.user_id, p.full_name || p.email || ""]));
  return NextResponse.json({
    ok: true,
    closings: closings.map((c) => ({ ...c, created_by_name: name.get(c.created_by) || "" })),
    reopenings: reopenings.map((r) => ({ ...r, closed_by_name: name.get(r.closed_by) || "", reopened_by_name: name.get(r.reopened_by) || "" })),
  });
}

// Chốt kỳ đến ngày period_end: sau đó không ghi thêm phiếu có ngày <= period_end
// (hàm RPC kiểm tra nguyên tử). Chốt kỳ không xóa/sửa được.
export async function POST(request: Request) {
  const ctx = await labSuppliesContext("lab_supplies.manage");
  if (!ctx.ok) return ctx.response;
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const periodEnd = clean(body.period_end);
  if (!isIsoDate(periodEnd)) return NextResponse.json({ error: "Ngày chốt kỳ không hợp lệ." }, { status: 400 });
  const periodStartRaw = clean(body.period_start);
  if (periodStartRaw && !isIsoDate(periodStartRaw)) return NextResponse.json({ error: "Ngày bắt đầu kỳ không hợp lệ." }, { status: 400 });

  const { data, error } = await ctx.admin.rpc("qlcl_lab_supply_close_period_v1", {
    p_organization_id: ctx.organizationId,
    p_actor_user_id: ctx.userId,
    p_period_end: periodEnd,
    p_note: cleanOrNull(body.note),
    // Chỉ dùng cho kỳ chốt ĐẦU TIÊN; các kỳ sau hàm RPC tự nối liền sau kỳ trước.
    p_period_start: periodStartRaw || null,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await writeAudit(ctx.admin, ctx.userId, "lab_supply_period_closings", (data as { closing_id?: string })?.closing_id ?? null, "LAB_SUPPLY_CLOSE_PERIOD", { period_end: periodEnd, period_start: periodStartRaw || null }, "Chốt kỳ kho hóa chất/VTYT xét nghiệm.");
  return NextResponse.json({ ok: true, result: data });
}
