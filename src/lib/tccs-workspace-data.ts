import { createClient } from "@/lib/supabase/server";
import { fetchAllIn as selectAllIn, fetchAllPages as selectAllRows } from "@/lib/paging";
import type { UserContext } from "@/lib/types";
import type { TccsItem } from "@/lib/tccs-workspace";
import { ASSESSMENT_CAPA_LINK } from "@/lib/assessment-failure";
import { setByCode } from "@/lib/set-workspace";

export const TCCS_SET_CODE = "TCCS-01-2026-BYT";
const ACCESS = ["criteria.view", "criteria.assess", "criteria.review", "criteria.manage"];

export type TccsRoundOption = { id: string; code: string; title: string; date: string | null; status: string; cancelled: boolean };
export type TccsPerms = { canView: boolean; canAssess: boolean; canManage: boolean; canReview: boolean };

export function tccsPerms(user: UserContext): TccsPerms {
  const p = user.permissions;
  const canManage = p.includes("criteria.manage");
  return { canView: ACCESS.some((x) => p.includes(x)), canAssess: canManage || p.includes("criteria.assess"), canManage, canReview: canManage || p.includes("criteria.review") };
}

/** Các kỳ đánh giá TCCS 01:2026 (mới nhất trước). Kỳ đã hủy vẫn liệt kê để xem lại, ghi rõ "đã hủy". */
export async function loadTccsRounds(): Promise<TccsRoundOption[]> {
  const supabase = await createClient();
  const { data: sets } = await supabase.from("criteria_sets").select("id").eq("code", TCCS_SET_CODE);
  const setIds = (sets ?? []).map((s: any) => s.id);
  if (!setIds.length) return [];
  const { data: versions } = await supabase.from("criteria_set_versions").select("id").in("criteria_set_id", setIds);
  const versionIds = (versions ?? []).map((v: any) => v.id);
  if (!versionIds.length) return [];
  const { data: rounds } = await supabase.from("assessment_rounds").select("record_id,workflow_status,start_date").in("criteria_version_id", versionIds).limit(500);
  const ids = (rounds ?? []).map((r: any) => r.record_id).filter(Boolean);
  if (!ids.length) return [];
  const { data: recs } = await supabase.from("records").select("id,record_code,title,lifecycle_status,created_at").in("id", ids);
  const recMap = new Map((recs ?? []).map((r: any) => [r.id, r]));
  // assessment_rounds không có created_at: xếp kỳ mới nhất trước theo ngày tạo hồ sơ.
  const created = (r: any) => String((recMap.get(r.record_id) as any)?.created_at || "");
  return (rounds ?? []).filter((r: any) => recMap.has(r.record_id)).sort((a: any, b: any) => created(b).localeCompare(created(a))).map((r: any) => {
    const rec: any = recMap.get(r.record_id);
    return { id: r.record_id, code: String(rec.record_code || ""), title: String(rec.title || ""), date: r.start_date || null, status: String(r.workflow_status || ""), cancelled: rec.lifecycle_status === "CANCELLED" };
  });
}

export type OtherSetLink = { code: string; label: string; href: string; rounds: number };
const OTHER_SETS: { code: string; label: string }[] = [
  { code: "83TC-BYT", label: "83 tiêu chí (BYT)" },
  { code: "BV2.0-2026", label: "Bộ tiêu chí 2.0" },
  { code: "48TC-KSK-SYT", label: "48 tiêu chí KSK (SYT)" },
  { code: "KSNK-LAO-2026", label: "KSNK – Lao" },
];
/**
 * Lối vào các bộ tiêu chí khác ngay trên màn đánh giá: mỗi bộ trỏ tới kỳ chưa hủy mới nhất (Hồ sơ kỳ, nơi chấm bộ đó),
 * chưa có kỳ thì trỏ danh sách Tự đánh giá để mở đợt.
 */
export async function loadOtherSetLinks(): Promise<OtherSetLink[]> {
  const supabase = await createClient();
  const { data: sets } = await supabase.from("criteria_sets").select("id,code,name").in("code", OTHER_SETS.map((x) => x.code));
  const setIds = (sets ?? []).map((x: any) => x.id);
  const { data: versions } = setIds.length ? await supabase.from("criteria_set_versions").select("id,criteria_set_id").in("criteria_set_id", setIds) : { data: [] as any[] };
  const vToSet = new Map((versions ?? []).map((v: any) => [v.id, v.criteria_set_id]));
  const { data: rounds } = vToSet.size ? await supabase.from("assessment_rounds").select("record_id,criteria_version_id").in("criteria_version_id", [...vToSet.keys()]).limit(1000) : { data: [] as any[] };
  const ids = (rounds ?? []).map((r: any) => r.record_id).filter(Boolean);
  const { data: recs } = ids.length ? await supabase.from("records").select("id,lifecycle_status,created_at").in("id", ids) : { data: [] as any[] };
  const recMap = new Map((recs ?? []).map((r: any) => [r.id, r]));
  const setCode = new Map((sets ?? []).map((x: any) => [x.id, String(x.code)]));
  return OTHER_SETS.map((o) => {
    const mine = (rounds ?? []).filter((r: any) => setCode.get(vToSet.get(r.criteria_version_id)) === o.code && recMap.has(r.record_id) && (recMap.get(r.record_id) as any).lifecycle_status !== "CANCELLED")
      .sort((a: any, b: any) => String((recMap.get(b.record_id) as any).created_at).localeCompare(String((recMap.get(a.record_id) as any).created_at)));
    // Cùng khung màn chấm (anh chọn 25/12/2026): nút bộ mở /tccs/bo/<bộ>, trang đó tự vào kỳ mới nhất.
    const slug = setByCode(o.code)?.slug;
    return { code: o.code, label: o.label, href: slug ? `/tccs/bo/${slug}` : mine[0] ? `/assessments/${mine[0].record_id}` : "/assessments", rounds: mine.length };
  });
}

/** Bản đã phát hành mới nhất của bộ TCCS (để mở kỳ mới). */
export async function loadTccsPublishedVersion(): Promise<string | null> {
  const supabase = await createClient();
  const { data: sets } = await supabase.from("criteria_sets").select("id").eq("code", TCCS_SET_CODE).eq("is_active", true);
  const setIds = (sets ?? []).map((s: any) => s.id);
  if (!setIds.length) return null;
  const { data: v } = await supabase.from("criteria_set_versions").select("id").in("criteria_set_id", setIds).eq("status", "PUBLISHED").order("published_at", { ascending: false }).limit(1);
  return (v?.[0] as any)?.id ?? null;
}

export type TccsRoundData = {
  id: string; code: string; title: string; date: string | null; workflowStatus: string; cancelled: boolean; isTccs: boolean;
  items: TccsItem[]; evidence: number; scopeNote: string | null;
  departments: { id: string; name: string }[];
};

/**
 * Nạp một kỳ TCCS cho không gian chấm điểm. Cùng nguồn dữ liệu với màn hồ sơ đợt (assessment_round_criteria,
 * criterion_assessments, criteria_items), cùng quy tắc: người chỉ tự đánh giá chỉ thấy tiêu chí giao cho khoa mình.
 */
export async function loadTccsRound(user: UserContext, recordId: string): Promise<TccsRoundData | null> {
  const supabase = await createClient();
  const [{ data: rec }, { data: round }] = await Promise.all([
    supabase.from("records").select("id,record_code,title,lifecycle_status,record_type").eq("id", recordId).maybeSingle(),
    supabase.from("assessment_rounds").select("id,workflow_status,criteria_version_id,start_date").eq("record_id", recordId).maybeSingle(),
  ]);
  if (!rec || !round || (rec as any).record_type !== "ASSESSMENT") return null;
  const { data: setInfo } = (round as any).criteria_version_id
    ? await supabase.from("criteria_set_versions").select("criteria_sets(code)").eq("id", (round as any).criteria_version_id).maybeSingle()
    : { data: null as any };
  const isTccs = (setInfo as any)?.criteria_sets?.code === TCCS_SET_CODE;
  const base = { id: recordId, code: String((rec as any).record_code || ""), title: String((rec as any).title || ""), date: (round as any).start_date || null, workflowStatus: String((round as any).workflow_status || ""), cancelled: (rec as any).lifecycle_status === "CANCELLED", isTccs };
  if (!isTccs) return { ...base, items: [], evidence: 0, scopeNote: null, departments: [] };

  const perms = tccsPerms(user);
  const restricted = !perms.canManage && !perms.canReview;
  const [{ data: scopeRows }, { data: saved }, { count: evidence }, { data: depts }, meRes, { data: capaLinks }] = await Promise.all([
    selectAllRows((from, to) => supabase.from("assessment_round_criteria").select("criteria_item_id,criterion_id,applicability_status,not_applicable_reason,lead_department_id,support_department_ids").eq("assessment_round_id", (round as any).id).order("criteria_item_id").range(from, to)),
    selectAllRows((from, to) => supabase.from("criterion_assessments").select("criteria_item_id,note,workflow_status,leveled_result,sample_total,sample_pass,risk_frequency,risk_consequence,risk_level").eq("assessment_round_id", (round as any).id).order("criteria_item_id").range(from, to)),
    supabase.from("evidence_links").select("id", { count: "exact", head: true }).eq("record_id", recordId),
    supabase.from("departments").select("id,name,short_name").eq("is_active", true),
    restricted ? supabase.from("profiles").select("primary_department_id,department_id").eq("user_id", user.id).maybeSingle() : Promise.resolve({ data: null as any }),
    supabase.from("record_links").select("target_record_id,metadata").eq("source_record_id", recordId).eq("relation_type", ASSESSMENT_CAPA_LINK),
  ]);
  // CAPA đã tạo từ từng tiêu chí (giống màn hồ sơ đợt): hiện "Mở CAPA" thay cho nút tạo.
  const capaIds = Array.from(new Set((capaLinks ?? []).map((l: any) => l.target_record_id).filter(Boolean))) as string[];
  const { data: capaRecs } = capaIds.length ? await supabase.from("records").select("id,record_code").in("id", capaIds) : { data: [] as any[] };
  const capaCode = new Map((capaRecs ?? []).map((r: any) => [r.id, String(r.record_code || "")]));
  const capaByItem = new Map<string, { id: string; code: string }>();
  for (const l of (capaLinks ?? []) as any[]) { const it = l?.metadata?.criteria_item_id; if (it && capaCode.has(l.target_record_id) && !capaByItem.has(it)) capaByItem.set(it, { id: l.target_record_id, code: capaCode.get(l.target_record_id) || "" }); }
  const ids = Array.from(new Set((scopeRows ?? []).map((x: any) => x.criteria_item_id || x.criterion_id).filter(Boolean))) as string[];
  const { data: crit } = ids.length
    ? await selectAllIn(ids, (part, from, to) => supabase.from("criteria_items").select("id,code,title,sequence_no,item_type,maturity_level,standard_code,standard_name,part_name,chapter_name,assessment_method,evidence_hint").in("id", part).order("sequence_no").range(from, to))
    : { data: [] as any[] };
  const savedMap = new Map((saved ?? []).map((x: any) => [x.criteria_item_id, x]));
  const scopeMap = new Map((scopeRows ?? []).map((x: any) => [x.criteria_item_id || x.criterion_id, x]));
  const deptMap = new Map((depts ?? []).map((d: any) => [d.id, String(d.short_name || d.name || "")]));
  let myDept = "";
  if (restricted) { const me = (meRes as any)?.data; myDept = me?.primary_department_id || me?.department_id || ""; }
  const items: TccsItem[] = [];
  for (const c of (crit ?? []) as any[]) {
    const lvl = Number(c.maturity_level);
    if (c.item_type !== "SUBITEM" || ![1, 2, 3].includes(lvl) || !c.standard_code) continue;
    const sc: any = scopeMap.get(c.id) ?? {};
    if (restricted) {
      const sup: string[] = Array.isArray(sc.support_department_ids) ? sc.support_department_ids : [];
      if (!myDept || (sc.lead_department_id !== myDept && !sup.includes(myDept))) continue;
    }
    const s: any = savedMap.get(c.id) ?? {};
    const lv = String(s.leveled_result || "").toUpperCase();
    items.push({
      id: c.id, code: String(c.code || ""), name: String(c.title || ""), standardCode: String(c.standard_code), standardName: String(c.standard_name || ""),
      part: String(c.part_name || ""), chapter: String(c.chapter_name || ""), level: lvl as 1 | 2 | 3,
      applicable: String(sc.applicability_status || "APPLICABLE") !== "NOT_APPLICABLE",
      leveled: (["PASS", "FAIL", "NA"].includes(lv) ? lv : "") as TccsItem["leveled"], status: String(s.workflow_status || "NOT_STARTED"),
      sampleTotal: s.sample_total ?? null, samplePass: s.sample_pass ?? null, riskFreq: String(s.risk_frequency || ""), riskConseq: String(s.risk_consequence || ""), riskLevel: String(s.risk_level || ""),
      comment: String(s.note || ""), method: String(c.assessment_method || ""), evidenceHint: String(c.evidence_hint || ""), dept: sc.lead_department_id ? (deptMap.get(sc.lead_department_id) || "") : "", deptId: sc.lead_department_id || "", naReason: String(sc.not_applicable_reason || ""),
      supportIds: Array.isArray(sc.support_department_ids) ? sc.support_department_ids.map(String) : [], capaId: capaByItem.get(c.id)?.id || "", capaCode: capaByItem.get(c.id)?.code || "",
    });
  }
  const scopeNote = !restricted ? null
    : !myDept ? "Tài khoản của bạn chưa được gắn khoa/phòng nên chưa có tiêu chí nào để chấm. Liên hệ quản trị để gắn khoa/phòng."
    : items.length === 0 ? "Kỳ này chưa phân công tiêu chí nào cho khoa/phòng của bạn." : `Bạn đang xem ${items.length.toLocaleString("vi-VN")} tiêu chí được giao cho khoa/phòng của mình.`;
  const departments = perms.canManage ? (depts ?? []).map((d: any) => ({ id: String(d.id), name: String(d.name || d.short_name || "") })).sort((a, b) => a.name.localeCompare(b.name, "vi")) : [];
  return { ...base, items, evidence: evidence ?? 0, scopeNote, departments };
}
