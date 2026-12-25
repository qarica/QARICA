import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ACCESS = ["criteria.view", "criteria.assess", "criteria.review", "criteria.manage"];

/** Cách kiểm tra & minh chứng gợi ý của các tiêu chí đang mở trên màn chấm (tải riêng để trang đánh giá nhẹ). */
export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  const perms = await Promise.all(ACCESS.map((p) => supabase.rpc("has_permission", { p_permission_code: p })));
  if (!perms.some((r) => r.data === true)) return NextResponse.json({ error: "Bạn chưa có quyền xem tiêu chí." }, { status: 403 });
  const ids = Array.from(new Set(String(new URL(request.url).searchParams.get("ids") || "").split(",").map((x) => x.trim()).filter((x) => UUID.test(x)))).slice(0, 200);
  if (!ids.length) return NextResponse.json({ hints: {} });
  const { data, error } = await supabase.from("criteria_items").select("id,assessment_method,evidence_hint").in("id", ids);
  if (error) return NextResponse.json({ error: "Không tải được gợi ý." }, { status: 500 });
  const hints: Record<string, { method: string; evidenceHint: string }> = {};
  for (const r of (data ?? []) as any[]) hints[String(r.id)] = { method: String(r.assessment_method || ""), evidenceHint: String(r.evidence_hint || "") };
  return NextResponse.json({ hints }, { headers: { "Cache-Control": "private, max-age=300" } });
}
