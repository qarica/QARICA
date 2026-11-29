import { NextResponse } from "next/server";
import { journalLabel, journalSummary } from "@/lib/lab-supplies-period";
import { labSuppliesContext } from "@/lib/lab-supplies-api";

// Nhật ký sổ kho: mọi sự kiện làm thay đổi sổ (nhập/xuất/kiểm kê, chốt kỳ, mở lại kỳ, nhập Excel, chuẩn hóa dữ liệu).
// Đọc từ audit_logs của các bảng lab_supply_* — chỉ đọc, không có thao tác sửa/xóa nhật ký.
export async function GET(request: Request) {
  const ctx = await labSuppliesContext("lab_supplies.view");
  if (!ctx.ok) return ctx.response;
  const params = new URL(request.url).searchParams;
  const page = Math.max(1, Math.floor(Number(params.get("page"))) || 1);
  const pageSize = Math.min(Math.max(Math.floor(Number(params.get("page_size"))) || 50, 10), 100);
  const type = (params.get("type") || "").trim();

  let query = ctx.admin
    .from("audit_logs")
    .select("id,created_at,actor_user_id,action_type,table_name,old_value,new_value,reason", { count: "exact" })
    .like("action_type", "LAB_SUPPLY_%")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1);
  if (type) query = query.eq("action_type", type);
  const { data, count, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  const rows = (data ?? []) as any[];
  const ids = Array.from(new Set(rows.map((r) => r.actor_user_id).filter(Boolean)));
  const profiles = ids.length ? await ctx.admin.from("profiles").select("user_id,full_name,email,organization_id").in("user_id", ids) : { data: [] as any[] };
  const info = new Map<string, { name: string; org: string | null }>(((profiles.data ?? []) as any[]).map((p) => [p.user_id, { name: p.full_name || p.email || "", org: p.organization_id }]));
  // Người thực hiện thuộc tổ chức khác thì không hiện; dòng hệ thống (không có người) là thay đổi dữ liệu qua migration.
  const visible = rows.filter((r) => !r.actor_user_id || info.get(r.actor_user_id)?.org === ctx.organizationId);
  return NextResponse.json({
    ok: true,
    total: count ?? visible.length,
    page,
    page_size: pageSize,
    events: visible.map((r) => ({
      id: r.id,
      created_at: r.created_at,
      action_type: r.action_type,
      label: journalLabel(r.action_type),
      actor_name: r.actor_user_id ? info.get(r.actor_user_id)?.name || "—" : "Quản trị hệ thống",
      summary: journalSummary(r.action_type, r.old_value, r.new_value, r.reason),
    })),
  });
}
