"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {PageHeader} from "@/components/page-header";
import {KpiCard} from "@/components/kpi-card";
import {MORBIDITY_HEADERS,OUTPATIENT_HEADERS,parseMorbiditySheets,rankMorbidity,type Cohort,type MorbidityRow,type MorbidityReport} from "@/lib/hsba-morbidity";
import {downloadXlsx} from "@/lib/xlsx-browser";
const api="/api/hsba-audit/morbidity";
const num=(n:number)=>n.toLocaleString("vi-VN");
const pct=(n:number)=>n.toLocaleString("vi-VN",{style:"percent",maximumFractionDigits:2});
const label=(c:Cohort)=>c==="DISCHARGE"?"Xuất viện theo khoa":"Khoa Khám bệnh (WHO)";
type Summary=Omit<MorbidityReport,"rows">;
export function HsbaMorbidityClient({canManage}:{canManage:boolean}){
  const [reports,setReports]=useState<Summary[]>([]),[report,setReport]=useState<MorbidityReport|null>(null),[id,setId]=useState(""),[dept,setDept]=useState(""),[top,setTop]=useState(10);
  const [cohort,setCohort]=useState<Cohort>("DISCHARGE"),[period,setPeriod]=useState(""),[confirmed,setConfirmed]=useState(false),[notes,setNotes]=useState(""),[filename,setFilename]=useState(""),[rows,setRows]=useState<MorbidityRow[]>([]),[reported,setReported]=useState("");
  const [busy,setBusy]=useState(false),[error,setError]=useState(""),[msg,setMsg]=useState("");
  async function refresh(){const res=await fetch(api);const b=await res.json();if(!res.ok)throw new Error(b.error);setReports(b.reports);return b.reports as Summary[];}
  useEffect(()=>{let live=true;fetch(api).then(async res=>{const b=await res.json();if(!res.ok)throw new Error(b.error);if(live){setReports(b.reports);setId(b.reports[0]?.id??"");}}).catch(e=>{if(live)setError(e.message);});return()=>{live=false;};},[]);
  useEffect(()=>{let live=true;setReport(null);setDept("");if(id)fetch(api+"?id="+encodeURIComponent(id)).then(async res=>{const b=await res.json();if(!res.ok)throw new Error(b.error);if(live){const r=b.reports[0] as MorbidityReport|undefined;setReport(r??null);setDept(r?.rows[0]?.department??"");}}).catch(e=>{if(live)setError(e.message);});return()=>{live=false;};},[id]);
  async function read(file?:File){setRows([]);setFilename("");setError("");setMsg("");if(!file)return;setBusy(true);try{
    if(!file.name.toLowerCase().endsWith(".xlsx")||file.size>10_000_000)throw new Error("Chọn file .xlsx tối đa 10 MB.");
    const {default:readExcel}=await import("read-excel-file/browser");const sheets=await readExcel(file);
    setRows(parseMorbiditySheets(sheets,cohort));setFilename(file.name);
  }catch(e){setError(e instanceof Error?e.message:"Không đọc được Excel.");}finally{setBusy(false);}}
  async function save(){setBusy(true);setError("");setMsg("");try{
    const res=await fetch(api,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({cohort,period_label:period,period_confirmed:confirmed,notes,source_filename:filename,reported_total:cohort==="OUTPATIENT"&&reported!==""?Number(reported):null,rows})});
    const b=await res.json();if(!res.ok)throw new Error(b.error);await refresh();setId(b.id);setRows([]);setFilename("");setMsg("Đã lưu báo cáo độc lập, không ghi đè nguồn.");
  }catch(e){setError(e instanceof Error?e.message:"Không lưu được.");}finally{setBusy(false);}}
  const departments=[...new Set(report?.rows.map(r=>r.department)??[])].sort((a,b)=>a.localeCompare(b,"vi"));
  const {total,ranking}=rankMorbidity(report?.rows??[],dept);
  const previewTotal=rows.reduce((s,r)=>s+r.count,0);
  const shown=ranking.slice(0,top||ranking.length);
  const exported=()=>downloadXlsx("Mo_hinh_benh_tat", [["Kỳ","Khoa","Hạng","ICD","Tên bệnh","Số ca","Tỷ lệ","Tỷ lệ tích lũy","Cảnh báo"],...shown.map(r=>[report?.period_label??"",dept,r.rank,r.code,r.name,r.count,pct(r.share),pct(r.cumulative),r.warning])],"Mô hình bệnh tật").catch(e=>setError(String(e)));
  return <div className="page-stack hsba-audit-page hsba-morbidity">
    <PageHeader title="Mô hình bệnh tật" description="Thống kê mã ICD tổng hợp theo kỳ và khoa · Căn cứ lựa chọn chuyên đề Audit lâm sàng." icon="chart-spline"/>
    {error&&<div className="alert error" role="alert">{error}</div>}{msg&&<div className="alert success" role="status">{msg}</div>}
    {canManage&&<section className="panel hsba-morbidity-body"><details className="hsba-tpl-details hsba-import-details"><summary>Import báo cáo Excel</summary>
      <div className="hsba-import-form">
      <label>Phạm vi<select disabled={busy} value={cohort} onChange={e=>{setCohort(e.target.value as Cohort);setRows([]);setFilename("");setReported("");setConfirmed(false);setPeriod("");setNotes("");}}><option value="DISCHARGE">Xuất viện theo khoa</option><option value="OUTPATIENT">KKB - WHO</option></select></label>
      <label>Kỳ thống kê<input placeholder="VD: 01/01–30/11/2026 (11 tháng)" maxLength={150} value={period} disabled={busy} onChange={e=>setPeriod(e.target.value)}/></label>
      <label className="inline-check hsba-inline-check"><input type="checkbox" checked={confirmed} disabled={busy} onChange={e=>setConfirmed(e.target.checked)}/> Đã xác minh kỳ thống kê và phạm vi</label>
      <label>Ghi chú giới hạn, bất thường<textarea rows={3} maxLength={2000} value={notes} disabled={busy} onChange={e=>setNotes(e.target.value)} placeholder="Ghi rõ số tháng, thiếu dữ liệu, nguồn, mã cha/con…"/></label>
      {cohort==="OUTPATIENT"&&<label>Tổng lượt KKB theo báo cáo (gồm chưa có mã, nếu xác minh được)<input type="number" min={0} step={1} value={reported} disabled={busy} onChange={e=>setReported(e.target.value)}/></label>}
      <p className="muted">Chỉ nhập dữ liệu ICD đã tổng hợp, không nhập hồ sơ cá nhân. Hỗ trợ sheet ICD chuẩn hóa hoặc KKB - WHO và mẫu riêng. Gộp ICU/Chống độc tại bước chuẩn hóa nguồn; không tự cộng hai khoa nếu chưa đối soát.</p>
      <button className="button secondary small hsba-excel-label" onClick={()=>void downloadXlsx("Mau_mo_hinh_benh_tat",[cohort==="DISCHARGE"?MORBIDITY_HEADERS:OUTPATIENT_HEADERS],cohort==="DISCHARGE"?"ICD chuẩn hóa":"KKB - WHO").catch(e=>setError(String(e)))}>Tải Excel mẫu</button>
      <label>Chọn Excel<input type="file" accept=".xlsx" disabled={busy} onChange={e=>{void read(e.target.files?.[0]);e.target.value="";}}/></label>
      {!!rows.length&&<><strong>{filename} · {num(rows.length)} dòng · {num(previewTotal)} ca mã ICD · {new Set(rows.map(r=>r.department)).size} khoa</strong><div className="table-wrap"><table><thead><tr><th>Khoa</th><th>ICD</th><th>Tên bệnh</th><th>Số ca</th></tr></thead><tbody>{rows.slice(0,5).map((r,i)=><tr key={i}><td>{r.department}</td><td>{r.code}</td><td>{r.name}</td><td>{num(r.count)}</td></tr>)}</tbody></table></div>
      <button className="button primary" disabled={busy||!period.trim()||(!confirmed&&!notes.trim())||!previewTotal} onClick={()=>void save()}>Xác nhận lưu báo cáo</button></>}
      </div>
    </details></section>}
    <section className="panel"><div className="panel-title"><h2>Báo cáo mô hình bệnh tật</h2></div><div className="hsba-morbidity-body">
      <label>Báo cáo<select value={id} onChange={e=>setId(e.target.value)}><option value="">Chọn kỳ thống kê</option>{reports.map(r=><option key={r.id} value={r.id}>{label(r.cohort)} · {r.period_label}</option>)}</select></label>
      {!reports.length&&<p className="muted">Chưa có báo cáo. Import Excel để bắt đầu.</p>}
      {report&&<>
        <div className="hsba-morbidity-source"><strong>{label(report.cohort)} · {report.period_label}</strong><p className="muted">Nguồn: {report.source_filename}</p>{!report.period_confirmed&&<p className="alert" role="status">Kỳ thống kê/phạm vi chưa được xác minh.</p>}{report.notes&&<p style={{whiteSpace:"pre-wrap"}}>{report.notes}</p>}</div>
        <div className="hsba-morbidity-filters"><label>Khoa<select value={dept} onChange={e=>setDept(e.target.value)}>{departments.map(d=><option key={d}>{d}</option>)}</select></label><label>Hiển thị<select value={top} onChange={e=>setTop(Number(e.target.value))}><option value={10}>Top 10</option><option value={20}>Top 20</option><option value={0}>Tất cả</option></select></label><button className="button secondary hsba-excel-label" onClick={()=>void exported()}>Xuất Excel</button></div>
        <div className="hsba-morbidity-kpis"><KpiCard icon="file-text" tone="blue" label="Tổng ca mã ICD" value={num(total)}/><KpiCard icon="chart-spline" tone="blue" label="Top 10 tích lũy" value={pct(ranking.slice(0,10).at(-1)?.cumulative??0)}/><KpiCard icon="chart-spline" tone="blue" label="Top 20 tích lũy" value={pct(ranking.slice(0,20).at(-1)?.cumulative??0)}/>{report.reported_total!==null&&<KpiCard icon="circle-alert" tone="amber" label="Chênh tổng báo cáo và có mã" value={num(report.reported_total-total)}/>}</div>
        <p className="muted">Tỷ lệ tính trên tổng số ca mã ICD của khoa, không mặc định là số người bệnh duy nhất. Mã cha/con được giữ nguyên theo nguồn; không tự gộp.</p>
        <div className="table-wrap"><table><thead><tr><th>Hạng</th><th>ICD</th><th>Tên bệnh</th><th>Số ca</th><th>Tỷ lệ</th><th>Tích lũy</th><th>Cảnh báo</th></tr></thead><tbody>{shown.map(r=><tr key={r.code}><td>{r.rank}</td><td>{r.code}</td><td>{r.name}</td><td>{num(r.count)}</td><td><div>{pct(r.share)}</div><div className="hsba-share-track"><div className="hsba-share-fill" style={{width:`${r.share*100}%`}}/></div></td><td>{pct(r.cumulative)}</td><td>{r.warning}</td></tr>)}</tbody></table></div>
        <h3>Đề xuất rà soát chuyên đề Audit</h3><p>Ưu tiên đối chiếu nhóm ICD tần suất cao với phác đồ hiện hành, nguy cơ chuyên môn và tài liệu đã ban hành. Tần suất không thay thế đánh giá rủi ro; quy trình kỹ thuật cần số lượt thực hiện riêng.</p><div style={{display:"flex",gap:12,flexWrap:"wrap"}}><Link className="button secondary" href="/hsba-audit/phac-do-dieu-tri">Bảng kiểm phác đồ điều trị</Link><Link className="button secondary" href="/hsba-audit/quy-trinh-ky-thuat">Bảng kiểm quy trình kỹ thuật</Link></div>
      </>}
    </div></section>
  </div>;
}
