"use client";
import {phase,historyTerms,hostLabel,resolver} from "@/lib/technique-decisions";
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
export function QtktLibrary({manage}:{manage:boolean}){
 const [data,setData]=useState<Data|null>(null),[err,setErr]=useState(""),[q,setQ]=useState(""),[doc,setDoc]=useState(""),[limit,setLimit]=useState(25);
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
 return {line,code,name,ref,rank};
 }).filter(r=> (!ctx.name||r.rank<5)&&(!words.length||words.every(w=>fold(r.code+" "+r.name+" "+r.ref+" "+resolve(r.ref).label).includes(w)))).sort((a,b)=>a.rank-b.rank)
 },[data,q,ctx,resolve]);
 if(!data)return <p>{err||"Đang tải thư viện…"}</p>;
 return <>
 <section className="panel dvkt-ref-list">
 <div className="panel-title"><h2>Tra quyết định theo dịch vụ kỹ thuật</h2></div>
 {data.versions.filter((v,i,a)=>a.findIndex(x=>x.kind===v.kind)===i).map(v=><small key={v.id} style={{display:"block"}}>{v.kind==="links"?"Liên kết":"Văn bản"} · {v.label} · {v.size} dòng · {new Date(v.created_at).toLocaleString("vi-VN")}</small>)}
 {ctx.name&&<p><strong>{ctx.name}</strong> · {ctx.status} · {ctx.codes||ctx.pl1||"Chưa có mã đối chiếu"} <button onClick={()=>{setCtx({name:"",codes:"",pl1:"",status:""});setQ("")}}>Tra toàn bộ</button></p>}
 <p className="scope-note">QĐ ghi trong dữ liệu nguồn có thể đã được thay thế. Kiểm tra tên, phạm vi và hiệu lực trước khi dùng. Liên kết này không xác nhận bệnh viện đã được phê duyệt kỹ thuật.</p>
 <input style={{width:"100%",padding:10}} aria-label="Tìm dịch vụ" value={q} placeholder="Tìm mã DVKT, tên kỹ thuật hoặc số QĐ gốc…" onChange={e=>{setQ(e.target.value);setLimit(25)}}/>
 <p>{results.length} dòng {results.length===0?"· Chưa có liên kết phù hợp. Có thể tra toàn bộ theo từ khóa.":""}</p>
 <div style={{maxHeight:"52vh",overflow:"auto"}}>
 {results.slice(0,limit).map(({line,code,name,ref,rank})=>{
 const info=resolve(ref);
 return <article key={line} className="dvkt-ref-item">
 <strong>{code||"Thiếu mã"} · {name}</strong>
 <div>{ctx.name&&["","Khớp mã","Gợi ý theo mã bỏ hậu tố","Gợi ý trùng tên","Gợi ý cùng mã PL1"][rank]} · Dòng {line}</div>
 <div>Căn cứ trong file: <b>{info.fileRef}</b> · {info.fileState}{info.partial?" · cần đối chiếu từng kỹ thuật":""}</div>
 {info.replaced&&<div>{info.partial?"Tập mới có thể chứa kỹ thuật này:":"Thay bằng:"}{!info.options.length?" chờ xác minh QĐ mới":!info.partial&&info.options.length>1?" đối chiếu từng tập":""}</div>}
 {info.options.map(d=><div key={d[0]+d[1]}>
 <a href={d[5]} target="_blank" rel="noopener noreferrer">{d[0]}/QĐ-BYT · {d[1]} · {hostLabel(d[5])} ↗</a> · {d[2]}
 <button type="button" className="button small secondary" onClick={()=>{setDoc(d[0]);document.getElementById("qtkt-doc")?.scrollIntoView()}}>Chi tiết</button>
 </div>)}
 <details><summary>Chữ gốc trong file tải lên</summary>{ref}</details>
 </article>})}
 {limit<results.length&&<button onClick={()=>setLimit(limit+25)}>Xem thêm 25 dòng</button>}
 </div></section>
 <div id="qtkt-doc" style={{scrollMarginTop:100}}><TechniqueReferences key={doc} initial={doc} documents={data.docs}/></div>
 {manage&&<LibraryAdmin data={data}/>}</>
}
function fold(value:string) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").replace(/[^a-z0-9]+/g," ").trim();
}
export function TechniqueReferences({documents,initial=""}:{documents:string[][];initial?:string}){
 const filters=["Đang dùng","Từ 2028","Lịch sử"];
  const [q,setQ]=useState(initial);
  const [filter,setFilter]=useState("Đang dùng");
  const words=fold(q).split(" ");
  const rows=documents.filter(([id,date,title,status,note])=>{
    const value=fold(id+"/QĐ-BYT "+date+" "+title+" "+note+" "+status+" "+historyTerms(id,date));
    return (phase(status)===filter) && words.every(word=>value.includes(word));
  });
  return <details open className="panel dvkt-doc-list">
    <summary style={{cursor:"pointer",fontWeight:650}}>Văn bản QTKT · {rows.length} quyết định</summary>
    <p style={{fontSize:13}}>Kiểm tra phạm vi tại văn bản nguồn trước khi áp dụng cho dịch vụ. Các mốc năm 2028 cần đọc cùng văn bản sửa đổi.</p>
    <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
      <input aria-label="Tìm văn bản QTKT" style={{flex:"1 1 240px",minWidth:0,padding:10}} placeholder="Số QĐ, chuyên ngành, văn bản cũ…" value={q} onChange={e=>setQ(e.target.value)}/>
      <select style={{padding:10,maxWidth:"100%"}} aria-label="Lọc hiệu lực" value={filter} onChange={e=>setFilter(e.target.value)}>
        
        {filters.map(f=><option key={f}>{f}</option>)}
      </select>
      <button type="button" onClick={()=>{setQ("");setFilter("Đang dùng")}}>Xóa lọc</button>
      <span aria-live="polite">{rows.length} kết quả</span>
    </div>
    <div style={{maxHeight:"52vh",overflowY:"auto",marginTop:12}}>
      {rows.map(([id,date,title,status,note,url,level])=><article key={id+date} className="dvkt-ref-item">
        <strong>{id}/QĐ-BYT · {date}</strong>　<span style={{color:phase(status)==="Lịch sử"?"#aa3027":status.includes("2028")?"#885003":"inherit"}}>{status}</span>
        <div>{title}</div>
        <div style={{fontSize:13,marginBlock:5}}>{note}</div>
        <a href={url} target="_blank" rel="noopener noreferrer" style={{textDecoration:"underline"}}>{hostLabel(url)} ↗</a> · <small>{level}</small>
        {level.includes("1986")?<a href={documents.find(row=>row[0]==="1986")?.[5]} target="_blank" rel="noopener noreferrer"> · Xem QĐ 1986 ↗</a>:id==="486" || id==="1269" ? <a href={documents.find(row=>row[0]===(id==="486"?"2149":"3142"))?.[5]} target="_blank" rel="noopener noreferrer"> · Xem QĐ {id==="486"?"2149":"3142"} ↗</a>:null}
      </article>)}
    </div>
  </details>;
}
