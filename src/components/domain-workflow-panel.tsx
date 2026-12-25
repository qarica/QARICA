import { formatDateTime } from "@/lib/format";
import { twoPersonApprovalRequiredForRecord } from "@/lib/two-person-approval";
import { withoutTestAccounts } from "@/lib/test-accounts";
import { AssessmentWorkflowClient } from "@/components/assessment-workflow-client";
import { AssessmentCriteriaClient } from "@/components/assessment-criteria-client";
import { fetchAllIn as selectAllIn, fetchAllPages as selectAllRows } from "@/lib/paging";
import { RoundDashboard } from "@/components/round-dashboard";
import type { DashRow, ScoringModel } from "@/lib/set-dashboard";
import { RoundAssignmentPanel, type AssignGroup } from "@/components/round-assignment-panel";
import { DepartmentSelfSheetsPanel, type SelfSheetDept } from "@/components/department-self-sheets-panel";
import { ASSESSMENT_CAPA_LINK } from "@/lib/assessment-failure";
import { selfValueLabel } from "@/lib/department-self-sheet";
import { LeveledRankingPanel } from "@/components/leveled-ranking-panel";
import { AuditWorkflowClient } from "@/components/audit-workflow-client";
import { CapaWorkflowClient } from "@/components/capa-workflow-client";
import { FindingWorkflowClient } from "@/components/finding-workflow-client";
import { FmeaWorkflowClient } from "@/components/fmea-workflow-client";
import { ExternalAssessmentWorkflowClient } from "@/components/external-assessment-workflow-client";
import { FeedbackWorkflowClient } from "@/components/feedback-workflow-client";
import { IncidentWorkflowClient } from "@/components/incident-workflow-client";
import { ImprovementProjectWorkflowClient } from "@/components/improvement-project-workflow-client";
import { ImprovementProposalWorkflowClient } from "@/components/improvement-proposal-workflow-client";
import { InspectionWorkflowClient } from "@/components/inspection-workflow-client";
import { IndicatorWorkflowClient } from "@/components/indicator-workflow-client";
import { RiskWorkflowClient } from "@/components/risk-workflow-client";
import { SafetyAlertWorkflowClient } from "@/components/safety-alert-workflow-client";
import { requireUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

function todayHcm() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
}

// PostgREST mặc định trả tối đa 1.000 dòng; bộ tiêu chí lớn (TCCS 2.026 tiêu chí) phải đọc theo trang / theo lô id.
export async function DomainWorkflowPanel({ recordId, recordType }: { recordId: string; recordType: string }) {
  const { user } = await requireUserContext();
  const supabase = await createClient();

  if (recordType === "FEEDBACK") {
    const { data: feedback } = await supabase.from("feedback_records").select("id,workflow_status").eq("record_id", recordId).maybeSingle();
    if (!feedback) return null;
    const [{ count: evidence }, { data: link }] = await Promise.all([supabase.from("evidence_links").select("id", { count: "exact", head: true }).eq("record_id", recordId), supabase.from("record_links").select("target_record_id").eq("source_record_id", recordId).eq("relation_type", "GENERATED_FINDING").maybeSingle()]);
    let finding: { href: string; status: string } | null = null;
    if (link?.target_record_id) { const { data } = await supabase.from("findings").select("workflow_status").eq("record_id", link.target_record_id).maybeSingle(); finding = { href: `/findings/${link.target_record_id}`, status: String(data?.workflow_status || "OPEN") }; }
    const { data: incLink } = await supabase.from("record_links").select("target_record_id").eq("source_record_id", recordId).eq("relation_type", "CONVERTED_TO_INCIDENT").maybeSingle();
    let incident: { href: string; code: string } | null = null;
    if (incLink?.target_record_id) { const { data: ir } = await supabase.from("records").select("record_code").eq("id", incLink.target_record_id).maybeSingle(); incident = { href: `/incidents/${incLink.target_record_id}`, code: String(ir?.record_code || "Sự cố") }; }
    const canConvert = user.permissions.includes("incident.report") || user.permissions.includes("incident.triage");
    return <FeedbackWorkflowClient recordId={recordId} status={feedback.workflow_status} canManage={user.permissions.includes("feedback.manage")} evidence={evidence ?? 0} finding={finding} incident={incident} canConvert={canConvert} />;
  }

  if (recordType === "SAFETY_ALERT") {
    const { data: alert } = await supabase.from("safety_alerts").select("status,summary,lesson,recommendation,expires_at").eq("record_id", recordId).maybeSingle();
    if (!alert) return null;
    const { count: evidence } = await supabase.from("evidence_links").select("id", { count: "exact", head: true }).eq("record_id", recordId);
    return <SafetyAlertWorkflowClient recordId={recordId} status={alert.status} canEdit={user.permissions.includes("safety_alert.edit")} canPublish={user.permissions.includes("safety_alert.publish")} contentReady={!!String(alert.summary || "").trim() && !!String(alert.lesson || "").trim() && !!String(alert.recommendation || "").trim()} evidence={evidence ?? 0} expiresAt={alert.expires_at} />;
  }

  if (recordType === "EXTERNAL_ASSESSMENT") {
    const { data: event } = await supabase.from("external_assessment_events").select("id,criteria_version_id").eq("record_id", recordId).maybeSingle();
    const { data: record } = await supabase.from("records").select("lifecycle_status").eq("id", recordId).maybeSingle();
    if (!event || !record) return null;
    const [{ data: links }, { count: evidence }, { data: rounds }, { data: scoreRows }] = await Promise.all([
      supabase.from("record_links").select("id,target_record_id,relation_type,metadata").eq("source_record_id", recordId).eq("relation_type", "COMPARED_WITH_SELF"),
      supabase.from("evidence_links").select("id", { count: "exact", head: true }).eq("record_id", recordId),
      supabase.from("assessment_rounds").select("record_id,workflow_status,criteria_version_id").eq("criteria_version_id", event.criteria_version_id).eq("workflow_status", "FINALIZED"),
      supabase.from("external_assessment_scores").select("id,criteria_item_id,self_score,external_score,note").eq("external_assessment_event_id", event.id),
    ]);
    const selfIds=(rounds??[]).map((x:any)=>x.record_id).filter(Boolean);
    const {data:linkedRecords}=selfIds.length?await supabase.from("records").select("id,record_code,title").in("id",selfIds):{data:[] as any[]};
    const recordMap=new Map((linkedRecords??[]).map((x:any)=>[x.id,x]));
    const comparison=(links??[])[0],linkedSelfRecord:any=comparison?recordMap.get(comparison.target_record_id):null;
    const linkedRound=(rounds??[]).find((x:any)=>x.record_id===comparison?.target_record_id);
    const {data:scopeRows}=linkedRound?await supabase.from("assessment_round_criteria").select("criteria_item_id,criterion_id,applicability_status").eq("assessment_round_id",(await supabase.from("assessment_rounds").select("id").eq("record_id",linkedRound.record_id).maybeSingle()).data?.id||"00000000-0000-0000-0000-000000000000"):{data:[] as any[]};
    const scopeItemIds=(scopeRows??[]).filter((x:any)=>String(x.applicability_status||"APPLICABLE")==="APPLICABLE").map((x:any)=>x.criteria_item_id||x.criterion_id).filter(Boolean);
    const {data:scopeItems}=scopeItemIds.length?await supabase.from("criteria_items").select("id,code,title,sequence_no").in("id",scopeItemIds).order("sequence_no"):{data:[] as any[]};
    const itemIds=(scoreRows??[]).map((x:any)=>x.criteria_item_id).filter(Boolean);
    const {data:items}=itemIds.length?await supabase.from("criteria_items").select("id,code,title").in("id",itemIds):{data:[] as any[]};
    const itemMap=new Map((items??[]).map((x:any)=>[x.id,x]));
    const canManage=user.permissions.includes("criteria.manage");
    return <ExternalAssessmentWorkflowClient recordId={recordId} lifecycleStatus={record.lifecycle_status} canManage={canManage} canReview={canManage||user.permissions.includes("criteria.review")} selfOptions={selfIds.map((id:string)=>{const x:any=recordMap.get(id);return{id,label:x?`${x.record_code} · ${x.title}`:id}})} criteriaOptions={(scopeItems??[]).map((x:any)=>({id:x.id,label:`${x.code||""} · ${x.title}`.trim()}))} linkedSelf={linkedSelfRecord?{id:linkedSelfRecord.id,label:`${linkedSelfRecord.record_code} · ${linkedSelfRecord.title}`}:null} gaps={(scoreRows??[]).map((x:any)=>{const item:any=itemMap.get(x.criteria_item_id);return{id:x.id,criterionRef:item?`${item.code||""} · ${item.title}`.trim():x.criteria_item_id,selfScore:x.self_score==null?"":String(x.self_score),externalScore:String(x.external_score),status:"SCORED",href:""}})} evidence={evidence??0}/>;
  }

  if (recordType === "ASSESSMENT") {
    const { data: round } = await supabase.from("assessment_rounds").select("id,workflow_status,criteria_version_id,start_date").eq("record_id", recordId).maybeSingle();
    if (!round) return null;
    const { data: roundRecord } = await supabase.from("records").select("title").eq("id", recordId).maybeSingle();
    // Gộp mọi truy vấn chỉ phụ thuộc vào `round` vào MỘT đợt chạy song song (trước đây 3 đợt nối tiếp).
    const canManage = user.permissions.includes("criteria.manage");
    const restricted = !canManage && !user.permissions.includes("criteria.review");
    const [{ data: setInfo }, { data: scopeRows }, { data: assessments }, { count: evidence }, { data: assessmentRows }, { data: assessmentDepartments }, meRes] = await Promise.all([
      (round as any).criteria_version_id ? supabase.from("criteria_set_versions").select("criteria_sets(code,scoring_model)").eq("id", (round as any).criteria_version_id).maybeSingle() : Promise.resolve({ data: null as any }),
      selectAllRows((from, to) => supabase.from("assessment_round_criteria").select("criteria_item_id,criterion_id,is_required,applicability_status,not_applicable_reason,lead_department_id,support_department_ids").eq("assessment_round_id", round.id).order("criteria_item_id").range(from, to)),
      selectAllRows((from, to) => supabase.from("criterion_assessments").select("criteria_item_id,workflow_status").eq("assessment_round_id", round.id).order("criteria_item_id").range(from, to)),
      supabase.from("evidence_links").select("id", { count: "exact", head: true }).eq("record_id", recordId),
      selectAllRows((from, to) => supabase.from("criterion_assessments").select("criteria_item_id,score,result,note,workflow_status,assessed_by,leveled_result,sample_total,sample_pass,risk_frequency,risk_consequence,risk_level,self_department_id,self_value,self_note,self_evidence_url,review_override_reason").eq("assessment_round_id", round.id).order("criteria_item_id").range(from, to)),
      supabase.from("departments").select("id,name,short_name").eq("is_active",true),
      restricted ? supabase.from("profiles").select("primary_department_id,department_id").eq("user_id", user.id).maybeSingle() : Promise.resolve({ data: null as any }),
    ]);
    const roundModel = ((setInfo as any)?.criteria_sets?.scoring_model || "SCORE") as ScoringModel;
    const applicableIds = new Set((scopeRows ?? [])
      .filter((x: any) => String(x.applicability_status || "APPLICABLE") !== "NOT_APPLICABLE")
      .map((x: any) => x.criteria_item_id || x.criterion_id)
      .filter(Boolean));
    const scope = applicableIds.size;
    const submitted = (assessments ?? []).filter((x: any) =>
      applicableIds.has(x.criteria_item_id)
      && ["SUBMITTED", "REVIEWED", "FINALIZED", "COMPLETED", "APPROVED"].includes(String(x.workflow_status))
    ).length;
    const criterionIds = Array.from(new Set((scopeRows ?? []).map((x: any) => x.criteria_item_id || x.criterion_id).filter(Boolean)));
    const { data: criterionRows } = criterionIds.length
      ? await selectAllIn(criterionIds as string[], (ids, from, to) => supabase.from("criteria_items").select("id,code,title,sequence_no,parent_criteria_item_id,item_type,max_score,is_bonus,score_weight,maturity_level,standard_code,standard_name,part_name,chapter_name,assessment_method,evidence_hint").in("id", ids).order("sequence_no").range(from, to))
      : { data: [] as any[] };
    // Hệ số tính trung bình (QĐ 6858: C3, C5 = 2) nằm ở tiêu chí cha; tiểu mục mang hệ số của cha.
    const parentIds = Array.from(new Set((criterionRows ?? []).map((c: any) => c.parent_criteria_item_id).filter(Boolean))) as string[];
    const { data: parentWeightRows } = parentIds.length
      ? await selectAllIn(parentIds, (ids, from, to) => supabase.from("criteria_items").select("id,score_weight").in("id", ids).order("id").range(from, to))
      : { data: [] as any[] };
    const parentWeight = new Map((parentWeightRows ?? []).map((p: any) => [p.id, Number(p.score_weight ?? 1) || 1]));
    const savedByCriterion = new Map((assessmentRows ?? []).map((x: any) => [x.criteria_item_id, x]));
    const scopeMap = new Map((scopeRows ?? []).map((x: any) => [x.criteria_item_id || x.criterion_id, x.is_required !== false]));
    const scopeById = new Map((scopeRows ?? []).map((x:any)=>[x.criteria_item_id||x.criterion_id,x]));
    const assessmentDepartmentMap = new Map((assessmentDepartments ?? []).map((x:any)=>[x.id,x.short_name||x.name]));
    // Gợi ý minh chứng từ Bộ 2.0 (bảng ghép mã criteria_crosswalk) cho các tiêu chuẩn TCCS đang đánh giá.
    const crossByStd = new Map<string, string>();
    try {
      const stdCodes = Array.from(new Set((criterionRows ?? []).map((c: any) => c.standard_code).filter(Boolean))) as string[];
      if (stdCodes.length && (setInfo as any)?.criteria_sets?.code === "TCCS-01-2026-BYT") { // bảng ghép chỉ có đích TCCS; bộ khác khỏi tốn 2 truy vấn
        const { data: xw } = await supabase.from("criteria_crosswalk").select("source_item_code,target_item_code,confidence").eq("target_set_code", "TCCS-01-2026-BYT").in("target_item_code", stdCodes.slice(0, 200));
        const srcCodes = Array.from(new Set((xw ?? []).map((x: any) => x.source_item_code)));
        if (srcCodes.length) {
          const { data: hints } = await supabase.from("criteria_items").select("standard_code,code,maturity_level,evidence_hint,criteria_set_versions!inner(criteria_sets!inner(code))").eq("criteria_set_versions.criteria_sets.code", "BV2.0-2026").eq("item_type", "SUBITEM").in("standard_code", srcCodes).order("code").limit(1000);
          const hintBySrc = new Map<string, string[]>();
          for (const h of hints ?? []) { if (!(h as any).evidence_hint) continue; const arr = hintBySrc.get((h as any).standard_code) ?? []; if (arr.length < 4) arr.push(`[Mức ${(h as any).maturity_level}] ${(h as any).evidence_hint}`); hintBySrc.set((h as any).standard_code, arr); }
          for (const x of xw ?? []) { const lines = hintBySrc.get((x as any).source_item_code); if (lines?.length) crossByStd.set((x as any).target_item_code, `Bộ 2.0 · ${(x as any).source_item_code} (độ tin cậy ghép: ${(x as any).confidence})\n` + lines.join("\n")); }
        }
      }
    } catch { /* gợi ý chỉ là phụ trợ */ }
    const { data: capaLinks } = await supabase.from("record_links").select("target_record_id,metadata").eq("source_record_id", recordId).eq("relation_type", ASSESSMENT_CAPA_LINK);
    const capaTargetIds = Array.from(new Set((capaLinks ?? []).map((l: any) => l.target_record_id).filter(Boolean)));
    const { data: capaRecords } = capaTargetIds.length ? await supabase.from("records").select("id,record_code").in("id", capaTargetIds) : { data: [] as any[] };
    const capaCodeById = new Map((capaRecords ?? []).map((r: any) => [r.id, String(r.record_code || "")]));
    const capaByItem = new Map<string, { id: string; code: string }>();
    for (const l of (capaLinks ?? []) as any[]) { const item = l?.metadata?.criteria_item_id; if (item && capaCodeById.has(l.target_record_id) && !capaByItem.has(item)) capaByItem.set(item, { id: l.target_record_id, code: capaCodeById.get(l.target_record_id) || "" }); }
    const criteria = (criterionRows ?? []).map((criterion: any) => { const saved: any = savedByCriterion.get(criterion.id); const scoped:any=scopeById.get(criterion.id); const supportIds:string[]=Array.isArray(scoped?.support_department_ids)?scoped.support_department_ids:[]; return { id: criterion.id, code: criterion.code || "", name: criterion.title || "Chưa đặt tên", required: scopeMap.get(criterion.id) !== false, applicability: scoped?.applicability_status || "APPLICABLE", notApplicableReason: scoped?.not_applicable_reason || "", leadDepartmentId: scoped?.lead_department_id || null, leadDepartmentName: scoped?.lead_department_id ? (assessmentDepartmentMap.get(scoped.lead_department_id)||"Khoa/phòng đã phân công") : "Chưa gán khoa/phòng", supportDepartmentNames: supportIds.map((id:string)=>assessmentDepartmentMap.get(id)||"Khoa/phòng đã phân công"), maxScore: criterion.max_score == null ? null : Number(criterion.max_score), bonus: criterion.is_bonus === true, weight: criterion.parent_criteria_item_id ? (parentWeight.get(criterion.parent_criteria_item_id) ?? 1) : (Number(criterion.score_weight ?? 1) || 1), score: saved?.score ?? null, result: saved?.result || "", comment: saved?.note || "", status: saved?.workflow_status || "NOT_STARTED", supportDepartmentIds: supportIds, partName: criterion.part_name || "", chapterName: criterion.chapter_name || "", level: criterion.maturity_level ?? null, passFail: criterion.item_type === "SUBITEM", ladder: roundModel === "LADDER_1_5", standardCode: criterion.standard_code || "", standardName: criterion.standard_name || "", leveled: saved?.leveled_result || "", sampleTotal: saved?.sample_total ?? null, samplePass: saved?.sample_pass ?? null, riskFreq: saved?.risk_frequency || "", riskConseq: saved?.risk_consequence || "", riskLevel: saved?.risk_level || "", method: criterion.assessment_method || "", evidenceHint: criterion.evidence_hint || "", crossHint: crossByStd.get(criterion.standard_code) || "", selfValue: saved?.self_value || "", selfLabel: selfValueLabel(saved?.self_value), selfDepartmentName: saved?.self_department_id ? String(assessmentDepartmentMap.get(saved.self_department_id) || "Khoa/phòng") : "", selfNote: saved?.self_note || "", selfEvidenceUrl: saved?.self_evidence_url || "", overrideReason: saved?.review_override_reason || "", capaRecordId: capaByItem.get(criterion.id)?.id || "", capaCode: capaByItem.get(criterion.id)?.code || "" }; });
    const canAssess = user.permissions.includes("criteria.assess") || canManage;
    // Gom theo tiêu chuẩn (hoặc từng tiêu chí với bộ phẳng) để phân công theo đợt; bỏ tiêu chí cha không nằm trong phạm vi.
    const groupMap = new Map<string, AssignGroup>();
    for (const c of criteria as any[]) {
      const key = c.standardCode || c.code; if (!key) continue;
      const g = groupMap.get(key);
      const lead = c.leadDepartmentId || ""; const sup = (c.supportDepartmentIds ?? []) as string[];
      if (!g) groupMap.set(key, { key, title: c.standardName || c.name, part: c.partName, chapter: [c.partName, c.chapterName].filter((x: string, i: number, a: string[]) => x && a.indexOf(x) === i).join(" · "), count: 1, leadId: lead, supportIds: sup, mixed: false });
      else { g.count++; if (g.leadId !== lead || g.supportIds.join() !== sup.join()) g.mixed = true; if (!g.leadId && lead) g.leadId = lead; }
    }
    const assignGroups = Array.from(groupMap.values());
    // Phiếu tự chấm theo khoa: mỗi khoa/phòng chủ trì một phiếu, chỉ tính tiêu chí đang áp dụng.
    const selfDeptMap = new Map<string, SelfSheetDept>();
    for (const c of criteria as any[]) {
      if (!c.leadDepartmentId || c.applicability === "NOT_APPLICABLE") continue;
      const d = selfDeptMap.get(c.leadDepartmentId) ?? { id: c.leadDepartmentId, name: c.leadDepartmentName, total: 0, imported: 0 };
      d.total++; if (c.selfValue) d.imported++;
      selfDeptMap.set(c.leadDepartmentId, d);
    }
    const selfDepts = Array.from(selfDeptMap.values()).sort((a, b) => a.name.localeCompare(b.name, "vi"));
    const assignDepartments = (assessmentDepartments ?? []).map((d: any) => ({ id: d.id, name: d.name }));
    // Người chỉ tự đánh giá (không quản lý/rà soát) chỉ thấy tiêu chí được giao cho khoa/phòng của mình
    // (chủ trì hoặc phối hợp). DB vẫn là lớp chặn ghi cuối cùng (qlcl_save_criterion_assessment_v1).
    let myDeptId = ""; let myDeptName = "";
    if (restricted) {
      const me = (meRes as any)?.data;
      myDeptId = (me as any)?.primary_department_id || (me as any)?.department_id || "";
      myDeptName = myDeptId ? (String(assessmentDepartmentMap.get(myDeptId) || "khoa/phòng của bạn")) : "";
    }
    const visibleCriteria = restricted
      ? (criteria as any[]).filter((c: any) => !!myDeptId && (c.leadDepartmentId === myDeptId || (c.supportDepartmentIds ?? []).includes(myDeptId)))
      : criteria;
    const dashRows: DashRow[] = (criteria as any[]).map((c: any) => ({
      code: c.code, standardCode: c.standardCode, standardName: c.standardName, part: c.partName, chapter: c.chapterName,
      level: c.level, applicable: c.applicability !== "NOT_APPLICABLE", leveled: c.leveled || "", score: c.score, maxScore: c.maxScore, bonus: c.bonus === true, weight: c.weight,
      status: c.status, dept: c.leadDepartmentId ? c.leadDepartmentName : "", sampleTotal: c.sampleTotal, samplePass: c.samplePass,
      riskFreq: c.riskFreq, riskConseq: c.riskConseq, riskLevel: c.riskLevel,
    }));
    const scopeNote = !restricted ? null
      : !myDeptId ? "Tài khoản của bạn chưa được gắn khoa/phòng nên chưa có tiêu chí nào để tự đánh giá. Liên hệ quản trị để gắn khoa/phòng."
      : visibleCriteria.length === 0 ? `Đợt này chưa phân công tiêu chí nào cho ${myDeptName}. Liên hệ đơn vị Quản lý chất lượng nếu cần.`
      : `Bạn đang xem ${visibleCriteria.length}/${criteria.length} tiêu chí được giao cho ${myDeptName} (chủ trì hoặc phối hợp).`;
    // TCCS 01:2026: chấm, phạm vi, khoa phụ trách, rà soát, chốt kỳ và xếp mức đều làm ở màn Đánh giá TCCS (/tccs).
    // Ở hồ sơ kỳ chỉ giữ việc không trùng: phiếu khoa gửi về, kế hoạch cải tiến (cùng minh chứng, lịch sử của hồ sơ bên dưới).
    if ((setInfo as any)?.criteria_sets?.code === "TCCS-01-2026-BYT") {
      return <><section className="panel tccs-handoff"><div className="panel-title"><div><h2>Chấm và quản lý kỳ ở màn Đánh giá TCCS 01:2026</h2><p>Chấm điểm, phạm vi áp dụng, khoa chủ trì và hỗ trợ, rà soát, chốt kỳ, ma trận nguy cơ và xếp mức đều làm ở một màn, không làm lại ở đây.</p></div></div><div className="actions" style={{padding:"0 19px 16px",display:"flex",gap:8,flexWrap:"wrap"}}><a className="button primary" href={`/tccs/${recordId}`}>Mở màn chấm</a>{canManage ? <a className="button secondary" href={`/tccs/${recordId}?view=quan-ly`}>Quản lý kỳ</a> : null}</div></section>{restricted ? null : <DepartmentSelfSheetsPanel recordId={recordId} status={round.workflow_status} departments={selfDepts} canManage={canManage} />}<div className="actions" style={{margin:"8px 0"}}><a className="button secondary small" href={`/api/assessments/${recordId}/improvement-plan`} download>Xuất kế hoạch cải tiến (tiêu chí Không đạt, Excel)</a></div></>;
    }
    return <><AssessmentWorkflowClient recordId={recordId} status={round.workflow_status} canManage={canManage} canReview={canManage || user.permissions.includes("criteria.review")} scope={scope} submitted={submitted} evidence={evidence ?? 0} />{restricted || roundModel !== "LEVELED_PASS_FAIL" ? null : <LeveledRankingPanel rows={criteria.filter((c: any) => c.level != null).map((c: any) => ({ level: c.level, standardCode: c.standardCode, leveled: c.leveled, sampleTotal: c.sampleTotal, samplePass: c.samplePass, riskLevel: c.riskLevel, applicable: c.applicability !== "NOT_APPLICABLE" }))} />}{restricted ? null : <RoundDashboard model={roundModel} rows={dashRows} roundTitle={(roundRecord as any)?.title ?? null} roundDate={(round as any).start_date ?? null} />}<RoundAssignmentPanel recordId={recordId} status={round.workflow_status} groups={assignGroups} departments={assignDepartments} canManage={canManage} />{restricted ? null : <DepartmentSelfSheetsPanel recordId={recordId} status={round.workflow_status} departments={selfDepts} canManage={canManage} />}<div className="actions" style={{margin:"8px 0"}}><a className="button secondary small" href={`/api/assessments/${recordId}/improvement-plan`} download>Xuất kế hoạch cải tiến (tiêu chí Không đạt, Excel)</a></div>{scopeNote ? <div className="alert info" style={{margin:"8px 0"}}>{scopeNote}</div> : null}<AssessmentCriteriaClient recordId={recordId} editable={round.workflow_status === "IN_PROGRESS" && canAssess} canCreateCapa={canManage && user.permissions.includes("capa.manage")} criteria={visibleCriteria as any} /></>;
  }

  if (recordType === "AUDIT") {
    const { data: audit } = await supabase.from("audits").select("id,workflow_status").eq("record_id", recordId).maybeSingle();
    if (!audit) return null;
    const [{ count: scopes }, { count: sessions }, { data: links }, { count: evidence }, { data: traceLinks }] = await Promise.all([
      supabase.from("audit_scopes").select("id", { count: "exact", head: true }).eq("audit_id", audit.id),
      supabase.from("audit_sessions").select("id", { count: "exact", head: true }).eq("audit_id", audit.id),
      supabase.from("audit_finding_links").select("finding_id").eq("audit_id", audit.id),
      supabase.from("evidence_links").select("id", { count: "exact", head: true }).eq("record_id", recordId),
      supabase.from("record_links").select("target_record_id,metadata").eq("source_record_id", recordId).eq("relation_type", "GENERATED_FINDING"),
    ]);
    const findingIds = (links ?? []).map((x: any) => x.finding_id).filter(Boolean);
    const { data: findings } = findingIds.length
      ? await supabase.from("findings").select("id,record_id,workflow_status,severity,due_date,owner_user_id,lead_department_id").in("id", findingIds)
      : { data: [] as any[] };
    const findingRecordIds = (findings ?? []).map((x: any) => x.record_id).filter(Boolean);
    const { data: findingRecords } = findingRecordIds.length
      ? await supabase.from("records").select("id,record_code,title").in("id", findingRecordIds)
      : { data: [] as any[] };
    const openFindings = (findings ?? []).filter((x: any) => !["CLOSED", "CANCELLED"].includes(String(x.workflow_status))).length;
    const [{ data: scopeRows }, { data: sessionRows }, { data: departments }, { data: profiles }] = await Promise.all([
      supabase.from("audit_scopes").select("id,department_id,process_name,area_name,scope_description").eq("audit_id", audit.id),
      supabase.from("audit_sessions").select("id,scheduled_start,scheduled_end,department_id,location,session_status").eq("audit_id", audit.id).order("scheduled_start"),
      supabase.from("departments").select("id,name,short_name").eq("is_active", true).order("name"),
      supabase.from("profiles").select("user_id,full_name,email,primary_department_id,department_id").eq("is_active", true).order("full_name", { ascending: true, nullsFirst: false }),
    ]);
    const departmentMap = new Map((departments ?? []).map((x: any) => [x.id, x.short_name || x.name]));
    const recordMap = new Map((findingRecords ?? []).map((x: any) => [x.id, x]));
    const traceMap = new Map((traceLinks ?? []).map((x: any) => [x.target_record_id, x.metadata || {}]));
    return <AuditWorkflowClient
      recordId={recordId}
      status={audit.workflow_status}
      canManage={user.permissions.includes("audit.manage")}
      scopes={scopes ?? 0}
      sessions={sessions ?? 0}
      findings={findingIds.length}
      openFindings={openFindings}
      evidence={evidence ?? 0}
      departments={(departments ?? []).map((x: any) => ({ id: x.id, label: x.short_name || x.name }))}
      profiles={withoutTestAccounts((profiles ?? []) as any[]).map((x: any) => ({ id: x.user_id, label: x.full_name || x.email || x.user_id, departmentId: x.primary_department_id || x.department_id || "" }))}
      scopeRows={(scopeRows ?? []).map((x: any) => ({ id: x.id, department: departmentMap.get(x.department_id) || "", process: x.process_name || "", area: x.area_name || "", description: x.scope_description || "" }))}
      sessionRows={(sessionRows ?? []).map((x: any) => ({ id: x.id, start: x.scheduled_start ? formatDateTime(x.scheduled_start) : "", end: x.scheduled_end ? formatDateTime(x.scheduled_end) : "", department: departmentMap.get(x.department_id) || "", location: x.location || "", status: x.session_status || "PLANNED" }))}
      findingRows={(findings ?? []).map((x: any) => {
        const rec: any = recordMap.get(x.record_id);
        const trace: any = traceMap.get(x.record_id);
        return {
          id: x.id,
          recordId: x.record_id,
          code: rec?.record_code || "Điểm chưa đạt",
          title: rec?.title || "",
          sourceRef: String(trace?.audit_source_ref || "-"),
          severity: x.severity || "-",
          dueDate: x.due_date || "",
          status: x.workflow_status || "OPEN",
          department: departmentMap.get(x.lead_department_id) || "-",
          href: `/findings/${x.record_id}`,
        };
      })}
    />;
  }

  if (recordType === "FMEA") {
    const {data:study}=await supabase.from("fmea_studies").select("id,workflow_status,scoring_model_version_id").eq("record_id",recordId).maybeSingle();if(!study)return null;
    const[{data:steps},{data:links},{count:evidence},{data:departments}]=await Promise.all([supabase.from("fmea_process_steps").select("id,sequence_no,step_name,description,responsible_department_id").eq("fmea_study_id",study.id).order("sequence_no"),supabase.from("record_links").select("target_record_id").eq("source_record_id",recordId).eq("relation_type","HAS_ACTION"),supabase.from("evidence_links").select("id",{count:"exact",head:true}).eq("record_id",recordId),supabase.from("departments").select("id,name,short_name").eq("is_active",true).order("name")]);
    const stepIds=(steps??[]).map((x:any)=>x.id);const{data:modes}=stepIds.length?await supabase.from("fmea_failure_modes").select("id,process_step_id,failure_mode,effect,cause,current_control,is_high_priority").in("process_step_id",stepIds):{data:[] as any[]};const ids=(links??[]).map((x:any)=>x.target_record_id).filter(Boolean);const{data:actions}=ids.length?await supabase.from("actions").select("record_id,workflow_status").in("record_id",ids):{data:[] as any[]};const active=(actions??[]).filter((x:any)=>!["CANCELLED","NOT_APPLICABLE"].includes(String(x.workflow_status)));
    const departmentMap=new Map((departments??[]).map((x:any)=>[x.id,x.short_name||x.name]));const stepMap=new Map((steps??[]).map((x:any)=>[x.id,`${x.sequence_no}. ${x.step_name}`]));
    return <FmeaWorkflowClient recordId={recordId} status={study.workflow_status} canManage={user.permissions.includes("risk.manage")} hasModel={!!study.scoring_model_version_id} steps={stepIds.length} modes={(modes??[]).length} highPriority={(modes??[]).filter((x:any)=>x.is_high_priority).length} actions={active.length} incomplete={active.filter((x:any)=>x.workflow_status!=="COMPLETED").length} evidence={evidence??0} departments={(departments??[]).map((x:any)=>({id:x.id,label:x.short_name||x.name}))} stepRows={(steps??[]).map((x:any)=>({id:x.id,no:x.sequence_no,name:x.step_name,description:x.description||"",department:departmentMap.get(x.responsible_department_id)||""}))} modeRows={(modes??[]).map((x:any)=>({id:x.id,step:stepMap.get(x.process_step_id)||"",mode:x.failure_mode,effect:x.effect||"",cause:x.cause||"",control:x.current_control||"",high:!!x.is_high_priority}))}/>;
  }

  if (recordType === "IMPROVEMENT_PROJECT") {
    const { data: project } = await supabase.from("improvement_projects").select("id,workflow_status").eq("record_id", recordId).maybeSingle(); if (!project) return null;
    const [{ count: objectives }, { count: milestones }, { data: links }, { count: evidence }] = await Promise.all([supabase.from("project_objectives").select("id",{count:"exact",head:true}).eq("project_id",project.id),supabase.from("project_milestones").select("id",{count:"exact",head:true}).eq("project_id",project.id),supabase.from("record_links").select("target_record_id").eq("source_record_id",recordId).eq("relation_type","HAS_ACTION"),supabase.from("evidence_links").select("id",{count:"exact",head:true}).eq("record_id",recordId)]);
    const ids=(links??[]).map((x:any)=>x.target_record_id).filter(Boolean);const {data:actions}=ids.length?await supabase.from("actions").select("record_id,workflow_status").in("record_id",ids):{data:[] as any[]};const active=(actions??[]).filter((x:any)=>!["CANCELLED","NOT_APPLICABLE"].includes(String(x.workflow_status)));const incomplete=active.filter((x:any)=>x.workflow_status!=="COMPLETED").length;
    return <ImprovementProjectWorkflowClient recordId={recordId} status={project.workflow_status} canManage={user.permissions.includes("projects.manage")} objectives={objectives??0} milestones={milestones??0} actions={active.length} incomplete={incomplete} evidence={evidence??0}/>;
  }

  if (recordType === "IMPROVEMENT_PROPOSAL") {
    const { data: proposal } = await supabase.from("improvement_proposals").select("id,problem_description,existing_data_summary,proposed_scope,workflow_status,review_note,priority_impact,priority_feasibility,priority_urgency,priority_note").eq("record_id", recordId).maybeSingle();
    if (!proposal) return null;
    const { data: projectLink } = await supabase.from("record_links").select("target_record_id").eq("source_record_id", recordId).eq("relation_type", "CONVERTED_TO_PROJECT").maybeSingle();
    const canManage = user.permissions.includes("projects.manage");
    return <ImprovementProposalWorkflowClient recordId={recordId} status={proposal.workflow_status} canSubmit={canManage || user.permissions.includes("projects.propose")} canManage={canManage} hasProblem={!!String(proposal.problem_description || "").trim()} hasBaseline={!!String(proposal.existing_data_summary || "").trim()} hasScope={!!String(proposal.proposed_scope || "").trim()} projectRecordId={projectLink?.target_record_id || null} reviewNote={proposal.review_note || null} priority={{ impact: proposal.priority_impact ?? null, feasibility: proposal.priority_feasibility ?? null, urgency: proposal.priority_urgency ?? null, note: proposal.priority_note || null }} />;
  }

  if (recordType === "INSPECTION") {
    const { data: event } = await supabase.from("inspection_events").select("id,visit_date,workflow_status").eq("record_id", recordId).maybeSingle();
    if (!event) return null;
    const [{ data: links }, { count: evidenceCount }, { data: departments }, { data: profiles }] = await Promise.all([
      supabase.from("inspection_action_links").select("action_id,offset_days").eq("inspection_event_id", event.id),
      supabase.from("evidence_links").select("id", { count: "exact", head: true }).eq("record_id", recordId),
      supabase.from("departments").select("id,name,short_name").eq("is_active", true).order("name"),
      supabase.from("profiles").select("user_id,full_name,email,primary_department_id").eq("is_active", true).order("full_name", { ascending: true, nullsFirst: false }),
    ]);
    const actionIds = (links ?? []).map((x: any) => x.action_id).filter(Boolean);
    const { data: actions } = actionIds.length ? await supabase.from("actions").select("id,due_date,workflow_status").in("id", actionIds) : { data: [] as any[] };
    const actionMap = new Map((actions ?? []).map((x: any) => [x.id, x]));
    const milestones = (links ?? []).map((x: any) => ({ offset: Number(x.offset_days), status: actionMap.get(x.action_id)?.workflow_status || "NOT_STARTED", dueDate: actionMap.get(x.action_id)?.due_date || "-" }));
    const incomplete = (actions ?? []).filter((x: any) => !["COMPLETED", "CANCELLED", "NOT_APPLICABLE"].includes(String(x.workflow_status))).length;
    return <InspectionWorkflowClient recordId={recordId} status={event.workflow_status} visitDate={event.visit_date} canManage={user.permissions.includes("inspections.manage") || user.permissions.includes("plans.manage")} departments={(departments ?? []) as any[]} profiles={withoutTestAccounts((profiles ?? []) as any[]).map((p: any) => ({ ...p, id: p.user_id }))} milestones={milestones} evidenceCount={evidenceCount ?? 0} incompleteCount={incomplete} />;
  }

  if (recordType === "INDICATOR_MEASUREMENT") {
    const { data: measurement } = await supabase.from("indicator_measurements").select("id,indicator_assignment_id,workflow_status,numerator_value,denominator_value,raw_value,calculated_value,result_level").eq("record_id", recordId).maybeSingle();
    if (!measurement) return null;
    const { data: assignment } = await supabase.from("indicator_assignments").select("indicator_version_id,local_target").eq("id", measurement.indicator_assignment_id).maybeSingle();
    const { data: version } = assignment?.indicator_version_id ? await supabase.from("indicator_definition_versions").select("calculation_type,unit").eq("id", assignment.indicator_version_id).maybeSingle() : { data: null };
    const canManage = user.permissions.includes("indicators.manage");
    return <IndicatorWorkflowClient recordId={recordId} status={measurement.workflow_status} canEnter={canManage || user.permissions.includes("indicators.enter")} canVerify={canManage || user.permissions.includes("indicators.verify")} numerator={measurement.numerator_value} denominator={measurement.denominator_value} rawValue={measurement.raw_value} calculatedValue={measurement.calculated_value} resultLevel={measurement.result_level} localTarget={assignment?.local_target ?? null} unit={version?.unit ?? null} calculationType={version?.calculation_type ?? null} />;
  }

  if (recordType === "INCIDENT") {
    const { data: incident } = await supabase.from("incidents").select("id,workflow_status,investigation_required,rca_required,verified_initial_response,harm_status,serious_event_flag").eq("record_id", recordId).maybeSingle();
    if (!incident) return null;
    const [{ data: report }, { data: links }, { count: evidenceCount }] = await Promise.all([
      supabase.from("incident_reports").select("initial_response_description").eq("incident_id", incident.id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
      supabase.from("record_links").select("target_record_id").eq("source_record_id", recordId).eq("relation_type", "HAS_ACTION"),
      supabase.from("evidence_links").select("id", { count: "exact", head: true }).eq("record_id", recordId),
    ]);
    const actionRecordIds = (links ?? []).map((row: any) => row.target_record_id).filter(Boolean);
    const { data: actions } = actionRecordIds.length ? await supabase.from("actions").select("record_id,workflow_status").in("record_id", actionRecordIds) : { data: [] as any[] };
    const activeActions = (actions ?? []).filter((row: any) => !["CANCELLED", "NOT_APPLICABLE"].includes(String(row.workflow_status)));
    const incomplete = activeActions.filter((row: any) => row.workflow_status !== "COMPLETED").length;
    // Minh chứng nộp ở các việc khắc phục liên kết cũng tính cho sự cố (khớp qlcl_close_incident_v1).
    const { count: actionEvidenceCount } = actionRecordIds.length ? await supabase.from("evidence_links").select("id", { count: "exact", head: true }).in("record_id", actionRecordIds) : { count: 0 };
    return <IncidentWorkflowClient recordId={recordId} status={incident.workflow_status} canTriage={user.permissions.includes("incident.triage")} canInvestigate={user.permissions.includes("incident.investigate") || user.permissions.includes("incident.triage")} canClose={user.permissions.includes("incident.close")} initialSafetyRecorded={!!String(report?.initial_response_description || incident.verified_initial_response || "").trim()} initialHarmStatus={String(incident.harm_status || "NO_HARM")} seriousEvent={!!incident.serious_event_flag} investigationRequired={!!incident.investigation_required} rcaRequired={!!incident.rca_required} actionCount={activeActions.length} incompleteActionCount={incomplete} evidenceCount={(evidenceCount ?? 0) + (actionEvidenceCount ?? 0)} />;
  }

  if (recordType === "CAPA") {
    const { data: capa } = await supabase.from("capas").select("id,workflow_status,approval_required,rca_analysis_id,required_resources").eq("record_id", recordId).maybeSingle();
    if (!capa) return null;
    // Người tạo CAPA không được tự phê duyệt (kiểm soát ở /api/capa/[id]/workflow);
    // biết trước để khóa nút và nói rõ lý do thay vì bấm xong mới báo lỗi.
    const { data: capaRecord } = await supabase.from("records").select("created_by").eq("id", recordId).maybeSingle();
    const isCreator = !!capaRecord?.created_by && capaRecord.created_by === user.id && await twoPersonApprovalRequiredForRecord(recordId);
    const [{ data: links }, { count: evidenceCount }, { count: reviewCount }, rcaResult, { data: latestReview }] = await Promise.all([
      supabase.from("capa_action_links").select("action_id,action_type").eq("capa_id", capa.id),
      supabase.from("evidence_links").select("id", { count: "exact", head: true }).eq("record_id", recordId),
      supabase.from("capa_effectiveness_reviews").select("id", { count: "exact", head: true }).eq("capa_id", capa.id),
      capa.rca_analysis_id ? supabase.from("rca_analyses").select("status,conclusion").eq("id", capa.rca_analysis_id).maybeSingle() : Promise.resolve({ data: null }),
      supabase.from("capa_effectiveness_reviews").select("result").eq("capa_id", capa.id).order("review_no", { ascending: false }).limit(1).maybeSingle(),
    ] as any);
    const actionIds = (links ?? []).map((row: any) => row.action_id).filter(Boolean);
    const { data: actions } = actionIds.length ? await supabase.from("actions").select("id,record_id,workflow_status").in("id", actionIds) : { data: [] as any[] };
    // Minh chứng nộp ở các việc khắc phục/phòng ngừa liên kết cũng tính cho CAPA (khớp qlcl_request_capa_effectiveness_v1).
    const actionRecordIds = (actions ?? []).map((row: any) => row.record_id).filter(Boolean);
    const { count: actionEvidenceCount } = actionRecordIds.length ? await supabase.from("evidence_links").select("id", { count: "exact", head: true }).in("record_id", actionRecordIds) : { count: 0 };
    const incomplete = (actions ?? []).filter((row: any) => !["COMPLETED", "CANCELLED", "NOT_APPLICABLE"].includes(String(row.workflow_status))).length;
    return <CapaWorkflowClient recordId={recordId} isCreator={isCreator} status={capa.workflow_status} canManage={user.permissions.includes("capa.manage")} approvalRequired={!!capa.approval_required} hasCompletedRca={rcaResult.data?.status === "COMPLETED" && !!String(rcaResult.data?.conclusion || "").trim()} correctiveCount={(links ?? []).filter((x: any) => x.action_type === "CORRECTIVE").length} preventiveCount={(links ?? []).filter((x: any) => x.action_type === "PREVENTIVE").length} incompleteActionCount={incomplete} evidenceCount={(evidenceCount ?? 0) + (actionEvidenceCount ?? 0)} effectivenessReviewCount={reviewCount ?? 0} requiredResources={capa.required_resources || ""} latestEffectivenessResult={latestReview?.result || null} />;
  }

  if (recordType === "FINDING") {
    const { data: finding } = await supabase.from("findings").select("id,owner_user_id,workflow_status").eq("record_id", recordId).maybeSingle();
    if (!finding) return null;
    const [{ data: links }, { count: evidenceCount }] = await Promise.all([
      supabase.from("finding_action_links").select("action_id").eq("finding_id", finding.id),
      supabase.from("evidence_links").select("id", { count: "exact", head: true }).eq("record_id", recordId),
    ]);
    const actionIds = (links ?? []).map((row: any) => row.action_id).filter(Boolean);
    const { data: actions } = actionIds.length ? await supabase.from("actions").select("id,workflow_status").in("id", actionIds) : { data: [] as any[] };
    const incomplete = (actions ?? []).filter((row: any) => row.workflow_status !== "COMPLETED").length;
    const canManage = user.permissions.includes("findings.manage");
    const canOperate = canManage || finding.owner_user_id === user.id;
    return <FindingWorkflowClient recordId={recordId} status={finding.workflow_status} canOperate={canOperate} canManage={canManage} actionCount={actionIds.length} incompleteActionCount={incomplete} evidenceCount={evidenceCount ?? 0} />;
  }

  if (recordType === "RISK") {
    const { data: risk } = await supabase.from("risks").select("id,owner_user_id,workflow_status").eq("record_id", recordId).maybeSingle();
    if (!risk) return null;
    const [{ data: links }, { count: evidenceCount }, { data: latestAssessment }, { data: matrices }] = await Promise.all([
      supabase.from("risk_action_links").select("action_id").eq("risk_id", risk.id),
      supabase.from("evidence_links").select("id", { count: "exact", head: true }).eq("record_id", recordId),
      supabase.from("risk_assessments").select("assessment_type,assessment_date,severity,likelihood,calculated_score,calculated_level,rationale").eq("risk_id", risk.id).order("assessment_date", { ascending: false }).order("created_at", { ascending: false }).limit(1).maybeSingle(),
      supabase.from("risk_matrix_versions").select("id,name,version_no,effective_from,effective_to,severity_scale_max,likelihood_scale_max,status,published_at").eq("status", "PUBLISHED").order("effective_from", { ascending: false, nullsFirst: false }).order("published_at", { ascending: false, nullsFirst: false }),
    ]);
    const actionIds = (links ?? []).map((row: any) => row.action_id).filter(Boolean);
    const { data: actions } = actionIds.length ? await supabase.from("actions").select("id,workflow_status").in("id", actionIds) : { data: [] as any[] };
    const activeActions = (actions ?? []).filter((row: any) => !["CANCELLED", "NOT_APPLICABLE"].includes(row.workflow_status));
    const incomplete = activeActions.filter((row: any) => row.workflow_status !== "COMPLETED").length;
    const today = todayHcm();
    const effectiveMatrix = (matrices ?? []).find((row: any) => (!row.effective_from || row.effective_from <= today) && (!row.effective_to || row.effective_to >= today)) || (matrices ?? [])[0] || null;
    const matrix = effectiveMatrix ? {
      id: effectiveMatrix.id,
      name: effectiveMatrix.name,
      versionNo: effectiveMatrix.version_no,
      severityMax: effectiveMatrix.severity_scale_max,
      likelihoodMax: effectiveMatrix.likelihood_scale_max,
    } : null;
    const assessment = latestAssessment ? {
      assessmentType: latestAssessment.assessment_type,
      assessmentDate: latestAssessment.assessment_date,
      severity: latestAssessment.severity,
      likelihood: latestAssessment.likelihood,
      calculatedScore: latestAssessment.calculated_score,
      calculatedLevel: latestAssessment.calculated_level,
      rationale: latestAssessment.rationale,
    } : null;
    return <RiskWorkflowClient recordId={recordId} status={risk.workflow_status} canManage={user.permissions.includes("risk.manage")} actionCount={activeActions.length} incompleteActionCount={incomplete} evidenceCount={evidenceCount ?? 0} latestAssessment={assessment} matrix={matrix} />;
  }

  return null;
}
