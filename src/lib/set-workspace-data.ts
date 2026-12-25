// Nạp dữ liệu cho màn chấm chung của các bộ tiêu chí ngoài TCCS. Cùng nguồn với hồ sơ đợt
// (assessment_round_criteria, criterion_assessments, criteria_items) và cùng quy tắc phạm vi: người chỉ tự đánh giá
// chỉ thấy tiêu chí giao cho khoa mình. Chỉ đọc; lưu vẫn qua /api/assessments/[id]/criteria.
import { createClient } from "@/lib/supabase/server";
import { fetchAllIn as selectAllIn, fetchAllPages as selectAllRows } from "@/lib/paging";
import type { UserContext } from "@/lib/types";
import { tccsPerms, type TccsRoundOption } from "@/lib/tccs-workspace-data";
import { setByCode, type SetDef, type SetItem } from "@/lib/set-workspace";

async function versionIdsOf(supabase: Awaited<ReturnType<typeof createClient>>, code: string) {
  const { data: sets } = await supabase.from("criteria_sets").select("id").eq("code", code);
  const setIds = (sets ?? []).map((s: any) => s.id);
  if (!setIds.length) return [] as { id: string; status: string; published_at: string | null }[];
  const { data: versions } = await supabase.from("criteria_set_versions").select("id,status,published_at").in("criteria_set_id", setIds);
  return (versions ?? []) as { id: string; status: string; published_at: string | null }[];
}

/** Các kỳ của một bộ (mới nhất trước). Kỳ đã hủy vẫn liệt kê để xem lại. */
export async function loadSetRounds(code: string): Promise<TccsRoundOption[]> {
  const supabase = await createClient();
  const versionIds = (await versionIdsOf(supabase, code)).map((v) => v.id);
  if (!versionIds.length) return [];
  const { data: rounds } = await supabase.from("assessment_rounds").select("record_id,workflow_status,start_date").in("criteria_version_id", versionIds).limit(500);
  const ids = (rounds ?? []).map((r: any) => r.record_id).filter(Boolean);
  if (!ids.length) return [];
  const { data: recs } = await supabase.from("records").select("id,record_code,title,lifecycle_status,created_at").in("id", ids);
  const recMap = new Map((recs ?? []).map((r: any) => [r.id, r]));
  const created = (r: any) => String((recMap.get(r.record_id) as any)?.created_at || "");
  return (rounds ?? []).filter((r: any) => recMap.has(r.record_id)).sort((a: any, b: any) => created(b).localeCompare(created(a))).map((r: any) => {
    const rec: any = recMap.get(r.record_id);
    return { id: r.record_id, code: String(rec.record_code || ""), title: String(rec.title || ""), date: r.start_date || null, status: String(r.workflow_status || ""), cancelled: rec.lifecycle_status === "CANCELLED" };
  });
}

/** Bản đã phát hành mới nhất của một bộ (để mở kỳ mới). */
export async function loadSetPublishedVersion(code: string): Promise<string | null> {
  const supabase = await createClient();
  const v = (await versionIdsOf(supabase, code)).filter((x) => x.status === "PUBLISHED").sort((a, b) => String(b.published_at || "").localeCompare(String(a.published_at || "")));
  return v[0]?.id ?? null;
}

export type SetRoundData = {
  id: string; code: string; title: string; date: string | null; workflowStatus: string; cancelled: boolean;
  set: SetDef; items: SetItem[]; scopeNote: string | null;
};

/** Nạp một kỳ của bộ ngoài TCCS; trả null nếu không phải kỳ đánh giá hoặc bộ không thuộc danh sách. */
export async function loadSetRound(user: UserContext, recordId: string): Promise<SetRoundData | null> {
  const supabase = await createClient();
  const [{ data: rec }, { data: round }] = await Promise.all([
    supabase.from("records").select("id,record_code,title,lifecycle_status,record_type").eq("id", recordId).maybeSingle(),
    supabase.from("assessment_rounds").select("id,workflow_status,criteria_version_id,start_date").eq("record_id", recordId).maybeSingle(),
  ]);
  if (!rec || !round || (rec as any).record_type !== "ASSESSMENT" || !(round as any).criteria_version_id) return null;
  const { data: setInfo } = await supabase.from("criteria_set_versions").select("criteria_sets(code)").eq("id", (round as any).criteria_version_id).maybeSingle();
  const set = setByCode(String((setInfo as any)?.criteria_sets?.code || ""));
  if (!set) return null;
  const perms = tccsPerms(user);
  const restricted = !perms.canManage && !perms.canReview;
  const [{ data: scopeRows }, { data: saved }, { data: depts }, meRes] = await Promise.all([
    selectAllRows((from, to) => supabase.from("assessment_round_criteria").select("criteria_item_id,criterion_id,applicability_status,lead_department_id,support_department_ids").eq("assessment_round_id", (round as any).id).order("criteria_item_id").range(from, to)),
    selectAllRows((from, to) => supabase.from("criterion_assessments").select("criteria_item_id,note,workflow_status,leveled_result,score").eq("assessment_round_id", (round as any).id).order("criteria_item_id").range(from, to)),
    supabase.from("departments").select("id,name,short_name").eq("is_active", true),
    restricted ? supabase.from("profiles").select("primary_department_id,department_id").eq("user_id", user.id).maybeSingle() : Promise.resolve({ data: null as any }),
  ]);
  const ids = Array.from(new Set((scopeRows ?? []).map((x: any) => x.criteria_item_id || x.criterion_id).filter(Boolean))) as string[];
  const { data: crit } = ids.length
    ? await selectAllIn(ids, (part, from, to) => supabase.from("criteria_items").select("id,code,title,sequence_no,item_type,maturity_level,max_score,is_bonus,standard_code,standard_name,chapter_name,part_name,assessment_method,evidence_hint").in("id", part).order("sequence_no").range(from, to))
    : { data: [] as any[] };
  // Bộ chấm điểm theo tiêu chí (83 TC): tiểu mục theo mức là gợi ý chấm, chỉ để đọc.
  const guideByParent = new Map<string, { level: number | null; text: string }[]>();
  if (set.mode === "SCORE" && ids.length) {
    const { data: subs } = await selectAllIn(ids, (part, from, to) => supabase.from("criteria_items").select("parent_criteria_item_id,title,maturity_level,sequence_no").in("parent_criteria_item_id", part).order("sequence_no").range(from, to));
    for (const g of (subs ?? []) as any[]) {
      const arr = guideByParent.get(g.parent_criteria_item_id) ?? [];
      arr.push({ level: g.maturity_level ?? null, text: String(g.title || "") });
      guideByParent.set(g.parent_criteria_item_id, arr);
    }
  }
  const savedMap = new Map((saved ?? []).map((x: any) => [x.criteria_item_id, x]));
  const scopeMap = new Map((scopeRows ?? []).map((x: any) => [x.criteria_item_id || x.criterion_id, x]));
  const deptMap = new Map((depts ?? []).map((d: any) => [d.id, String(d.short_name || d.name || "")]));
  let myDept = "";
  if (restricted) { const me = (meRes as any)?.data; myDept = me?.primary_department_id || me?.department_id || ""; }
  const items: SetItem[] = [];
  for (const c of (crit ?? []) as any[]) {
    // Bộ chấm điểm: chỉ dòng tiêu chí; bộ Đạt/Không đạt (2.0, KSNK): chỉ tiểu mục.
    if (set.mode === "SCORE" ? c.item_type === "SUBITEM" : c.item_type !== "SUBITEM") continue;
    const sc: any = scopeMap.get(c.id) ?? {};
    if (restricted) {
      const sup: string[] = Array.isArray(sc.support_department_ids) ? sc.support_department_ids : [];
      if (!myDept || (sc.lead_department_id !== myDept && !sup.includes(myDept))) continue;
    }
    const s: any = savedMap.get(c.id) ?? {};
    const lv = String(s.leveled_result || "").toUpperCase();
    const isScore = set.mode === "SCORE";
    items.push({
      id: String(c.id), code: String(c.code || ""), name: String(c.title || ""),
      standardCode: isScore ? String(c.code || "") : String(c.standard_code || c.code || ""),
      standardName: isScore ? String(c.title || "") : String(c.standard_name || ""),
      chapter: String(c.chapter_name || c.part_name || ""),
      level: c.maturity_level == null ? null : Number(c.maturity_level),
      applicable: String(sc.applicability_status || "APPLICABLE") !== "NOT_APPLICABLE",
      leveled: (["PASS", "FAIL", "NA"].includes(lv) ? lv : "") as SetItem["leveled"],
      score: s.score == null || s.score === "" ? null : Number(s.score),
      maxScore: c.max_score == null ? null : Number(c.max_score),
      bonus: c.is_bonus === true,
      comment: String(s.note || ""), status: String(s.workflow_status || "NOT_STARTED"),
      dept: sc.lead_department_id ? (deptMap.get(sc.lead_department_id) || "") : "",
      method: String(c.assessment_method || ""), evidenceHint: String(c.evidence_hint || ""),
      guide: guideByParent.get(c.id),
    });
  }
  const scopeNote = !restricted ? null
    : !myDept ? "Tài khoản của bạn chưa được gắn khoa/phòng nên chưa có tiêu chí nào để chấm. Liên hệ quản trị để gắn khoa/phòng."
    : items.length === 0 ? "Kỳ này chưa phân công tiêu chí nào cho khoa/phòng của bạn." : `Bạn đang xem ${items.length.toLocaleString("vi-VN")} tiêu chí được giao cho khoa/phòng của mình.`;
  return {
    id: recordId, code: String((rec as any).record_code || ""), title: String((rec as any).title || ""), date: (round as any).start_date || null,
    workflowStatus: String((round as any).workflow_status || ""), cancelled: (rec as any).lifecycle_status === "CANCELLED", set, items, scopeNote,
  };
}
