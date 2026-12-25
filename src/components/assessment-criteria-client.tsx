"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { isFailedCriterion } from "@/lib/assessment-failure";

type Criterion = {
  id:string;
  code:string;
  name:string;
  required:boolean;
  applicability:string;
  notApplicableReason:string;
  leadDepartmentId:string|null;
  leadDepartmentName:string;
  supportDepartmentNames:string[];
  maxScore:number|null;
  bonus?:boolean;
  score:number|null;
  result:string;
  comment:string;
  status:string;
  level?:number|null;
  standardCode?:string;
  standardName?:string;
  leveled?:string;
  sampleTotal?:number|null;
  samplePass?:number|null;
  riskFreq?:string;
  riskConseq?:string;
  riskLevel?:string;
  capaRecordId?:string;
  capaCode?:string;
  passFail?:boolean;
  ladder?:boolean;
  crossHint?:string;
  method?:string;
  evidenceHint?:string;
  selfValue?:string;
  selfLabel?:string;
  selfDepartmentName?:string;
  selfNote?:string;
  selfEvidenceUrl?:string;
  overrideReason?:string;
};

const LEVEL_NAME:Record<number,string>={1:"Mức 1 · Nhận thức & Cấu trúc",2:"Mức 2 · Quy trình & Triển khai",3:"Mức 3 · Kết quả & Thực hành tốt nhất"};
const FREQ:[string,string][]=[["RARE","Hiếm khi xảy ra"],["UNLIKELY","Thỉnh thoảng có thể xảy ra"],["POSSIBLE","Có thể xảy ra"],["LIKELY","Hầu hết xảy ra"],["CERTAIN","Chắc chắn xảy ra"]];
const CONSEQ:[string,string][]=[["NONE","Không ảnh hưởng"],["MINOR","Nhỏ"],["MODERATE","Trung bình"],["MAJOR","Lớn"],["SEVERE","Nghiêm trọng"]];
const RISK_VI:Record<string,string>={LOW:"Thấp",MEDIUM:"Trung bình",HIGH:"Cao",VERY_HIGH:"Rất cao"};
const isLeveled=(r:Criterion)=>r.level!=null||!!r.passFail;
// Giá trị đang chọn ở dạng so sánh với phiếu khoa tự chấm (PASS/FAIL/NA hoặc số).
const currentNorm=(r:Criterion)=>isLeveled(r)?(r.leveled||""):(r.score!=null?String(r.score):r.result.trim());
const differsFromSelf=(r:Criterion)=>!!r.selfValue&&!!currentNorm(r)&&currentNorm(r)!==r.selfValue;
const hasResult=(r:Criterion)=>isLeveled(r)?!!r.leveled:(r.score!=null||!!r.result.trim());

const STATUS:Record<string,string>={
  NOT_STARTED:"Chưa thực hiện",
  DRAFT:"Đang làm",
  SUBMITTED:"Đã gửi",
  REVIEWED:"Đã rà soát",
  FINALIZED:"Đã chốt",
  COMPLETED:"Hoàn tất",
  APPROVED:"Đã duyệt",
};

const CSS=`
.sc-root .sc-nav{display:grid;gap:10px;padding:12px;border:1px solid var(--line,#dfe5ec);border-radius:14px;background:#f7fafd}
.sc-root .sc-tabs{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px}
.sc-root .sc-tab{flex:0 0 auto;border:0;border-radius:12px;padding:9px 14px;background:#eaf1f8;color:#274;font-weight:600;cursor:pointer;min-height:40px}
.sc-root .sc-tab small{opacity:.7}
.sc-root .sc-tab.on{background:#0f78c4;color:#fff}
.sc-root .sc-pager{display:flex;gap:12px;align-items:center}
.sc-root .sc-stdname{font-size:15px;line-height:1.4}
.sc-root .sc-segs{display:flex;gap:6px;padding:6px;border:1px solid var(--line,#dfe5ec);border-radius:14px;background:#f4f8fc;flex-wrap:wrap}
.sc-root .sc-seg{position:relative;flex:1 1 90px;text-align:center;padding:10px 12px;border-radius:10px;cursor:pointer;font-weight:600;min-height:40px;display:flex;align-items:center;justify-content:center}
.sc-root .sc-seg input{position:absolute;opacity:0;width:1px;height:1px;min-height:0}
.sc-root .sc-seg.on.PASS{background:#e1f6ea;color:#117a4a}
.sc-root .sc-seg.on.FAIL{background:#fde7e5;color:#b3261e}
.sc-root .sc-seg.on.NA{background:#e7ebf0;color:#445}
.sc-root .sc-more>summary{cursor:pointer;font-weight:600;padding:6px 0}
`;
const SAVED_STATUS=new Set(["SUBMITTED","REVIEWED","FINALIZED","COMPLETED","APPROVED"]);

export function AssessmentCriteriaClient({
  recordId,
  editable,
  canCreateCapa=false,
  criteria,
}:{
  recordId:string;
  editable:boolean;
  canCreateCapa?:boolean;
  criteria:Criterion[];
}) {
  const router=useRouter();
  const [rows,setRows]=useState(criteria);
  const [busyId,setBusyId]=useState("");
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  const [capaBusy,setCapaBusy]=useState("");
  async function createCapa(row:Criterion){
    setCapaBusy(row.id);setError("");setMessage("");
    try{
      const res=await fetch(`/api/assessments/${recordId}/capa`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({criteria_item_id:row.id})});
      const data=await res.json().catch(()=>({}));
      if(!res.ok)throw new Error(data.error||"Không tạo được CAPA.");
      setRows(rs=>rs.map(r=>r.id===row.id?{...r,capaRecordId:data.record_id,capaCode:data.record_code||""}:r));
      setMessage(data.existed?`Tiêu chí ${row.code} đã có CAPA ${data.record_code}.`:`Đã tạo CAPA ${data.record_code} (nháp) cho tiêu chí ${row.code}. Mở CAPA để giao người xử lý và hạn.${data.warning?" "+data.warning:""}`);
    }catch(e){setError(e instanceof Error?e.message:"Không tạo được CAPA.");}
    finally{setCapaBusy("");}
  }
  const [query,setQuery]=useState("");
  const [statusFilter,setStatusFilter]=useState("ALL");
  const [dirtyIds,setDirtyIds]=useState<Set<string>>(new Set());
  const [limit,setLimit]=useState(50);
  const [lvFilter,setLvFilter]=useState("ALL");
  const stds=useMemo(()=>{
    const m=new Map<string,{code:string;name:string;done:number;total:number}>();
    for(const r of rows){ if(!r.standardCode||r.applicability==="NOT_APPLICABLE") continue;
      const e=m.get(r.standardCode)||{code:r.standardCode,name:r.standardName||"",done:0,total:0}; e.total++; if(r.leveled) e.done++; m.set(r.standardCode,e); }
    return [...m.values()].sort((a,b)=>a.code.localeCompare(b.code,"vi",{numeric:true}));
  },[rows]);
  const useStd=stds.length>1&&rows.some(isLeveled);
  const [std,setStd]=useState("");
  const curStd=useStd?(stds.some(x=>x.code===std)?std:stds[0].code):"";
  const stdIdx=stds.findIndex(x=>x.code===curStd);

  useEffect(()=>setRows(criteria),[criteria]);

  useEffect(()=>{
    if(!dirtyIds.size) return;
    const beforeUnload=(event:BeforeUnloadEvent)=>{
      event.preventDefault();
      event.returnValue="";
    };
    window.addEventListener("beforeunload",beforeUnload);
    return()=>window.removeEventListener("beforeunload",beforeUnload);
  },[dirtyIds]);

  const change=(id:string,patch:Partial<Criterion>)=>{
    setRows(xs=>xs.map(x=>x.id===id?{...x,...patch}:x));
    setDirtyIds(current=>new Set(current).add(id));
  };

  const visibleRows=useMemo(()=>{
    const needle=query.trim().toLocaleLowerCase("vi");
    return rows.filter(row=>{
      if(useStd&&!needle&&row.standardCode!==curStd) return false;
      if(lvFilter!=="ALL"&&String(row.level??"")!==lvFilter) return false;
      if(statusFilter==="PENDING" && SAVED_STATUS.has(row.status)) return false;
      if(statusFilter==="SUBMITTED" && !SAVED_STATUS.has(row.status)) return false;
      if(statusFilter==="NOT_APPLICABLE" && row.applicability!=="NOT_APPLICABLE") return false;
      if(!["ALL","PENDING","SUBMITTED","NOT_APPLICABLE"].includes(statusFilter) && row.status!==statusFilter) return false;
      if(!needle) return true;
      return [row.code,row.name,row.leadDepartmentName,...row.supportDepartmentNames,row.result,row.comment]
        .some(value=>String(value||"").toLocaleLowerCase("vi").includes(needle));
    });
  },[rows,query,statusFilter,useStd,curStd,lvFilter]);

  async function save(row:Criterion,action:"SAVE_DRAFT"|"SUBMIT"){
    if(row.applicability==="NOT_APPLICABLE"){
      setError("Tiêu chí Không áp dụng không cần chấm.");
      return;
    }
    if(!hasResult(row)){
      setError(isLeveled(row)?"Vui lòng chọn Đạt, Không đạt hoặc Không áp dụng.":"Vui lòng nhập điểm hoặc kết quả đánh giá.");
      return;
    }
    if(isLeveled(row)&&row.samplePass!=null&&(row.sampleTotal==null||row.samplePass>row.sampleTotal)){
      setError("Số mẫu đạt không được lớn hơn cỡ mẫu.");
      return;
    }
    if(differsFromSelf(row)&&String(row.overrideReason||"").trim().length<3){
      setError("Kết quả của "+(row.code||"tiêu chí")+" khác với khoa tự chấm: vui lòng ghi lý do điều chỉnh.");
      return;
    }
    if(row.score!=null && row.score<0){
      setError("Điểm không được nhỏ hơn 0.");
      return;
    }
    if(row.score!=null && row.maxScore!=null && row.score>row.maxScore){
      setError("Điểm của "+(row.code||"tiêu chí")+" không được vượt quá "+row.maxScore+".");
      return;
    }

    setBusyId(row.id);
    setError("");
    setMessage("");
    try{
      const response=await fetch("/api/assessments/"+recordId+"/criteria",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify(isLeveled(row)?{
          action,
          criterion_id:row.id,
          leveled_result:row.leveled,
          sample_total:row.sampleTotal??null,
          sample_pass:row.samplePass??null,
          risk_frequency:row.leveled==="FAIL"?row.riskFreq||null:null,
          risk_consequence:row.leveled==="FAIL"?row.riskConseq||null:null,
          summary_comment:row.comment,
          override_reason:differsFromSelf(row)?row.overrideReason:null,
        }:{
          action,
          criterion_id:row.id,
          score:row.score,
          result:row.result,
          summary_comment:row.comment,
          override_reason:differsFromSelf(row)?row.overrideReason:null,
        }),
      });
      const json=await response.json().catch(()=>({}));
      if(!response.ok) throw new Error(json.error||"Không lưu được tiêu chí.");
      setRows(current=>current.map(item=>item.id===row.id?{...item,status:json.status,...(json.leveled_result?{leveled:json.leveled_result,riskLevel:json.risk_level||""}:{})}:item));
      setDirtyIds(current=>{
        const next=new Set(current);
        next.delete(row.id);
        return next;
      });
      setMessage(json.message);
      router.refresh();
    }catch(cause){
      setError(cause instanceof Error?cause.message:"Không lưu được tiêu chí.");
    }finally{
      setBusyId("");
    }
  }

  const submitted=rows.filter(x=>x.applicability!=="NOT_APPLICABLE"&&SAVED_STATUS.has(x.status)).length;
  const applicable=rows.filter(x=>x.applicability!=="NOT_APPLICABLE").length;

  return <section className="panel sc-root">
    <style>{CSS}</style>
    <div className="panel-title">
      <div>
        <h2>Bảng tự đánh giá</h2>
        <p>Nhập kết quả theo từng tiêu chí. Tiêu chí Không áp dụng không tính vào tiến độ chấm.</p>
      </div>
      <strong>{submitted}/{applicable} đã gửi</strong>
    </div>
    <div style={{padding:"0 18px 18px",display:"grid",gap:12}}>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:8,alignItems:"center"}}>
        <input
          value={query}
          onChange={e=>setQuery(e.target.value)}
          placeholder="Tìm mã, tên tiêu chí, khoa/phòng..."
          aria-label="Tìm tiêu chí"
        />
        <select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)} aria-label="Lọc trạng thái tiêu chí">
          <option value="ALL">Tất cả trạng thái</option>
          <option value="PENDING">Chưa gửi</option>
          <option value="SUBMITTED">Đã gửi / đã rà soát</option>
          <option value="NOT_APPLICABLE">Không áp dụng</option>
          <option value="DRAFT">Đang làm</option>
        </select>
        <span className="tiny muted">{visibleRows.length}/{rows.length} tiêu chí hiển thị{dirtyIds.size ? " · "+dirtyIds.size+" chưa lưu" : ""}</span>
      </div>
      {useStd?<div className="sc-nav">
        <div className="sc-tabs" role="tablist" aria-label="Tiêu chuẩn">{stds.map(x=><button key={x.code} type="button" role="tab" aria-selected={x.code===curStd} className={"sc-tab"+(x.code===curStd?" on":"")} onClick={()=>{setStd(x.code);setLimit(50);}}>TC {x.code} <small>({x.done}/{x.total})</small></button>)}</div>
        <div className="sc-pager"><button type="button" className="button secondary small" disabled={stdIdx<=0} onClick={()=>setStd(stds[stdIdx-1].code)} aria-label="Tiêu chuẩn trước">‹</button><span>{stdIdx+1}/{stds.length}</span><button type="button" className="button secondary small" disabled={stdIdx>=stds.length-1} onClick={()=>setStd(stds[stdIdx+1].code)} aria-label="Tiêu chuẩn sau">›</button></div>
        {stds[stdIdx]?.name?<div className="sc-stdname"><strong>TC {curStd}</strong> {stds[stdIdx].name}</div>:null}
        <select value={lvFilter} onChange={e=>setLvFilter(e.target.value)} aria-label="Lọc theo Mức"><option value="ALL">Tất cả Mức</option><option value="1">Mức 1</option><option value="2">Mức 2</option><option value="3">Mức 3</option></select>
      </div>:null}
      {dirtyIds.size?<div className="alert warning">Có {dirtyIds.size} tiêu chí đang thay đổi nhưng chưa lưu. Hệ thống sẽ cảnh báo nếu rời trang.</div>:null}
      {error?<div className="alert error">{error}</div>:null}
      {message?<div className="alert success">{message}</div>:null}
      {rows.length===0?<div className="empty-state">Đợt này chưa có tiêu chí trong phạm vi.</div>
        :visibleRows.length===0?<div className="empty-state">Không có tiêu chí phù hợp bộ lọc.</div>
        :visibleRows.slice(0,limit).map(row=><article key={row.id} className="operating-spec-card" style={{display:"grid",gap:10}}>
          <div>
            <strong>{row.code} · {row.name}</strong>
            <div style={{display:"flex",gap:7,flexWrap:"wrap",alignItems:"center",marginTop:4}}>
              {row.required?<span className="code-pill">Bắt buộc</span>:null}
              <span className="code-pill">{row.leadDepartmentName||"Chưa gán khoa/phòng"}</span>
              {row.supportDepartmentNames.length?<span className="code-pill">Hỗ trợ: {row.supportDepartmentNames.join(", ")}</span>:null}
              {row.maxScore!=null?<span className="code-pill">{row.bonus?`Điểm thưởng tối đa +${row.maxScore}`:`Tối đa ${row.maxScore} điểm`}</span>:null}
              {row.level!=null?<span className="code-pill">{LEVEL_NAME[row.level]||"Mức "+row.level}</span>:null}
              {row.standardCode?<span className="code-pill">TC {row.standardCode}</span>:null}
              {dirtyIds.has(row.id)?<span className="tiny" style={{color:"#b45309",fontWeight:800}}>● Chưa lưu</span>:null}
            </div>
            {row.method||row.evidenceHint||row.crossHint?<details style={{marginTop:6}}>
              <summary className="tiny" style={{cursor:"pointer",fontWeight:700}}>Phương pháp đánh giá &amp; gợi ý minh chứng</summary>
              {row.method?<div className="tiny" style={{marginTop:4}}><strong>Phương pháp:</strong> {row.method}</div>:null}
              {row.evidenceHint?<div className="tiny" style={{marginTop:4,whiteSpace:"pre-wrap"}}><strong>Minh chứng:</strong> {row.evidenceHint}</div>:null}
            {row.crossHint?<div className="tiny" style={{marginTop:6,whiteSpace:"pre-wrap",opacity:.85}}><strong>Gợi ý tham khảo:</strong> {row.crossHint}</div>:null}
            </details>:null}
          </div>
          <div className="detail-grid">
            {row.applicability==="NOT_APPLICABLE"
              ?<div className="wide"><strong>Không áp dụng</strong><div>{row.notApplicableReason||"Chưa có lý do"}</div></div>
              :isLeveled(row)?<>
                <div className="wide sc-segs">
                  {([["PASS",row.ladder&&row.level===1?"Không có lỗi (Đạt)":"Đạt"],["FAIL",row.ladder&&row.level===1?"Có lỗi (Không đạt)":"Không đạt"],["NA","Không áp dụng"]] as [string,string][]).map(([v,l])=><label key={v} className={"sc-seg "+v+(row.leveled===v?" on":"")}><input type="radio" name={"lv-"+row.id} disabled={!editable||busyId===row.id} checked={row.leveled===v} onChange={()=>change(row.id,{leveled:v})}/> {l}</label>)}
                </div>
                {row.leveled&&row.leveled!=="NA"?<details className="wide sc-more" open={row.leveled==="FAIL"}><summary>Mẫu, Nguy cơ &amp; Ghi chú</summary><div className="detail-grid">
                  <label><span>Cỡ mẫu (hồ sơ/quan sát/phỏng vấn)</span><input type="number" min={1} disabled={!editable||busyId===row.id} value={row.sampleTotal??""} onChange={e=>change(row.id,{sampleTotal:e.target.value===""?null:Number(e.target.value)})}/></label>
                  <label><span>Số mẫu đạt (≥80% tự tính là Đạt)</span><input type="number" min={0} disabled={!editable||busyId===row.id} value={row.samplePass??""} onChange={e=>change(row.id,{samplePass:e.target.value===""?null:Number(e.target.value)})}/></label>
                {row.leveled==="FAIL"?<>
                  <label><span>Tần suất xảy ra</span><select disabled={!editable||busyId===row.id} value={row.riskFreq||""} onChange={e=>change(row.id,{riskFreq:e.target.value})}><option value="">— chọn —</option>{FREQ.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
                  <label><span>Hậu quả nếu xảy ra</span><select disabled={!editable||busyId===row.id} value={row.riskConseq||""} onChange={e=>change(row.id,{riskConseq:e.target.value})}><option value="">— chọn —</option>{CONSEQ.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
                  {row.riskLevel?<div className="wide"><strong>Mức nguy cơ: {RISK_VI[row.riskLevel]||row.riskLevel}</strong>{row.riskLevel==="HIGH"||row.riskLevel==="VERY_HIGH"?<span className="tiny" style={{color:"#b91c1c",marginLeft:8}}>Nguy cơ Cao/Rất cao: tiêu chí tính Không đạt, cần ưu tiên khắc phục</span>:null}</div>:null}
                </>:null}
                <label className="wide"><span>Nhận xét / giải trình</span><textarea disabled={!editable||busyId===row.id} rows={2} value={row.comment} onChange={e=>change(row.id,{comment:e.target.value})}/></label>
                </div></details>:null}
              </>
              :<>
                <label><span>Điểm</span><input
                  type="number"
                  min={0}
                  max={row.maxScore??undefined}
                  step="0.01"
                  disabled={!editable||busyId===row.id}
                  value={row.score??""}
                  onChange={e=>change(row.id,{score:e.target.value===""?null:Number(e.target.value)})}
                /></label>
                <label><span>Kết quả</span><input disabled={!editable||busyId===row.id} value={row.result} onChange={e=>change(row.id,{result:e.target.value})} placeholder="Đạt / Không đạt / ghi nhận..."/></label>
              </>}
            {row.selfValue?<div className="wide" style={{background:"#f8fafc",border:"1px solid #e2e8f0",borderRadius:8,padding:"8px 10px"}}>
              <div><strong>{row.selfDepartmentName||"Khoa"} tự chấm:</strong> {row.selfLabel||row.selfValue}{differsFromSelf(row)?<span className="tiny" style={{color:"#b45309",fontWeight:800,marginLeft:8}}>QLCL đang chỉnh khác</span>:null}</div>
              {row.selfNote?<div className="tiny" style={{whiteSpace:"pre-wrap",marginTop:4}}>Ghi chú của khoa: {row.selfNote}</div>:null}
              {row.selfEvidenceUrl?<div className="tiny" style={{marginTop:4}}><a href={row.selfEvidenceUrl} target="_blank" rel="noopener noreferrer">Minh chứng khoa gửi</a></div>:null}
              {differsFromSelf(row)?<label style={{marginTop:6}}><span>Lý do điều chỉnh (bắt buộc khi khác khoa tự chấm)</span><input disabled={!editable||busyId===row.id} value={row.overrideReason||""} onChange={e=>change(row.id,{overrideReason:e.target.value})}/></label>:null}
            </div>:null}
            {isLeveled(row)&&row.applicability!=="NOT_APPLICABLE"&&row.leveled&&row.leveled!=="NA"?null:<label className="wide"><span>Nhận xét / giải trình</span><textarea disabled={!editable||busyId===row.id||row.applicability==="NOT_APPLICABLE"} rows={2} value={row.comment} onChange={e=>change(row.id,{comment:e.target.value})}/></label>}
          </div>
          <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
            <span>Trạng thái: <strong>{STATUS[row.status]||row.status||"Chưa thực hiện"}</strong></span>
            {row.capaRecordId?<Link className="button tertiary small" href={`/capa/${row.capaRecordId}`}>Mở CAPA {row.capaCode}</Link>
              :canCreateCapa&&SAVED_STATUS.has(row.status)&&isFailedCriterion({leveled:row.leveled,result:row.result,score:row.score,scale5:!!row.ladder||row.maxScore===5})
                ?<button className="button secondary small" disabled={capaBusy===row.id} onClick={()=>void createCapa(row)}>{capaBusy===row.id?"Đang tạo CAPA...":"Tạo CAPA cho tiêu chí này"}</button>:null}
            {editable&&row.applicability!=="NOT_APPLICABLE"?<>
              <button className="button secondary small" disabled={busyId===row.id||!hasResult(row)} onClick={()=>save(row,"SAVE_DRAFT")}>Lưu để làm tiếp</button>
              <button className="button primary small" disabled={busyId===row.id||!hasResult(row)} onClick={()=>save(row,"SUBMIT")}>Hoàn tất & gửi</button>
            </>:null}
          </div>
        </article>)}
      {visibleRows.length>limit?<button className="button secondary" onClick={()=>setLimit(l=>l+100)}>Hiện thêm ({visibleRows.length-limit} tiêu chí còn lại)</button>:null}
    </div>
  </section>;
}
