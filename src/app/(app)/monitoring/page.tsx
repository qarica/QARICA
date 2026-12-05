import Link from "next/link";
import { redirect } from "next/navigation";
import { KpiCard } from "@/components/kpi-card";
import { MeasureWorkspaceBar } from "@/components/measure-workspace-bar";
import { MonitoringClient } from "@/components/monitoring-client";
import { PageHeader } from "@/components/page-header";
import { TqmPrincipleLine } from "@/components/tqm-principle-line";
import { Preset5SCreateClient } from "@/components/preset-5s-create-client";
import { ProcedurePresetCreateClient } from "@/components/procedure-preset-create-client";
import { PROCEDURE_CHECKLIST_PRESETS } from "@/lib/procedure-checklist-presets";
import { TqmDonut, TqmHorizontalBars, TqmTrend } from "@/components/tqm-charts";
import { TQM_CHART_CSS } from "@/lib/tqm-chart-css";
import { hasAnyPermission, requireUserContext } from "@/lib/auth";
import { isOperationallyHiddenStatus } from "@/lib/operational-record";
import { createClient } from "@/lib/supabase/server";
import { getWorkYear } from "@/lib/work-year";

export default async function MonitoringPage({ searchParams }: { searchParams: Promise<{ tab?: string; filter?: string }> }) {
  const { user } = await requireUserContext();
  if (!hasAnyPermission(user, ["monitoring.view", "monitoring.perform", "checklists.view", "checklists.manage"])) redirect("/dashboard?forbidden=1");
  const year = await getWorkYear();
  // Khuôn Kho hóa chất: biểu đồ (xu hướng, kết quả bảng kiểm, theo khoa/phòng) chuyển sang tab "Phân tích giám sát", hiện sẵn.
  const sp = await searchParams;
  const tab = sp.tab === "analytics" ? "analytics" : "monitoring";
  const overdueOnly = sp.filter === "overdue";
  const supabase = await createClient();
  const [templatesRes, versionsRes, roundsRes, departmentsRes] = await Promise.all([
    supabase.from("checklist_templates").select("id,code,source_code,name,description,owner_department_id,is_active,created_at,updated_at").order("updated_at", { ascending: false }),
    supabase.from("checklist_versions").select("id,checklist_template_id,version_no,status,effective_from,effective_to,scoring_method,published_at").order("version_no", { ascending: false }),
    supabase.from("monitoring_rounds").select("id,record_id,checklist_version_id,work_year,scheduled_date,target_department_id,target_area,workflow_status,started_at,completed_at").eq("work_year", year).neq("workflow_status", "CANCELLED").order("scheduled_date", { ascending: false, nullsFirst: false }).order("started_at", { ascending: false, nullsFirst: false }),
    supabase.from("departments").select("id,name,short_name").eq("is_active", true).order("name"),
  ]);

  const versions = (versionsRes.data ?? []) as any[];
  const latestVersionMap = new Map<string, any>();
  for (const version of versions) {
    const current = latestVersionMap.get(version.checklist_template_id);
    if (!current || Number(version.version_no) > Number(current.version_no)) latestVersionMap.set(version.checklist_template_id, version);
  }
  const latestVersionIds = Array.from(latestVersionMap.values()).map((version:any)=>version.id).filter(Boolean);
  const [sectionsRes, itemsRes] = latestVersionIds.length ? await Promise.all([
    supabase.from("checklist_sections").select("id,checklist_version_id").in("checklist_version_id", latestVersionIds),
    supabase.from("checklist_items").select("id,checklist_version_id").in("checklist_version_id", latestVersionIds),
  ]) : [{ data: [], error: null }, { data: [], error: null }];

  const rounds = (roundsRes.data ?? []) as any[];
  const roundIds = rounds.map((x) => x.id).filter(Boolean);
  const roundRecordIds = rounds.map((x) => x.record_id).filter(Boolean);
  const [recordsRes, roundResponsesRes] = await Promise.all([
    roundRecordIds.length ? supabase.from("records").select("id,record_code,title,lifecycle_status").in("id", roundRecordIds) : Promise.resolve({ data: [], error: null }),
    roundIds.length ? supabase.from("checklist_responses").select("monitoring_round_id,result_status,answer_value").in("monitoring_round_id", roundIds) : Promise.resolve({ data: [], error: null }),
  ]);
  const firstError = [templatesRes, versionsRes, sectionsRes, itemsRes, roundsRes, departmentsRes, recordsRes, roundResponsesRes].find((r: any) => r.error)?.error;
  const sectionCountMap = new Map<string, number>(); for (const row of sectionsRes.data ?? []) sectionCountMap.set((row as any).checklist_version_id, (sectionCountMap.get((row as any).checklist_version_id) ?? 0) + 1);
  const itemCountMap = new Map<string, number>(); for (const row of itemsRes.data ?? []) itemCountMap.set((row as any).checklist_version_id, (itemCountMap.get((row as any).checklist_version_id) ?? 0) + 1);
  const templateRows = (templatesRes.data ?? []).map((template: any) => { const latest = latestVersionMap.get(template.id); return { ...template, latest_version_no: latest?.version_no ?? null, latest_version_status: latest?.status ?? null, latest_version_id: latest?.id ?? null, scoring_method: latest?.scoring_method ?? null, effective_from: latest?.effective_from ?? null, section_count: latest?.id ? sectionCountMap.get(latest.id) ?? 0 : 0, item_count: latest?.id ? itemCountMap.get(latest.id) ?? 0 : 0 }; });
  const recordMap = new Map((recordsRes.data ?? []).map((r: any) => [r.id, r]));
  const versionById = new Map(versions.map((v: any) => [v.id, v]));
  const templateNameMap = new Map((templatesRes.data ?? []).map((t: any) => [t.id, t.name]));
  const responsesByRound = new Map<string, any[]>();
  for (const response of roundResponsesRes.data ?? []) { const key = (response as any).monitoring_round_id; responsesByRound.set(key, [...(responsesByRound.get(key) ?? []), response]); }
  const monitoringRows = rounds.filter((round: any) => { const record = recordMap.get(round.record_id) as any; return !!record && !isOperationallyHiddenStatus(record.lifecycle_status) && round.workflow_status !== "CANCELLED"; }).map((round: any) => {
    const record = recordMap.get(round.record_id) as any; const version = versionById.get(round.checklist_version_id) as any; const responses = responsesByRound.get(round.id) ?? [];
    const waitingRecheck = round.workflow_status === "IN_PROGRESS" && responses.some((x: any) => x.result_status === "FAIL" && x.answer_value?.followup?.status === "PENDING_RECHECK");
    const phase = round.workflow_status === "SCHEDULED" ? "NEEDS_CHECK" : round.workflow_status === "IN_PROGRESS" && !responses.length ? "IN_PROGRESS" : waitingRecheck ? "WAITING_RECHECK" : round.workflow_status === "AWAITING_CONFIRMATION" ? "AWAITING_CONFIRMATION" : ["CONFIRMED", "CLOSED"].includes(round.workflow_status) ? "DONE" : "OTHER";
    const pass = responses.filter((x:any)=>String(x.result_status).toUpperCase()==="PASS").length; const fail = responses.filter((x:any)=>String(x.result_status).toUpperCase()==="FAIL").length; const scored=pass+fail;
    return { ...round, record_code: record?.record_code || "-", title: record?.title || "Đợt giám sát", checklist_name: templateNameMap.get(version?.checklist_template_id) || "Bảng kiểm", phase, pass, fail, scored, pass_pct: scored?Math.round(pass/scored*100):null };
  });
  const departments = (departmentsRes.data ?? []) as any[]; const depMap=new Map(departments.map((d:any)=>[d.id,d.short_name||d.name]));
  const canManageTemplates = user.permissions.includes("checklists.manage"); const canCreateRounds = user.permissions.includes("monitoring.perform"); const publishedTemplates = templateRows.filter((x: any) => x.latest_version_status === "PUBLISHED").length;
  const allPass=monitoringRows.reduce((s,x)=>s+x.pass,0),allFail=monitoringRows.reduce((s,x)=>s+x.fail,0),allScored=allPass+allFail; const passPct=allScored?Math.round(allPass/allScored*100):0; const done=monitoringRows.filter((x:any)=>x.phase==="DONE").length; const completionPct=monitoringRows.length?Math.round(done/monitoringRows.length*100):0;
  const months=Array.from({length:12},(_,i)=>({label:`T${i+1}`,value:0})); for(const x of monitoringRows){const m=Number(String(x.scheduled_date||"").slice(5,7));if(m>=1&&m<=12)months[m-1].value+=1}
  const depAgg=new Map<string,{pass:number;fail:number}>(); for(const x of monitoringRows){const key=x.target_department_id||"none";const a=depAgg.get(key)||{pass:0,fail:0};a.pass+=x.pass;a.fail+=x.fail;depAgg.set(key,a)}
  const depBars=Array.from(depAgg.entries()).map(([id,a])=>{const total=a.pass+a.fail;const pct=total?Math.round(a.pass/total*100):0;return{label:String(depMap.get(id)||"Chưa xác định"),value:pct,tone:pct>=90?"green" as const:pct>=75?"blue" as const:pct>=60?"amber" as const:"red" as const,caption:`${total} mục đã chấm`}}).sort((a,b)=>a.value-b.value).slice(0,10);

  return <div className="page-stack monitoring-workspace tqm-workspace">
    <style>{TQM_CHART_CSS + `.monitoring-workspace .tqm-kpis{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.monitoring-workspace .tqm-kpi{background:#fff;border:1px solid #e1e9ec;border-left:3px solid #1d4ed8;border-radius:12px;padding:10px 14px}.monitoring-workspace .tqm-kpi span{font-size:10px;color:#718187;font-weight:800;text-transform:uppercase}.monitoring-workspace .tqm-kpi strong{display:block;font-size:26px;line-height:1;margin-top:4px}.monitoring-workspace .tqm-kpi small{font-size:10px;color:#7d8c92}.monitoring-workspace .tqm-grid{display:grid;grid-template-columns:1.2fr .8fr;gap:14px}.monitoring-workspace .tqm-head{padding:17px 18px 6px}.monitoring-workspace .tqm-head h2{margin:0;font-size:15px}.monitoring-workspace .tqm-head p{margin:4px 0 0;color:#74838a;font-size:11px}.monitoring-workspace{overflow-x:clip}.monitoring-workspace .detail-label{font-size:10px;font-weight:900;letter-spacing:.1em;color:#6c7d84;margin:2px;text-transform:uppercase}
    /* Yêu cầu thực tế: "Rà soát vỡ giao diện" - .monitoring-hero/.monitoring-hero-meta/.monitoring-flow
       chưa từng có CSS cơ bản ở đâu (chỉ có qlvb-theme.css ghi đè MÀU giả định đã có style nền), nên 4
       span trong .monitoring-hero-meta và dòng "Luồng TQM..." render dính liền nhau không cách dòng/khung. */
    .monitoring-workspace .monitoring-hero{position:relative;overflow:hidden;display:flex;flex-wrap:wrap;gap:18px;justify-content:space-between;align-items:flex-start;background:var(--brand-soft);border:1px solid var(--line);border-radius:18px;padding:20px 22px}
    .monitoring-workspace .monitoring-hero:after{content:"";position:absolute;inset:0;pointer-events:none}
    .monitoring-workspace .monitoring-hero>div:first-child{position:relative;min-width:260px;flex:1 1 320px}
    .monitoring-workspace .monitoring-hero h1{margin:4px 0 0;font-size:22px}
    .monitoring-workspace .monitoring-hero p{margin:8px 0 0;color:#475569;font-size:12px;max-width:560px;line-height:1.5}
    .monitoring-workspace .monitoring-hero-meta{position:relative;display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
    .monitoring-workspace .monitoring-hero-meta span{display:inline-flex;align-items:center;border:1px solid var(--line);border-radius:999px;background:#fff;padding:6px 12px;font-size:11px;font-weight:700;color:#334155}
    .monitoring-workspace .monitoring-flow{position:relative;flex:0 0 auto;min-width:220px;max-width:280px;border:1px solid var(--line);border-radius:14px;background:#fff;padding:14px 16px}
    .monitoring-workspace .monitoring-flow small{display:block;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:var(--muted)}
    .monitoring-workspace .monitoring-flow strong{display:block;margin-top:6px;font-size:12px;line-height:1.6;color:#1e293b;font-weight:700}
    .monitoring-workspace .monitoring-flow .flow-line{height:4px;border-radius:4px;margin-top:10px;background:linear-gradient(90deg,#1D4ED8 0 35%,#93c5fd 35% 68%,#dbeafe 68%)}
    @media(max-width:700px){.monitoring-workspace .monitoring-hero{flex-direction:column}.monitoring-workspace .monitoring-hero{gap:10px;padding:13px 12px;min-height:0;height:auto}.monitoring-workspace .monitoring-hero>div:first-child{min-width:0;flex:0 1 auto;width:100%}.monitoring-workspace .monitoring-hero h1{font-size:20px}.monitoring-workspace .monitoring-hero p{margin-top:5px}.monitoring-workspace .monitoring-hero-meta{gap:5px;margin-top:9px}.monitoring-workspace .monitoring-hero-meta span{padding:4px 8px;font-size:10px}.monitoring-workspace .monitoring-flow{min-width:0;max-width:none;width:100%;padding:9px 11px}.monitoring-workspace .monitoring-flow strong{margin-top:3px;line-height:1.4}.monitoring-workspace .monitoring-flow .flow-line{margin-top:6px}}
    @media(max-width:900px){.monitoring-workspace .tqm-grid{grid-template-columns:1fr}.monitoring-workspace .tqm-kpis{grid-template-columns:1fr 1fr}}`}</style>
    <PageHeader title="Giám sát & Bảng kiểm" description={`Nhìn tình hình giám sát toàn viện trước, sau đó drill-down vào từng bảng kiểm và từng đợt · ${templateRows.length} mẫu bảng kiểm (${publishedTemplates} đã phát hành).`} icon="list-checks"/>
    {/* Gộp từ hero cũ: "Luồng TQM" thành dòng Quản lý theo quá trình; link Tổng hợp 5S thành tab của thanh luồng việc;
        số đợt / việc cần xử lý đã có ở ô chỉ số bên dưới nên không lặp lại. */}
    <TqmPrincipleLine purpose="Giám sát theo bảng kiểm chuẩn để phát hiện điểm chưa đạt, khắc phục, kiểm tra lại và chuẩn hóa." workflow={["Chuẩn", "Giám sát", "Phát hiện", "Khắc phục", "Recheck", "Chuẩn hóa"]} related={[{ label: "Findings", href: "/findings" }, { label: "Chỉ số chất lượng", href: "/indicators" }]} showSteps/>
    <MeasureWorkspaceBar active={tab} year={year}/>
    {firstError ? <div className="alert error">Một phần dữ liệu chưa tải được: {firstError.message}</div> : null}
    <section className="tqm-kpis">
      <KpiCard icon="badge-check" tone="green" label="Tỷ lệ mục đạt" value={`${passPct}%`} caption={`${allPass}/${allScored || 0} mục được chấm đạt`} href="/monitoring?tab=analytics" active={tab==="analytics"} />
      <KpiCard icon="check-square" tone="blue" label="Hoàn thành đợt giám sát" value={`${completionPct}%`} caption={`${done}/${monitoringRows.length} đợt đã xác nhận/đóng`} />
      <KpiCard icon="calendar-days" tone="purple" label="Lượt giám sát năm" value={monitoringRows.length} caption="Tổng đợt không bị hủy" />
      {/* Ô "Cần xử lý" (tổng) đã gộp: đúng bằng tổng 4 ô giai đoạn Cần kiểm / Đang kiểm / Chờ kiểm lại / Chờ QLCL ngay bên dưới. */}
    </section>
    {tab==="analytics"?<><section className="tqm-grid"><article className="panel"><div className="tqm-head"><h2>Xu hướng lượt giám sát 12 tháng</h2><p>Cho biết nhịp triển khai giám sát trong năm.</p></div><TqmTrend points={months} unit=""/></article><article className="panel"><div className="tqm-head"><h2>Kết quả bảng kiểm</h2><p>Tổng hợp PASS/FAIL từ các mục đã chấm.</p></div><TqmDonut value={passPct} label="Mục đạt" segments={[{label:"Đạt",value:allPass,tone:"brand"},{label:"Chưa đạt",value:allFail,tone:"red"}]} /></article></section>
    <section className="panel"><div className="tqm-head"><h2>Giám sát theo khoa/phòng</h2><p>Xếp đơn vị có tỷ lệ mục đạt thấp lên trước để QLCL ưu tiên hỗ trợ và giám sát lại.</p></div>{depBars.length?<TqmHorizontalBars rows={depBars} max={100}/>:<div className="empty-state">Chưa có dữ liệu chấm điểm theo khoa/phòng.</div>}</section></>:null}
    {tab==="monitoring"?<><div className="detail-label">BẢNG KIỂM & ĐỢT GIÁM SÁT CHI TIẾT</div>
    <ProcedurePresetCreateClient departments={departments} canManage={canManageTemplates} presets={PROCEDURE_CHECKLIST_PRESETS.map((p) => ({ key: p.key, name: p.name, summary: p.summary, sectionCount: p.sections.length, itemCount: p.sections.reduce((n, s) => n + s.items.length, 0), criticalCount: p.sections.reduce((n, s) => n + s.items.filter((i) => i.critical).length, 0), created: templateRows.some((t: any) => t.source_code === p.sourceCode) }))} />
    {!templateRows.some((t: any) => t.source_code === "BK01.V1_QLCL.QĐ.06" || t.code === "BK01.V1_QLCL.QĐ.06") ? <Preset5SCreateClient departments={departments} canManage={canManageTemplates} /> : null}
    {overdueOnly ? <div className="scope-note">Đang lọc: <strong>Đợt giám sát quá ngày dự kiến chưa thực hiện</strong> · <Link className="table-link" href="/monitoring">Bỏ lọc</Link></div> : null}
    <MonitoringClient initialRoundFilter={overdueOnly ? "OVERDUE" : undefined} year={year} canManageTemplates={canManageTemplates} canCreateRounds={canCreateRounds} templateRows={templateRows as any[]} monitoringRows={monitoringRows as any[]} departments={departments} /></>:null}
  </div>;
}
