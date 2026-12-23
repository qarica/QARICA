"use client";
import {resolver} from "@/lib/technique-decisions";
import {useEffect,useState,useMemo} from "react";
type Version={id:string;kind:string;label:string;created_at:string;size:number};
type Data={links:[number,string,string,string][];docs:string[][];versions:Version[]};
const api="/api/technique-catalog/qtkt";
const prefix=(s:string)=>s.trim().toUpperCase().replace(/^((?:BS_)?[^_]+)_.+$/,"$1");
function pl(s:string){
 const m=s.trim().toUpperCase().match(/^(BS_)?(\d+)\.(\d+)([A-Z]?)(?:\.|_|$)/);
 return m?(m[1]||"")+Number(m[2])+"."+Number(m[3])+m[4]:"";
}
function LibraryAdmin({data}:{data:Data}){
 const [kind,setKind]=useState("links"),[note,setNote]=useState(""),[pending,setPending]=useState<FormData|null>(null),[busy,setBusy]=useState(false);
 const versions=data.versions.filter(v=>v.kind===kind);
 const links=kind==="links";
 function download(){
 const rows=links?[["MA_DICH_VU","TEN_DICH_VU","QUY_TRINH"],...data.links.map(r=>r.slice(1))]:[["SO_QD","NGAY","TEN","HIEU_LUC","GHI_CHU","URL","NGUON"],...data.docs];
 const csv=rows.map(row=>row.map(v=>'"'+String(v).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(",")).join("\r\n");
 const el=document.createElement("a");el.href=URL.createObjectURL(new Blob(["\ufeff",csv],{type:"text/csv"}));el.download=kind+".csv";el.click();setTimeout(()=>URL.revokeObjectURL(el.href),5000)
 }
 async function send(form:FormData,commit=false){
 setBusy(true);setPending(null);setNote("Đang kiểm tra…");
 form.set("kind",kind);form.set("previous",versions[0]?.id||"");form.set("mode",commit?"commit":"preview");
 try{
 const res=await fetch(api,{method:"POST",body:form});
 const body=await res.json();
 if(!res.ok){setNote(body.error||"Không thể cập nhật.");return}
 if(commit){window.location.reload();return}
 setPending(form);setNote("Thay toàn bộ "+(versions[0]?.size||0)+" dòng bằng "+body.count+" dòng. Ba dòng đầu:\n"+body.sample.map((r:string[])=>r.join(" · ")).join("\n"));
 }catch{setNote("Không nhận được phản hồi. Hãy tải lại để kiểm tra phiên bản trước khi thử lại.")}finally{setBusy(false)}
 }
 return <details className="panel" style={{padding:16}}><summary style={{cursor:"pointer"}}>Cập nhật dữ liệu và khôi phục phiên bản</summary>
 <p>Tải bản hiện tại, chỉnh bằng Excel và lưu dạng .xlsx hoặc CSV UTF-8. Giữ mã dạng văn bản. Mỗi lần lưu tạo một phiên bản đầy đủ của nhóm đã chọn.</p>
 <fieldset disabled={busy} style={{border:0,padding:0,minWidth:0}}>
 <select value={kind} aria-label="Nhóm dữ liệu" onChange={e=>{setKind(e.target.value);setPending(null);setNote("")}}><option value="links">Liên kết DVKT – QĐ</option><option value="docs">Văn bản và hiệu lực</option></select> <button onClick={download}>Tải bản hiện tại</button>
 <form key={kind} onChange={()=>{setPending(null);setNote("")}} onSubmit={e=>{e.preventDefault();send(new FormData(e.currentTarget))}}><input name="file" required type="file" accept=".xlsx,.csv"/><button>Xem trước</button></form>
 <div style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}} role="status">{note}</div>
 {pending&&<button onClick={()=>send(pending,true)}>Xác nhận lưu phiên bản mới</button>}
 {versions.map((v,i)=><p key={v.id}>{new Date(v.created_at).toLocaleString("vi-VN")} · {v.label} · {v.size} dòng {i===0?" · Đang dùng":<button onClick={()=>{const f=new FormData();f.set("restore",v.id);send(f)}}>Xem trước khôi phục</button>}</p>)}
 </fieldset></details>
}
// Users look up a service and need only the Ministry decision it rests on: number, date, name and whether it still applies.
type Basis={text:string;title:string;state:string;tone:"ok"|"warn"|"bad"|"muted";missing:boolean;replaced:boolean};
function basisOf(info:ReturnType<ReturnType<typeof resolver>>,ref:string):Basis{
 const r=ref.trim();
 if(!r)return {text:"",title:"",state:"Chưa có căn cứ Bộ Y tế",tone:"bad",missing:true,replaced:false};
 const m=r.match(/^(\d{4})(\d{2})(\d{2})_(.+)$/);
 const byt=/^QĐ \d+\/QĐ-BYT ngày /.test(info.fileRef);
 const text=byt?info.fileRef:m?m[4]+" ngày "+m[3]+"/"+m[2]+"/"+m[1]:r;
 const title=info.origin?.[2]||"";
 if(!byt)return {text,title,state:"Không phải QĐ của Bộ Y tế",tone:"bad",missing:true,replaced:false};
 const by=info.options.map(d=>d[0]);
 const byText=by.length?" bằng QĐ "+by.join(", ")+"/QĐ-BYT":"";
 if(info.partial)return {text,title,state:"Đã bị thay một phần"+byText,tone:"warn",missing:false,replaced:true};
 if(info.replaced)return {text,title,state:"Đã bị thay"+byText,tone:"bad",missing:false,replaced:true};
 if(info.retired)return {text,title,state:info.origin?.[3]||"Đã hết hiệu lực",tone:"bad",missing:false,replaced:true};
 if(info.origin)return {text,title,state:info.origin[3],tone:/còn hiệu lực/i.test(info.origin[3])?"ok":"warn",missing:false,replaced:false};
 return {text,title,state:"Chưa thấy văn bản thay thế",tone:"muted",missing:false,replaced:false};
}
const tones={ok:"#15803d",warn:"#b45309",bad:"#b91c1c",muted:"var(--muted)"};
export function QtktLibrary({manage}:{manage:boolean}){
 const [data,setData]=useState<Data|null>(null),[err,setErr]=useState(""),[q,setQ]=useState(""),[limit,setLimit]=useState(25),[show,setShow]=useState("");
 const [ctx,setCtx]=useState({name:"",codes:"",pl1:"",status:""});
 useEffect(()=>{
 const p=new URLSearchParams(window.location.search);
 setCtx({name:p.get("name")||"",codes:p.get("codes")||"",pl1:p.get("pl1")||"",status:p.get("status")||""});
 fetch(api,{cache:"no-store"}).then(async r=>{if(!r.ok)throw Error();const a=await r.json();setData({links:a.links||[],docs:a.docs||[],versions:a.versions})}).catch(()=>setErr("Không tải được dữ liệu. Kiểm tra quyền và tải lại trang."));
 },[]);
 const resolve=useMemo(()=>resolver(data?.docs||[]),[data]);
 const results=useMemo(()=>{
 const codes=ctx.codes.toUpperCase().split(/[,;\s]+/).filter(Boolean);
 const names=fold(ctx.name),keys=ctx.pl1.split(/[,;\s]+/).map(pl).filter(Boolean);
 const words=fold(q).split(" ").filter(Boolean);
 return (data?.links||[]).map(([line,code,name,ref])=>{
 const rank=codes.includes(code.toUpperCase())?1:code&&codes.some(c=>prefix(c)===prefix(code))?2:names&&fold(name)===names?3:keys.includes(pl(code))?4:5;
 return {line,code,name,ref,rank,basis:basisOf(resolve(ref),ref)};
 }).filter(r=>(!ctx.name||r.rank<5)&&(!show||(show==="missing"?r.basis.missing:r.basis.replaced))&&(!words.length||words.every(w=>fold(r.code+" "+r.name+" "+r.basis.text+" "+r.basis.title).includes(w)))).sort((a,b)=>a.rank-b.rank)
 },[data,q,ctx,resolve,show]);
 if(!data)return <p>{err||"Đang tải…"}</p>;
 return <>
 <section className="panel dvkt-ref-list">
 <div className="panel-title"><h2>Tra căn cứ Bộ Y tế theo dịch vụ kỹ thuật</h2></div>
 {ctx.name&&<div className="dvkt-ctx"><strong>{ctx.name}</strong>
 <button type="button" className="button small secondary" onClick={()=>{setCtx({name:"",codes:"",pl1:"",status:""});setQ("")}}>Tra dịch vụ khác</button></div>}
 <div className="dvkt-search">
 <input aria-label="Tìm dịch vụ kỹ thuật" value={q} placeholder="Nhập mã hoặc tên dịch vụ kỹ thuật…" onChange={e=>{setQ(e.target.value);setLimit(25)}}/>
 {manage&&<select aria-label="Lọc để rà lại" value={show} onChange={e=>{setShow(e.target.value);setLimit(25)}}><option value="">Tất cả</option><option value="missing">Chưa có căn cứ</option><option value="replaced">Đã bị thay</option></select>}
 </div>
 <p className="dvkt-count">{results.length?results.length.toLocaleString("vi-VN")+" kết quả":ctx.name&&!q&&!show?"Chưa có căn cứ Bộ Y tế cho dịch vụ này.":"Không tìm thấy dịch vụ phù hợp."}</p>
 <div className="dvkt-results">
 {results.slice(0,limit).map(({line,code,name,basis})=><article key={line} className="dvkt-ref-item">
 <strong>{code?code+" · ":""}{name}</strong>
 <div>Căn cứ: {basis.text?<b>{basis.text}</b>:"chưa có"}{basis.title&&<> · {basis.title}</>}</div>
 <div>Tình trạng: <span style={{color:tones[basis.tone],fontWeight:650}}>{basis.state}</span></div>
 </article>)}
 {limit<results.length&&<button type="button" className="button small secondary" onClick={()=>setLimit(limit+25)}>Xem thêm</button>}
 </div></section>
 {manage&&<LibraryAdmin data={data}/>}</>
}
function fold(value:string) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").replace(/[^a-z0-9]+/g," ").trim();
}
