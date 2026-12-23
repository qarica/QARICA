"use client";
import Link from "next/link";
import {useEffect,useMemo,useState} from "react";
import {NumberedPager as Pager} from "@/components/numbered-pager";
import {TT23_LOOKUP_LABEL as label,TT23_LOOKUP_TONE as tone,type Tt23LookupStatus} from "@/lib/technique-tt23-lookup";
type Raw=[string,string,string|null,string|null,string|null,Tt23LookupStatus,string|null,string|null,string|null,boolean|null,boolean,string|null];
const fold=(s:string)=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replaceAll("đ","d").replace(/\s+/g," ").trim();
const cmp=new Intl.Collator("vi",{numeric:true});
function prepare([code,name,ch,kind,depts,status,shared,equiv,other,active,local,catalog]:Raw){
 const codes=Array.from(new Set([shared,equiv].flatMap(x=>(x||"").split(",")).map(c=>c.trim()).filter(Boolean))).join(", ");
 return {code,name,ch:ch||"Chưa phân chương",kind:kind||"",depts:depts||"",status,codes,other:other||"",active,local,search:fold([code,name,catalog,codes,other].join(" "))};
}
function matchInput(s:string){
 const groups=s.split(";").map(x=>x.split("&").map(fold).filter(Boolean)).filter(g=>g.length);
 return (value:string)=>groups.some(g=>g.every(term=>value.includes(term)));
}
type Item=ReturnType<typeof prepare>;
export function Tt23LookupClient({chaptersByAppendix}:{chaptersByAppendix:Record<1|2,string[]>}){
 const [app,setApp]=useState<1|2>(1),[mapping,setMapping]=useState(false);
 const [cache,setCache]=useState<Partial<Record<1|2,Item[]>>>({});
 const [q,setQ]=useState(""),[exclude,setExclude]=useState(""),[chapter,setChapter]=useState(""),[status,setStatus]=useState(""),[mapped,setMapped]=useState("");
 const [page,setPage]=useState(1),[err,setErr]=useState(""),[busy,setBusy]=useState(false),[retry,setRetry]=useState(0);
 const rows=cache[app],target=app===1?2:1;
 useEffect(()=>{
 if(rows)return;
 const ctrl=new AbortController();
 async function run(){
 const list:Item[]=[];
 for(let skip=0;;skip+=9000){
 const res=await fetch("/api/technique-catalog/directory?appendix="+app+"&skip="+skip,{signal:ctrl.signal,cache:"no-store"});
 if(!res.ok)throw Error();
 const batch:Raw[]=await res.json();
 list.push(...batch.map(prepare));
 if(batch.length<9000)break;
 }
 if(!ctrl.signal.aborted)setCache(prev=>({...prev,[app]:list.sort((a,b)=>cmp.compare(a.code,b.code))}));
 }
 run().catch(()=>{if(!ctrl.signal.aborted)setErr("Không tải được danh mục. Vui lòng thử lại.")});
 return ()=>ctrl.abort();
 },[app,rows,retry]);
 const summary=useMemo(()=>{
 const chapters=new Map<string,number>();let approved=0,linked=0;
 for(const r of rows||[]){chapters.set(r.ch,(chapters.get(r.ch)||0)+1);if(r.status==="APPROVED")approved++;if(r.other)linked++}
 return {approved,linked,chapters};
 },[rows]);
 const filtered=useMemo(()=>{
 const yes=matchInput(q),no=matchInput(exclude);
 return (rows||[]).filter(r=>(!chapter||chapter===r.ch)&&(!status||status===r.status)&&(!mapped||(mapped==="yes")===Boolean(r.other))&&(!/[^;&\s]/.test(q)||yes(r.search))&&!no(r.search))
 },[q,exclude,status,chapter,mapped,rows]);
 const count=rows?.length||0;
 function reset(){setPage(1);setQ("");setExclude("");setChapter("");setStatus("");setMapped("");setErr("")}
 const head=["Mã PL"+app,"Tên kỹ thuật","Mã PL"+target+" liên quan","Mã dùng chung / tương đương","Chương","Loại","Tình trạng duyệt","Khoa được duyệt"];
 async function download(word:boolean){
 setBusy(true);setErr("");
 try{
 const {createFile}=await import("@/lib/technique-directory-export");
 const body=filtered.map(r=>[r.code,r.name,r.other||"Chưa ánh xạ",r.codes,r.ch,r.kind,label[r.status]+(r.active===false?" · ngưng dùng":""),r.depts]);
 const title="Danh mục PL"+app+" → PL"+target+" | "+(chapter||"Tất cả chương")+" | "+filtered.length+" kỹ thuật";
 const bytes=createFile([head,...body],title,word);
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([new Uint8Array(bytes)]));a.download="DVKT_PL"+app+"_"+filtered.length+(word?".docx":".xlsx");a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 }catch{setErr("Không tạo được tệp. Hãy thử lại với ít chương hơn.")}finally{setBusy(false)}
 }
 const chapters=rows?[...summary.chapters.keys()].sort(cmp.compare):chaptersByAppendix[app];
 const selectChapter=(ch:string)=>{setChapter(ch);setPage(1)};
 return <section className="panel">
 <div className="panel-title"><h2>Tra cứu danh mục Bộ ban hành</h2><Link href="/technique-catalog/net-kcb">Xem phiên bản net.kcb và đối chiếu →</Link></div>
 <div className="module-tabs" style={{margin:"0 16px 12px",flexWrap:"wrap"}}>
 {([1,2,2,1] as const).map((a,i)=><button key={i} type="button" aria-pressed={app===a&&mapping===(i>1)} className={app===a&&mapping===(i>1)?"active":""} onClick={()=>{reset();setApp(a);setMapping(i>1);setMapped(i>1?"yes":"");setRetry(v=>v+1)}}>{i<2?"Danh mục PL"+a:"Ánh xạ PL"+a+" → PL"+(3-a)}</button>)}
 </div>
 <div className="tc-kpis">{[["Tổng PL"+app,count],["Đã được duyệt",summary.approved],["Chưa được duyệt",count-summary.approved],["Đã ánh xạ",summary.linked]].map(([k,v])=><div className="tc-kpi" key={k}><span>{k}</span><strong>{rows?v.toLocaleString("vi-VN"):"…"}</strong></div>)}</div>
 <div className="qt-directory">
 <style>{`.qt-directory{display:grid;grid-template-columns:215px minmax(0,1fr);gap:14px;padding:14px}.qt-chapters{max-height:70vh;overflow:auto}.qt-chapters button{width:100%;text-align:left;border:none;background:transparent;color:inherit;padding:9px;cursor:pointer;font-size:12px}.qt-chapters button[aria-pressed=true]{background:#e0edf9;color:#123969;font-weight:700}.qt-actions{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:8px}.qt-actions>*{padding:8px;border:1px solid #b8c8da;border-radius:6px;max-width:100%;min-width:0}.qt-actions input{flex:1 1 190px}.qt-actions button{cursor:pointer}.qt-actions button:disabled{opacity:.55}.qt-ch-select{display:none}@media(max-width:950px){.qt-directory{display:block;padding:8px}.qt-chapters{display:none}.qt-ch-select{display:block}}`}</style>
 <aside className="qt-chapters" aria-label="Chọn chương">{["",...chapters].map(c=><button key={c} aria-pressed={chapter===c} onClick={()=>selectChapter(c)}>{c||"Tất cả"} ({c?summary.chapters.get(c)||0:count})</button>)}</aside>
 <div style={{minWidth:0}}>
 <div className="qt-actions" onChange={()=>setPage(1)}>
 <select className="qt-ch-select" aria-label="Chọn chương" value={chapter} onChange={e=>selectChapter(e.target.value)}><option value="">Tất cả chương</option>{chapters.map(c=><option key={c}>{c}</option>)}</select>
 <input type="search" aria-label="Tìm kỹ thuật" placeholder="Mã, tên, mã đối ứng…" value={q} onChange={e=>setQ(e.target.value)}/>
 <input type="search" aria-label="Loại trừ" placeholder="Loại trừ mã hoặc tên" value={exclude} onChange={e=>setExclude(e.target.value)}/>
 <select aria-label="Tình trạng duyệt" value={status} onChange={e=>setStatus(e.target.value)}><option value="">Mọi tình trạng duyệt</option><option value="APPROVED">Đã được duyệt</option><option value="NOT_APPROVED">Chưa được duyệt</option></select>
 <select aria-label="Ánh xạ" value={mapped} onChange={e=>setMapped(e.target.value)}><option value="">Tất cả ánh xạ</option><option value="yes">Đã ánh xạ</option><option value="no">Chưa ánh xạ</option></select>
 <button onClick={reset}>Xóa bộ lọc</button>
 <button disabled={busy||!filtered.length} onClick={()=>download(false)}>Tải Excel</button>
 <button disabled={busy||!filtered.length} onClick={()=>download(true)}>Word A4</button>
 </div>
 <small>Tìm không dấu. Dùng &amp; để kết hợp, dấu chấm phẩy để chọn một trong các từ khóa.</small>
 <p aria-live="polite">{busy?"Đang xuất…":rows?filtered.length.toLocaleString("vi-VN")+" kỹ thuật · Xuất toàn bộ kết quả lọc":err?"":"Đang tải danh mục…"}</p>
 {err&&<div role="alert">{err} <button onClick={()=>{setErr("");setRetry(v=>v+1)}}>Thử lại</button></div>}
 <div className="table-wrap" style={{maxHeight:"65vh",overflow:"auto"}}><table style={{minWidth:1040}}><thead><tr>{head.map(h=><th key={h}>{h}</th>)}</tr></thead>
 <tbody>{filtered.slice((page-1)*50,page*50).map(r=><tr key={r.code}>
 <td><span className="record-code-pill">{r.code}</span><div><Link href={{pathname:"/technique-catalog/qtkt",query:{name:r.name,codes:r.codes,pl1:app===1?r.code:r.other,status:label[r.status]}}}>Tra QĐ</Link></div></td>
 <td style={{minWidth:230}}>{r.name}</td><td>{r.other?<CodeList value={r.other}/>:"Chưa ánh xạ"}</td><td><CodeList value={r.codes}/></td><td>{r.ch}</td><td>{r.kind||"–"}</td>
 <td><span className={"status-badge "+tone[r.status]}>{label[r.status]}</span>{r.active===false&&" · ngưng dùng"}</td>
 <td>{r.status==="APPROVED"?r.depts||"Trong danh mục viện":r.local?<Link href="/technique-catalog/phe-duyet">Đề xuất/duyệt</Link>:"–"}</td>
 </tr>)}</tbody></table></div>
 <Pager page={page} total={filtered.length} pageSize={50} onPage={setPage}/>
 </div></div></section>
}
function CodeList({ value }: { value: string | null }) {
  // Mã dùng chung (MA_DICH_VU) và mã tương đương trên cổng BHYT gần như trùng nhau (khác nhau chủ yếu ở hậu tố _BS): gộp 1 cột, bỏ trùng.
  // Mặc định hiện 3 mã đầu; bấm "+n mã" để xem đủ (không chỉ rê chuột, vì màn cảm ứng không rê được).
  const [open, setOpen] = useState(false);
  const codes = Array.from(new Set((value ?? "").split(",").map((c) => c.trim()).filter(Boolean)));
  if (!codes.length) return <>-</>;
  const shown = open ? codes : codes.slice(0, 3);
  const hidden = codes.length - 3;
  return (
    <span>
      {shown.map((c) => <span key={c} className="record-code-pill" style={{ marginRight: 4, display: "inline-block" }}>{c}</span>)}
      {hidden > 0 ? (
        <button type="button" className="tc-more-codes" aria-expanded={open} onClick={() => setOpen((v) => !v)}>{open ? "Thu gọn" : `+${hidden} mã`}</button>
      ) : null}
    </span>
  );
}

