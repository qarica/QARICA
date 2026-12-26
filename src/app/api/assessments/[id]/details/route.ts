import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchAllIn } from "@/lib/paging";
import { UUID_RE, cleanDetailKeys, resolveDetailKeys } from "@/lib/tccs-details";

const ACCESS = ["criteria.view", "criteria.assess", "criteria.review", "criteria.manage"];
const MAX_KEYS = 600;
const COLS = "id,code,title,assessment_method,evidence_hint";

/**
 * Nội dung chi tiết các tiêu chí của nhóm đang chấm: mã CSDL, tên tiêu chí, ghi chú đã lưu trong kỳ, cách kiểm tra, minh chứng gợi ý.
 * Trang đánh giá chỉ gửi phần cần cho số tổng và dùng mã tiêu chí làm khóa (cho nhẹ); màn chấm gọi route này khi bấm Chấm điểm.
 * Body: { keys: string[] }: mã tiêu chí (1.1.1-01) hoặc mã CSDL. Mỗi khóa được đối chiếu trong phạm vi đúng kỳ này,
 * nên thứ tự hay phiên bản bộ tiêu chí thay đổi cũng không gắn nhầm. Đọc theo quyền người dùng (RLS), không ghi gì.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id: recordId } = await params;
  if (!UUID_RE.test(recordId)) return NextResponse.json({ error: "Mã kỳ không hợp lệ." }, { status: 400 });
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const { keys, ids, codes } = cleanDetailKeys((body as any)?.keys ?? (body as any)?.ids, MAX_KEYS);
  const [perms, roundRes, byCode, byId] = await Promise.all([
    Promise.all(ACCESS.map((p) => supabase.rpc("has_permission", { p_permission_code: p }))),
    supabase.from("assessment_rounds").select("id").eq("record_id", recordId).maybeSingle(),
    codes.length ? fetchAllIn(codes, (part, from, to) => supabase.from("criteria_items").select(COLS).eq("item_type", "SUBITEM").in("code", part).range(from, to)) : Promise.resolve({ data: [], error: null }),
    ids.length ? fetchAllIn(ids, (part, from, to) => supabase.from("criteria_items").select(COLS).in("id", part).range(from, to)) : Promise.resolve({ data: [], error: null }),
  ]);
  if (!perms.some((r) => r.data === true)) return NextResponse.json({ error: "Bạn chưa có quyền xem tiêu chí." }, { status: 403 });
  const round = roundRes.data as { id: string } | null;
  if (!round) return NextResponse.json({ error: "Không tìm thấy kỳ đánh giá." }, { status: 404 });
  if (!keys.length) return NextResponse.json({ items: {} });
  if (byCode.error || byId.error) return NextResponse.json({ error: "Không tải được nội dung tiêu chí." }, { status: 500 });
  const candidates = [...(byCode.data ?? []), ...(byId.data ?? [])].map((r: any) => ({ id: String(r.id), code: String(r.code || ""), title: String(r.title || ""), method: String(r.assessment_method || ""), hint: String(r.evidence_hint || "") }));
  const candIds = Array.from(new Set(candidates.map((c) => c.id)));
  if (!candIds.length) return NextResponse.json({ items: {} }, { headers: { "Cache-Control": "private, no-store" } });
  const [scope, notes] = await Promise.all([
    fetchAllIn(candIds, (part, from, to) => supabase.from("assessment_round_criteria").select("criteria_item_id").eq("assessment_round_id", round.id).in("criteria_item_id", part).range(from, to)),
    fetchAllIn(candIds, (part, from, to) => supabase.from("criterion_assessments").select("criteria_item_id,note").eq("assessment_round_id", round.id).in("criteria_item_id", part).range(from, to)),
  ]);
  if (scope.error || notes.error) return NextResponse.json({ error: "Không tải được nội dung tiêu chí." }, { status: 500 });
  const inScope = new Set((scope.data ?? []).map((r: any) => String(r.criteria_item_id)));
  const noteMap = new Map((notes.data ?? []).map((r: any) => [String(r.criteria_item_id), String(r.note || "")]));
  const resolved = resolveDetailKeys(keys, candidates, inScope);
  const items: Record<string, { id: string; code: string; name: string; comment: string; method: string; evidenceHint: string }> = {};
  for (const [k, c] of resolved) items[k] = { id: c.id, code: c.code, name: c.title, comment: noteMap.get(c.id) ?? "", method: c.method, evidenceHint: c.hint };
  // Ghi chú đổi theo lần lưu nên không cho trình duyệt dùng lại bản cũ.
  return NextResponse.json({ items }, { headers: { "Cache-Control": "private, no-store" } });
}
