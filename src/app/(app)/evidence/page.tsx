import Link from "next/link";
import { redirect } from "next/navigation";
import { KpiCard } from "@/components/kpi-card";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { TqmDonut, TqmHorizontalBars, TqmTrend } from "@/components/tqm-charts";
import { TQM_CHART_CSS } from "@/lib/tqm-chart-css";
import { EvidenceDeleteButton } from "@/components/evidence-delete-button";
import { TqmPrincipleLine } from "@/components/tqm-principle-line";
import { WorkspaceFlowBar } from "@/components/workspace-flow-bar";
import { hasAnyPermission, requireUserContext } from "@/lib/auth";
import { formatDate, formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { YearFilter } from "@/components/year-filter";
import { parseYearFilter, yearBounds } from "@/lib/year-filter";

const SOURCE_MODULE_LABEL:Record<string,string>={INCIDENT:"Sự cố & Phản ánh",FEEDBACK:"Sự cố & Phản ánh",CAPA:"Khắc phục & CAPA",FINDING:"Khắc phục & CAPA",ASSESSMENT:"Đánh giá & Kiểm tra",EXTERNAL_ASSESSMENT:"Đánh giá & Kiểm tra",AUDIT:"Đánh giá & Kiểm tra",INSPECTION:"Đánh giá & Kiểm tra",RISK:"Rủi ro & FMEA",FMEA:"Rủi ro & FMEA",IMPROVEMENT_PROJECT:"Cải tiến chất lượng",IMPROVEMENT_PROPOSAL:"Cải tiến chất lượng"};
function mimeClass(mime:string,filename:string){
 const m=String(mime||"").toLowerCase();const f=String(filename||"").toLowerCase();
 if(m.startsWith("image/")||/\.(jpg|jpeg|png|gif|webp)$/.test(f))return"Hình ảnh";
 if(m.startsWith("video/")||/\.(mp4|mov|avi|webm)$/.test(f))return"Video";
 if(m.includes("pdf")||m.includes("word")||m.includes("spreadsheet")||m.includes("excel")||m.includes("presentation")||/\.(pdf|docx?|xlsx?|pptx?)$/.test(f))return"Tài liệu";
 if(m.includes("csv")||m.includes("json")||/\.(csv|json)$/.test(f))return"Dữ liệu/Export";
 return"Khác";
}
function fmtGb(bytes:number){return `${(bytes/1024/1024/1024).toFixed(1)} GB`}

export default async function EvidencePage({searchParams}:{searchParams:Promise<{tab?:string;filter?:string;year?:string}>}){
 const {user}=await requireUserContext();if(!hasAnyPermission(user,["evidence.upload","evidence.review","criteria.view"]))redirect("/dashboard?forbidden=1");const canDelete=hasAnyPermission(user,["evidence.upload"]);const supabase=await createClient();const yearFilter=parseYearFilter((await searchParams).year);const yb=yearFilter?yearBounds(yearFilter):null;const byYear=<Q extends {gte:(c:string,v:string)=>Q;lt:(c:string,v:string)=>Q}>(q:Q):Q=>yb?q.gte("uploaded_at",yb.start).lt("uploaded_at",yb.end):q;
 const [recentRes,totalRes,validCountRes,pendingCountRes,allSizesRes]=await Promise.all([
  byYear(supabase.from("evidence").select("id,title,evidence_type,mime_type,document_number,document_date,validity_status,uploaded_at,owner_department_id,original_file_name,file_size")).order("uploaded_at",{ascending:false}).limit(300),
  byYear(supabase.from("evidence").select("id",{count:"exact",head:true})),
  byYear(supabase.from("evidence").select("id",{count:"exact",head:true})).eq("validity_status","VALID"),
  byYear(supabase.from("evidence").select("id",{count:"exact",head:true})).eq("validity_status","PENDING"),
  supabase.from("evidence").select("file_size"),
 ]);
 const rows=(recentRes.data??[]) as any[];const total=totalRes.count??0,valid=validCountRes.count??0,pending=pendingCountRes.count??0,otherReview=Math.max(0,total-valid-pending),validPct=total?Math.round(valid/total*100):0;
 const storageUsedBytes=((allSizesRes.data??[]) as any[]).reduce((s,x)=>s+Number(x.file_size||0),0);
 const departmentIds=Array.from(new Set(rows.map(r=>r.owner_department_id).filter(Boolean)));const deps=departmentIds.length?await supabase.from("departments").select("id,name,short_name").in("id",departmentIds):{data:[],error:null};const depMap=new Map((deps.data??[]).map((r:any)=>[r.id,r.short_name||r.name]));
 const evidenceIds=rows.map(r=>r.id);const linksRes=evidenceIds.length?await supabase.from("evidence_links").select("evidence_id,record_id").in("evidence_id",evidenceIds):{data:[],error:null};
 const linkRecordIds=Array.from(new Set(((linksRes.data??[]) as any[]).map((l:any)=>String(l.record_id))));
 const linkedRecordsRes=linkRecordIds.length?await supabase.from("records").select("id,record_code,record_type").in("id",linkRecordIds):{data:[],error:null};
 const recordById=new Map(((linkedRecordsRes.data??[]) as any[]).map((r:any)=>[String(r.id),r]));
 const linkByEvidence=new Map<string,{code:string;type:string}>();((linksRes.data??[]) as any[]).forEach((l:any)=>{if(linkByEvidence.has(l.evidence_id))return;const r=recordById.get(String(l.record_id));if(r)linkByEvidence.set(l.evidence_id,{code:r.record_code,type:r.record_type})});
 const sampleValid=rows.filter(r=>r.validity_status==="VALID").length,sampleOther=Math.max(0,rows.length-sampleValid),sampleValidPct=rows.length?Math.round(sampleValid/rows.length*100):0;
 const typeMap=new Map<string,number>();const depAgg=new Map<string,number>();const sourceAgg=new Map<string,number>();const months=Array.from({length:12},(_,i)=>({label:`T${i+1}`,value:0}));rows.forEach(r=>{const t=mimeClass(r.mime_type,r.original_file_name);typeMap.set(t,(typeMap.get(t)||0)+1);const d=String(depMap.get(r.owner_department_id)||"Chưa xác định");depAgg.set(d,(depAgg.get(d)||0)+1);const link=linkByEvidence.get(r.id);const src=link?(SOURCE_MODULE_LABEL[link.type]||"Khác"):"Chưa liên kết";sourceAgg.set(src,(sourceAgg.get(src)||0)+1);const x=new Date(r.uploaded_at);if(!Number.isNaN(x.getTime()))months[x.getMonth()].value++});
 const depBars=Array.from(depAgg.entries()).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([label,value],i)=>({label,value,tone:(i<3?"brand":"blue") as any}));
 const typeTones=["blue","green","amber","red","slate"] as const;const typeSegments=Array.from(typeMap.entries()).sort((a,b)=>b[1]-a[1]).map(([label,value],i)=>({label,value,tone:typeTones[i%typeTones.length]}));
 const sourceBars=Array.from(sourceAgg.entries()).sort((a,b)=>b[1]-a[1]).map(([label,value],i)=>({label,value,tone:(i<3?"brand":"blue") as any}));
 const firstError=[recentRes,totalRes,validCountRes,pendingCountRes,allSizesRes,deps,linksRes,linkedRecordsRes].find((x:any)=>x.error)?.error;
 // Khuôn Kho hóa chất (như các nhóm QLCL khác): tab Minh chứng / Phân tích + thanh "Cần xử lý"; ô chỉ số bấm để lọc.
 const sp=await searchParams;const tab=sp.tab==="analytics"?"analytics":"list";const filter=["pending","other"].includes(String(sp.filter||""))?String(sp.filter):"";
 const FILTER_LABEL:Record<string,string>={pending:"Minh chứng chưa xác nhận",other:"Minh chứng cần rà soát khác"};
 const listRows=filter==="pending"?rows.filter(r=>r.validity_status==="PENDING"):filter==="other"?rows.filter(r=>!["VALID","PENDING"].includes(String(r.validity_status))):rows;
 return <div className="page-stack evidence-tqm">
  <style>{TQM_CHART_CSS+`.evidence-tqm .kpis{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px}@media(max-width:1150px){.evidence-tqm .kpis{grid-template-columns:repeat(3,minmax(0,1fr))}}.evidence-tqm .grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}.evidence-tqm .grid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.evidence-tqm .head{padding:16px 18px 4px}.evidence-tqm .head h2{margin:0;font-size:15px}.evidence-tqm .head p{margin:4px 0 0;color:#74838a;font-size:11px}@media(max-width:900px){.evidence-tqm .grid{grid-template-columns:1fr}.evidence-tqm .grid3{grid-template-columns:1fr}.evidence-tqm .kpis{grid-template-columns:1fr 1fr}}@media(max-width:760px){.evidence-table .table-wrap{overflow:visible!important}.evidence-table .table-wrap table{display:block!important;min-width:0!important;width:100%!important}.evidence-table .table-wrap thead{display:none!important}.evidence-table .table-wrap tbody{display:grid!important;gap:12px}.evidence-table .table-wrap tbody tr{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:0;padding:12px;border:1px solid #dce5ee;border-radius:14px;background:#fff;box-shadow:0 3px 12px #10233a0a}.evidence-table .table-wrap tbody td{display:grid!important;grid-template-columns:105px minmax(0,1fr);gap:9px;align-items:start;min-width:0!important;width:100%!important;padding:9px 0!important;border:0!important;border-bottom:1px solid #edf1f5!important;overflow-wrap:anywhere;white-space:normal!important}.evidence-table .table-wrap tbody td:last-child{border-bottom:0!important}.evidence-table .table-wrap tbody td[data-label]::before{content:attr(data-label);font-size:12px;font-weight:700;color:#64748b}.evidence-table .table-wrap tbody td[data-label="Thao tác"]{display:flex!important;flex-wrap:wrap;gap:8px;align-items:center;justify-content:flex-start!important}.evidence-table .table-wrap tbody td[data-label="Thao tác"]::before{flex:0 0 100%}}`}</style>
  <PageHeader eyebrow="TÀI LIỆU & MINH CHỨNG" title="Kho minh chứng" description="Một nơi lưu và tra cứu minh chứng dùng chung cho việc khắc phục, tự đánh giá, audit và các hồ sơ chất lượng khác." icon="folder-check" actions={<YearFilter value={yearFilter} label="Năm tải lên"/>}/>
  {/* Lưới lối tắt "Việc của tôi / Tự đánh giá / đánh giá nội bộ" cũ gộp vào phần Liên kết của dòng Quản lý theo quá trình. */}
  <TqmPrincipleLine purpose="Minh chứng gắn với hồ sơ nghiệp vụ; chỉ dùng làm căn cứ khi đã được xác nhận hợp lệ." workflow={["Tải lên", "Gắn hồ sơ", "Xác nhận", "Sử dụng làm căn cứ"]} related={[{ label: "Việc của tôi - nộp minh chứng từ việc khắc phục", href: "/tasks" }, { label: "Tự đánh giá - dùng cho tiêu chí", href: "/assessments" }, { label: "Đánh giá nội bộ / Truy vết - tra cứu theo đợt", href: "/audits" }]} showSteps/>
  <WorkspaceFlowBar ariaLabel="Luồng việc Kho minh chứng" active={tab} tabs={[{ key: "list", label: "Minh chứng", href: "/evidence", count: total }, { key: "analytics", label: "Phân tích", href: "/evidence?tab=analytics", count: null }]} chips={[{ n: pending, tone: "warning", text: `${pending} minh chứng chưa xác nhận`, href: "/evidence?filter=pending" }, { n: otherReview, tone: "danger", text: `${otherReview} minh chứng cần rà soát khác`, href: "/evidence?filter=other" }]} emptyText="Không có minh chứng nào cần xác nhận hay rà soát."/>
  {filter?<div className="scope-note">Đang lọc: <strong>{FILTER_LABEL[filter]}</strong> ({listRows.length} trong 300 bản gần nhất) · <Link className="table-link" href="/evidence">Bỏ lọc</Link></div>:null}
  {firstError?<div className="alert error">Không tải được đầy đủ kho minh chứng: {firstError.message}</div>:null}
  <section className="kpis">
   <KpiCard icon="folder-archive" tone="blue" label="Tổng minh chứng" value={total} href="/evidence" active={tab==="list"&&!filter} caption="Toàn bộ theo phạm vi được phép xem" />
   <KpiCard icon="badge-check" tone="green" label="Hợp lệ toàn kho" value={`${validPct}%`} caption={`${valid}/${total || 0} minh chứng`} />
   <KpiCard icon="calendar-days" tone="amber" label="Chưa xác nhận" value={pending} href="/evidence?filter=pending" active={filter==="pending"} caption="Trạng thái PENDING" />
   <KpiCard icon="triangle-alert" tone="red" label="Cần rà soát khác" value={otherReview} href="/evidence?filter=other" active={filter==="other"} caption="Khác VALID/PENDING" />
   <KpiCard icon="folder-check" tone="purple" label="Dung lượng đã dùng" value={fmtGb(storageUsedBytes)} caption="Toàn bộ file đã tải lên" />
   <KpiCard icon="file-text" tone="blue" label="Mẫu đang hiển thị" value={rows.length} href="/evidence?tab=analytics" active={tab==="analytics"} caption="Tối đa 300 bản gần nhất" />
  </section>
  {tab==="analytics"?<section className="grid3"><article className="panel"><div className="head"><h2>Cơ cấu minh chứng theo loại</h2><p>Phân loại theo mime-type/đuôi file thực tế trong tối đa 300 bản gần nhất.</p></div><TqmDonut value={rows.length?Math.round((typeMap.get("Tài liệu")||0)/rows.length*100):0} label="Tài liệu" segments={typeSegments.length?typeSegments:[{label:"Chưa có dữ liệu",value:1,tone:"slate"}]}/></article><article className="panel"><div className="head"><h2>Minh chứng theo nguồn</h2><p>Suy ra từ liên kết evidence_links tới hồ sơ nghiệp vụ; minh chứng chưa gắn hồ sơ nào tính riêng.</p></div><TqmHorizontalBars rows={sourceBars}/></article><article className="panel"><div className="head"><h2>Xu hướng tải minh chứng</h2><p>Phân bố thời điểm tải lên của tối đa 300 bản đang hiển thị.</p></div><TqmTrend points={months} unit=""/></article></section>:null}
  {tab==="analytics"?<section className="grid"><article className="panel"><div className="head"><h2>Hiệu lực của 300 bản gần nhất</h2><p>Tỷ lệ mẫu gần nhất: {sampleValidPct}% hợp lệ; dùng để quan sát cơ cấu gần đây, trong khi KPI phía trên là toàn kho.</p></div><TqmDonut value={sampleValidPct} label="Hợp lệ gần đây" segments={[{label:"Hợp lệ",value:sampleValid,tone:"green"},{label:"Chưa xác nhận hợp lệ",value:sampleOther,tone:"amber"}]}/></article><article className="panel"><div className="head"><h2>Minh chứng theo khoa/phòng</h2><p>Phân bố trong tối đa 300 bản gần nhất; dùng để định hướng drill-down, không phải xếp hạng toàn viện.</p></div><TqmHorizontalBars rows={depBars}/></article></section>:null}
  {tab==="list"?<section className="panel module-list-panel evidence-table"><div className="panel-title"><div><h2>{filter?FILTER_LABEL[filter]:"300 minh chứng gần nhất"}</h2><p>Số trên ô chỉ số tính toàn kho theo quyền xem; danh sách hiển thị tối đa 300 bản gần nhất. File mở qua API bảo vệ quyền truy cập.</p></div></div><div className="table-wrap"><table><thead><tr><th>Minh chứng</th><th>Liên quan</th><th>Đơn vị</th><th>Ngày / số văn bản</th><th>Trạng thái</th><th>Tải lên</th><th></th></tr></thead><tbody>{listRows.map((r:any)=>{const link=linkByEvidence.get(r.id);return <tr key={r.id}><td data-label="Minh chứng"><strong>{r.title}</strong><span className="subline">{r.original_file_name||r.evidence_type||"-"}{r.file_size?` · ${Math.max(1,Math.round(r.file_size/1024))} KB`:""}</span></td><td data-label="Liên quan">{link?<span className="record-code-pill">{link.code}</span>:"-"}</td><td data-label="Đơn vị">{depMap.get(r.owner_department_id)||"-"}</td><td data-label="Ngày / số văn bản"><strong>{formatDate(r.document_date)}</strong>{r.document_number?<span className="subline">{r.document_number}</span>:null}</td><td data-label="Trạng thái"><StatusBadge status={r.validity_status}/></td><td data-label="Tải lên">{formatDateTime(r.uploaded_at)}</td><td data-label="Thao tác" style={{display:"flex",gap:8,justifyContent:"flex-end"}}><a className="button tertiary small" href={`/api/evidence/${r.id}/download`} target="_blank" rel="noreferrer">Mở file</a>{canDelete?<EvidenceDeleteButton id={r.id} title={r.title}/>:null}</td></tr>})}{!rows.length?<tr><td colSpan={7}><div className="empty-state">Chưa có minh chứng.</div></td></tr>:null}</tbody></table></div></section>:null}
 </div>
}
