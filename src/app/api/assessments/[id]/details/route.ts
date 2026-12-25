import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchAllIn } from "@/lib/paging";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ACCESS = ["criteria.view", "criteria.assess", "criteria.review", "criteria.manage"];
const MAX_IDS = 600;

/**
 * Nội dung chi tiết các tiêu chí của nhóm đang chấm: tên tiêu chí, ghi chú đã lưu trong kỳ, cách kiểm tra, minh chứng gợi ý.
 * Trang đánh giá chỉ gửi phần cần cho số tổng (cho nhẹ); màn chấm gọi route này khi bấm Chấm điểm.
 * Body: { ids: string[] } (mã criteria_items). Đọc theo quyền của người dùng (RLS), không ghi gì.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id: recordId } = await params;
  if (!UUID.test(recordId)) return NextResponse.json({ error: "Mã kỳ không hợp lệ." }, { status: 400 });
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  const perms = await Promise.all(ACCESS.map((p) => supabase.rpc("has_permission", { p_permission_code: p })));
  if (!perms.some((r) => r.data === true)) return NextResponse.json({ error: "Bạn chưa có quyền xem tiêu chí." }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const raw: unknown[] = Array.isArray((body as any)?.ids) ? (body as any).ids : [];
  const ids = Array.from(new Set(raw.map((x) => String(x).trim()).filter((x) => UUID.test(x)))).slice(0, MAX_IDS);
  if (!ids.length) return NextResponse.json({ items: {} });
  const { data: round } = await supabase.from("assessment_rounds").select("id").eq("record_id", recordId).maybeSingle();
  if (!round) return NextResponse.json({ error: "Không tìm thấy kỳ đánh giá." }, { status: 404 });
  const [crit, notes] = await Promise.all([
    fetchAllIn(ids, (part, from, to) => supabase.from("criteria_items").select("id,title,assessment_method,evidence_hint").in("id", part).range(from, to)),
    fetchAllIn(ids, (part, from, to) => supabase.from("criterion_assessments").select("criteria_item_id,note").eq("assessment_round_id", (round as any).id).in("criteria_item_id", part).range(from, to)),
  ]);
  if (crit.error || notes.error) return NextResponse.json({ error: "Không tải được nội dung tiêu chí." }, { status: 500 });
  const noteMap = new Map((notes.data ?? []).map((r: any) => [String(r.criteria_item_id), String(r.note || "")]));
  const items: Record<string, { name: string; comment: string; method: string; evidenceHint: string }> = {};
  for (const r of (crit.data ?? []) as any[]) {
    const k = String(r.id);
    items[k] = { name: String(r.title || ""), comment: noteMap.get(k) ?? "", method: String(r.assessment_method || ""), evidenceHint: String(r.evidence_hint || "") };
  }
  // Ghi chú đổi theo lần lưu nên không cho trình duyệt dùng lại bản cũ.
  return NextResponse.json({ items }, { headers: { "Cache-Control": "private, no-store" } });
}
