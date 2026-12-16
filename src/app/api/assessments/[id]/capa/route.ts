import { NextResponse } from "next/server";
import { ASSESSMENT_CAPA_LINK, capaProblemStatement, capaTitle, isFailedCriterion } from "@/lib/assessment-failure";
import { rpcErrorMessage } from "@/lib/rpc-compat";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CREATE_RPC = "qlcl_create_domain_record_v1";

const LV_TEXT: Record<string, string> = { PASS: "Đạt", FAIL: "Không đạt", NA: "Không áp dụng" };

// POST { criteria_item_id }: tạo một CAPA (nháp) cho tiêu chí Không đạt của đợt và gắn liên kết truy vết.
// Mỗi tiêu chí trong một đợt chỉ có một CAPA: bấm lại sẽ trả về CAPA đã có.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  const [{ data: manage }, { data: canCapa }] = await Promise.all([
    supabase.rpc("has_permission", { p_permission_code: "criteria.manage" }),
    supabase.rpc("can_create_record_type", { p_record_type: "CAPA" }),
  ]);
  if (!manage) return NextResponse.json({ error: "Chỉ người quản lý đánh giá tiêu chí mới tạo CAPA từ đợt." }, { status: 403 });
  if (!canCapa) return NextResponse.json({ error: "Bạn chưa có quyền tạo CAPA." }, { status: 403 });

  const { id: recordId } = await params;
  const body: any = await request.json().catch(() => ({}));
  const itemId = String(body.criteria_item_id || "");
  if (!UUID_RE.test(recordId) || !UUID_RE.test(itemId)) return NextResponse.json({ error: "Thiếu tiêu chí cần tạo CAPA." }, { status: 400 });

  const [{ data: record }, { data: round }] = await Promise.all([
    supabase.from("records").select("id,record_code,title,work_year").eq("id", recordId).eq("record_type", "ASSESSMENT").maybeSingle(),
    supabase.from("assessment_rounds").select("id,criteria_version_id,work_year").eq("record_id", recordId).maybeSingle(),
  ]);
  if (!record || !round) return NextResponse.json({ error: "Không tìm thấy đợt đánh giá." }, { status: 404 });

  const admin: any = createAdminClient();
  const { data: existing } = await admin.from("record_links").select("target_record_id,metadata").eq("source_record_id", recordId).eq("relation_type", ASSESSMENT_CAPA_LINK).contains("metadata", { criteria_item_id: itemId }).limit(1);
  if (existing?.length) {
    const targetId = existing[0].target_record_id;
    const { data: t } = await admin.from("records").select("id,record_code").eq("id", targetId).maybeSingle();
    return NextResponse.json({ ok: true, existed: true, record_id: targetId, record_code: t?.record_code || "" });
  }

  const [{ data: item }, { data: saved }, { data: scope }, { data: setInfo }] = await Promise.all([
    supabase.from("criteria_items").select("id,code,title,criteria_version_id,max_score").eq("id", itemId).maybeSingle(),
    supabase.from("criterion_assessments").select("score,result,leveled_result,note,workflow_status").eq("assessment_round_id", (round as any).id).eq("criteria_item_id", itemId).maybeSingle(),
    supabase.from("assessment_round_criteria").select("lead_department_id").eq("assessment_round_id", (round as any).id).eq("criteria_item_id", itemId).maybeSingle(),
    supabase.from("criteria_set_versions").select("criteria_sets(scoring_model)").eq("id", (round as any).criteria_version_id).maybeSingle(),
  ]);
  if (!item || (item as any).criteria_version_id !== (round as any).criteria_version_id) return NextResponse.json({ error: "Tiêu chí không thuộc đợt này." }, { status: 400 });
  const scale5 = String((setInfo as any)?.criteria_sets?.scoring_model || "") === "LADDER_1_5" || Number((item as any).max_score) === 5;
  const s: any = saved ?? {};
  if (!isFailedCriterion({ leveled: s.leveled_result, result: s.result, score: s.score == null ? null : Number(s.score), scale5 })) {
    return NextResponse.json({ error: "Tiêu chí này chưa được chấm Không đạt nên chưa tạo CAPA." }, { status: 409 });
  }
  const resultText = s.leveled_result ? LV_TEXT[s.leveled_result] ?? s.leveled_result : s.score != null ? `Mức ${Number(s.score)}` : String(s.result || "Không đạt");
  const code = String((item as any).code || "");
  const title = String((item as any).title || "");
  const workYear = Number((round as any).work_year || (record as any).work_year || new Date().getFullYear());

  const { data: tx, error } = await admin.rpc(CREATE_RPC, {
    p_actor_user_id: auth.user.id,
    p_record_type: "CAPA",
    p_title: capaTitle(code, title),
    p_work_year: workYear,
    p_owner_department_id: (scope as any)?.lead_department_id || null,
    p_owner_user_id: null,
    p_fields: { problem_statement: capaProblemStatement({ roundCode: String((record as any).record_code || ""), roundTitle: String((record as any).title || ""), code, title, resultText, note: s.note }), priority: "NORMAL" },
  });
  if (error) return NextResponse.json({ error: rpcErrorMessage(error, "Không tạo được CAPA.") }, { status: 409 });
  const capaRecordId = typeof tx?.record_id === "string" ? tx.record_id : null;
  const capaCode = typeof tx?.record_code === "string" ? tx.record_code : "";
  if (!capaRecordId) return NextResponse.json({ error: "Kết quả tạo CAPA không hợp lệ." }, { status: 409 });

  const { error: linkError } = await admin.from("record_links").insert({ source_record_id: recordId, target_record_id: capaRecordId, relation_type: ASSESSMENT_CAPA_LINK, metadata: { criteria_item_id: itemId, criterion_code: code }, created_by: auth.user.id });
  if (linkError) return NextResponse.json({ ok: true, record_id: capaRecordId, record_code: capaCode, warning: "Đã tạo CAPA nhưng chưa gắn được liên kết với tiêu chí." });
  return NextResponse.json({ ok: true, record_id: capaRecordId, record_code: capaCode });
}
