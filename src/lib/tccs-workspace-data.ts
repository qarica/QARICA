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
  // Một lượt gọi (nối bảng ngay trong truy vấn) thay cho 4 lượt nối đuôi bộ → phiên bản → kỳ → hồ sơ.
  const { data: rounds } = await supabase.from("assessment_rounds")
    .select("record_id,workflow_status,start_date,records!inner(id,record_code,title,lifecycle_status,created_at),criteria_set_versions!inner(criteria_sets!inner(code))")
    .eq("criteria_set_versions.criteria_sets.code", TCCS_SET_CODE).limit(500);
  // assessment_rounds không có created_at: xếp kỳ mới nhất trước theo ngày tạo hồ sơ.
  const created = (r: any) => String(r.records?.created_at || "");
  return ((rounds ?? []) as any[]).filter((r) => r.record_id && r.records).sort((a, b) => created(b).localeCompare(created(a))).map((r) => {
    const rec: any = r.records;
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
  // Cả 4 bộ đều mở trong cùng khung (/tccs/bo/<bộ>, trang đó tự vào kỳ mới nhất), nên không cần đọc CSDL ở đây:
  // trước đây mỗi lần mở màn đánh giá tốn thêm 4 lượt truy vấn nối đuôi chỉ để tính đường dẫn.
  return OTHER_SETS.map((o) => {
    const slug = setByCode(o.code)?.slug;
    return { code: o.code, label: o.label, href: slug ? `/tccs/bo/${slug}` : "/assessments", rounds: 0 };
  });
}

/** Bản đã phát hành mới nhất của bộ TCCS (để mở kỳ mới). */
export async function loadTccsPublishedVersion(): Promise<string | null> {
  const supabase = await createClient();
  const { data: v } = await supabase.from("criteria_set_versions").select("id,criteria_sets!inner(code,is_active)")
    .eq("criteria_sets.code", TCCS_SET_CODE).eq("criteria_sets.is_active", true).eq("status", "PUBLISHED")
    .order("published_at", { ascending: false }).limit(1);
  return (v?.[0] as any)?.id ?? null;
}

const CRIT_COLS = "id,code,title,sequence_no,item_type,maturity_level,standard_code,standard_name,part_name,chapter_name";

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
    // Mã bộ lấy kèm trong cùng lượt gọi (trước đây phải chờ thêm một lượt riêng).
    supabase.from("assessment_rounds").select("id,workflow_status,criteria_version_id,start_date,criteria_set_versions(criteria_sets(code))").eq("record_id", recordId).maybeSingle(),
  ]);
  if (!rec || !round || (rec as any).record_type !== "ASSESSMENT") return null;
  const isTccs = (round as any).criteria_set_versions?.criteria_sets?.code === TCCS_SET_CODE;
  const base = { id: recordId, code: String((rec as any).record_code || ""), title: String((rec as any).title || ""), date: (round as any).start_date || null, workflowStatus: String((round as any).workflow_status || ""), cancelled: (rec as any).lifecycle_status === "CANCELLED", isTccs };
  if (!isTccs) return { ...base, items: [], evidence: 0, scopeNote: null, departments: [] };

  const perms = tccsPerms(user);
  const restricted = !perms.canManage && !perms.canReview;
  const versionId = (round as any).criteria_version_id as string | null;
  // Mọi phần còn lại chạy song song trong một đợt: tiêu chí đọc thẳng theo phiên bản bộ của kỳ (trước đây phải chờ danh sách phạm vi
  // rồi mới hỏi tiêu chí theo từng đoạn 100 mã, 3 đợt nối đuôi), CAPA lấy kèm mã hồ sơ trong cùng lượt.
  const [{ data: scopeRows }, { data: saved }, { count: evidence }, { data: depts }, meRes, { data: capaLinks }, { data: versionCrit }] = await Promise.all([
    selectAllRows((from, to) => supabase.from("assessment_round_criteria").select("criteria_item_id,criterion_id,applicability_status,not_applicable_reason,lead_department_id,support_department_ids").eq("assessment_round_id", (round as any).id).order("criteria_item_id").range(from, to)),
    selectAllRows((from, to) => supabase.from("criterion_assessments").select("criteria_item_id,note,workflow_status,leveled_result,sample_total,sample_pass,risk_frequency,risk_consequence,risk_level").eq("assessment_round_id", (round as any).id).order("criteria_item_id").range(from, to)),
    supabase.from("evidence_links").select("id", { count: "exact", head: true }).eq("record_id", recordId),
    supabase.from("departments").select("id,name,short_name").eq("is_active", true),
    restricted ? supabase.from("profiles").select("primary_department_id,department_id").eq("user_id", user.id).maybeSingle() : Promise.resolve({ data: null as any }),
    supabase.from("record_links").select("target_record_id,metadata,target:records!record_links_target_record_id_fkey(id,record_code)").eq("source_record_id", recordId).eq("relation_type", ASSESSMENT_CAPA_LINK),
    versionId
      ? selectAllRows((from, to) => supabase.from("criteria_items").select(CRIT_COLS).eq("criteria_version_id", versionId).eq("item_type", "SUBITEM").in("maturity_level", [1, 2, 3]).not("standard_code", "is", null).order("sequence_no").order("id").range(from, to))
      : Promise.resolve({ data: [] as any[], error: null }),
  ]);
  // CAPA đã tạo từ từng tiêu chí (giống màn hồ sơ đợt): hiện "Mở CAPA" thay cho nút tạo.
  const capaByItem = new Map<string, { id: string; code: string }>();
  for (const l of (capaLinks ?? []) as any[]) {
    const it = l?.metadata?.criteria_item_id; const t = Array.isArray(l?.target) ? l.target[0] : l?.target;
    if (it && t?.id && !capaByItem.has(it)) capaByItem.set(it, { id: String(t.id), code: String(t.record_code || "") });
  }
  const ids = Array.from(new Set((scopeRows ?? []).map((x: any) => x.criteria_item_id || x.criterion_id).filter(Boolean))) as string[];
  // Chỉ giữ tiêu chí nằm trong phạm vi kỳ; tiêu chí phạm vi thuộc phiên bản khác (hiếm) thì đọc bổ sung theo mã.
  const inScope = new Set(ids);
  const found = ((versionCrit ?? []) as any[]).filter((c) => inScope.has(c.id));
  const foundIds = new Set(found.map((c) => c.id));
  const missing = ids.filter((x) => !foundIds.has(x));
  const extra = missing.length
    ? (await selectAllIn(missing, (part, from, to) => supabase.from("criteria_items").select(CRIT_COLS).in("id", part).order("sequence_no").range(from, to))).data
    : [];
  const crit = missing.length ? [...found, ...extra].sort((x: any, y: any) => (x.sequence_no ?? 0) - (y.sequence_no ?? 0)) : found;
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
      comment: String(s.note || ""), method: "", evidenceHint: "", dept: sc.lead_department_id ? (deptMap.get(sc.lead_department_id) || "") : "", deptId: sc.lead_department_id || "", naReason: String(sc.not_applicable_reason || ""),
      supportIds: Array.isArray(sc.support_department_ids) ? sc.support_department_ids.map(String) : [], capaId: capaByItem.get(c.id)?.id || "", capaCode: capaByItem.get(c.id)?.code || "",
    });
  }
  const scopeNote = !restricted ? null
    : !myDept ? "Tài khoản của bạn chưa được gắn khoa/phòng nên chưa có tiêu chí nào để chấm. Liên hệ quản trị để gắn khoa/phòng."
    : items.length === 0 ? "Kỳ này chưa phân công tiêu chí nào cho khoa/phòng của bạn." : `Bạn đang xem ${items.length.toLocaleString("vi-VN")} tiêu chí được giao cho khoa/phòng của mình.`;
  const departments = perms.canManage ? (depts ?? []).map((d: any) => ({ id: String(d.id), name: String(d.name || d.short_name || "") })).sort((a, b) => a.name.localeCompare(b.name, "vi")) : [];
  return { ...base, items, evidence: evidence ?? 0, scopeNote, departments };
}
