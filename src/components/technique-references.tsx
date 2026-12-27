"use client";
import {resolver,basisOf,basisTones as tones} from "@/lib/technique-decisions";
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
// Tên chương theo Thông tư 23 (phần số trước dấu chấm của mã). Chương chưa có tên ở đây hiện "Chương NN".
const CHAPTERS:Record<string,string>={"1":"Hồi sức cấp cứu và chống độc","2":"Nội khoa","3":"Nhi khoa","4":"Lao","5":"Da liễu","6":"Tâm thần","7":"Nội tiết","8":"Y học cổ truyền","9":"Gây mê hồi sức","10":"Ngoại khoa","11":"Bỏng","12":"Ung bướu","13":"Phụ sản","14":"Mắt","15":"Tai mũi họng","16":"Răng hàm mặt","17":"Phục hồi chức năng","18":"Điện quang","19":"Y học hạt nhân","20":"Nội soi chẩn đoán, can thiệp","21":"Thăm dò chức năng","22":"Huyết học – truyền máu","23":"Hóa sinh","24":"Vi sinh – ký sinh trùng","25":"Giải phẫu bệnh","26":"Vi phẫu","27":"Phẫu thuật nội soi","28":"Phẫu thuật tạo hình thẩm mỹ"};
const chapterOf=(code:string)=>{const m=code.trim().toUpperCase().replace(/^BS_/,"").match(/^(\d+)\./);return m?String(Number(m[1])):""};
const chapterLabel=(c:string)=>c?(CHAPTERS[c]?`${c.padStart(2,"0")}. ${CHAPTERS[c]}`:`Chương ${c.padStart(2,"0")}`):"Không rõ chương";
// Mã gây tê: hậu tố _GT là giá gây tê của cùng kỹ thuật (mã hợp lệ, khớp theo số phía trước). Chỉ gộp khi hiển thị, không đổi dữ liệu.
const baseOf=(code:string)=>code.trim().replace(/_GT$/i,"");
const codeSort=(a:string,b:string)=>a.localeCompare(b,"vi",{numeric:true});
type Ref={ref:string;basis:ReturnType<typeof basisOf>;current:string;currentTitle:string;previous:string};
// Một kỹ thuật (một mã) có thể dẫn nhiều quyết định (ví dụ HbA1c: QĐ 320/2014 và QĐ 7034/2018): gộp thành một thẻ, mỗi quyết định một dòng căn cứ.
type Row=Ref&{line:number;code:string;name:string;rank:number;gt:{code:string;line:number}[];refs:Ref[]};
const isLower=(s:string)=>/^[a-zđàáảãạâăêôơưèéẻẽẹìíỉĩịòóỏõọùúủũụỳýỷỹỵ]/.test(s);
export function QtktLibrary({manage}:{manage:boolean}){
 const [data,setData]=useState<Data|null>(null),[err,setErr]=useState(""),[q,setQ]=useState(""),[limit,setLimit]=useState(25),[show,setShow]=useState(""),[chapter,setChapter]=useState(""),[view,setView]=useState<"docs"|"items">("items"),[doc,setDoc]=useState("");
 const [ctx,setCtx]=useState({name:"",codes:"",pl1:"",status:""});
 useEffect(()=>{
 const p=new URLSearchParams(window.location.search);
 setCtx({name:p.get("name")||"",codes:p.get("codes")||"",pl1:p.get("pl1")||"",status:p.get("status")||""});
 fetch(api,{cache:"no-store"}).then(async r=>{if(!r.ok)throw Error();const a=await r.json();setData({links:a.links||[],docs:a.docs||[],versions:a.versions})}).catch(()=>setErr("Không tải được dữ liệu. Kiểm tra quyền và tải lại trang."));
 },[]);
 const resolve=useMemo(()=>resolver(data?.docs||[]),[data]);
 // Mỗi dòng: căn cứ hiện hành là văn bản đang dùng (văn bản mới nếu văn bản cũ đã bị thay toàn bộ); văn bản cũ chỉ ghi "Trước đây".
 const all=useMemo(()=>{
 const rows:Row[]=(data?.links||[]).map(([line,code,name,ref])=>{
  const info=resolve(ref),basis=basisOf(info,ref);
  const fullyReplaced=info.replaced&&!info.partial&&info.options.length>0;
  const current=fullyReplaced?info.options.map(d=>"QĐ "+d[0]+"/QĐ-BYT ngày "+d[1]).join("; "):basis.text;
  const currentTitle=fullyReplaced?info.options.map(d=>d[2]).filter(Boolean).join("; "):basis.title;
  const previous=fullyReplaced||info.partial||info.retired?basis.text:"";
  const r:Ref={ref,basis,current,currentTitle,previous};
  return {...r,line,code,name,rank:5,gt:[],refs:[r]};
 });
 // Tên kỹ thuật bị ngắt dòng trong file nguồn (dòng không mã, chữ thường, ngay sau dòng cùng văn bản): nối vào tên dòng trước.
 const joined:Row[]=[];
 for(const r of [...rows].sort((a,b)=>a.line-b.line)){const p=joined[joined.length-1];if(!r.code.trim()&&isLower(r.name)&&p&&p.line===r.line-1&&p.ref===r.ref){p.name=p.name+" "+r.name;continue}joined.push(r)}
 // Gộp hiển thị mã _GT vào mã gốc khi mã gốc có trong danh sách và cùng căn cứ.
 // Cùng mã dẫn nhiều quyết định: gộp vào một thẻ.
 const byCode=new Map<string,Row>(),merged:Row[]=[];
 for(const r of joined){const k=r.code.trim().toUpperCase();const e=k?byCode.get(k):undefined;if(e){if(!e.refs.some(x=>x.ref===r.ref))e.refs.push(r.refs[0]);continue}if(k)byCode.set(k,r);merged.push(r)}
 const byBase=new Map<string,Row>();for(const r of merged)if(!/_GT$/i.test(r.code.trim()))byBase.set(r.code.trim().toUpperCase(),r);
 const same=(a:Row,b:Row)=>a.refs.length===b.refs.length&&a.refs.every(x=>b.refs.some(y=>y.ref===x.ref));
 const out:Row[]=[];
 for(const r of merged){if(/_GT$/i.test(r.code.trim())){const b=byBase.get(baseOf(r.code).toUpperCase());if(b&&same(b,r)){b.gt.push({code:r.code,line:r.line});continue}}out.push(r)}
 return out.sort((a,b)=>codeSort(a.code,b.code));
 },[data,resolve]);
 const chapters=useMemo(()=>[...new Set(all.map(r=>chapterOf(r.code)))].filter(Boolean).sort((a,b)=>Number(a)-Number(b)),[all]);
 const results=useMemo(()=>{
 const codes=ctx.codes.toUpperCase().split(/[,;\s]+/).filter(Boolean);
 const names=fold(ctx.name),keys=ctx.pl1.split(/[,;\s]+/).map(pl).filter(Boolean);
 const qc=/^\s*\S+\s*$/.test(q)?pl(q):"",qu=q.trim().toUpperCase();
 const qd=/^\s*(?:q[đd]\s*)?(\d{2,5})\s*(?:\/.*)?$/i.exec(q)?.[1]||"";
 const words=qc||qd?[]:fold(q).split(" ").filter(Boolean);
 return all.map(r=>({...r,rank:codes.includes(r.code.toUpperCase())||r.gt.some(g=>codes.includes(g.code.toUpperCase()))?1:r.code&&codes.some(c=>prefix(c)===prefix(r.code))?2:names&&fold(r.name)===names?3:keys.includes(pl(r.code))?4:5}))
 .filter(r=>(!ctx.name||r.rank<5)&&(!show||(show==="missing"?r.refs.every(x=>x.basis.missing):r.refs.some(x=>x.basis.replaced)))&&(!chapter||chapterOf(r.code)===chapter)&&(!doc||r.refs.some(x=>x.current===doc||x.previous===doc))
  &&(!qd||new RegExp("QĐ "+qd+"/").test(r.refs.map(x=>x.current+" "+x.previous).join(" "))||(qc&&pl(r.code)===qc))
  &&(!qc||qd||pl(r.code)===qc||r.code.toUpperCase().startsWith(qu)||r.gt.some(g=>g.code.toUpperCase().startsWith(qu)))
  &&(!words.length||((hay)=>words.every(w=>hay.includes(" "+w)))(" "+fold(r.code+" "+r.gt.map(g=>g.code).join(" ")+" "+r.name+" "+r.refs.map(x=>x.current+" "+x.currentTitle+" "+x.previous).join(" ")))))
 .sort((a,b)=>a.rank-b.rank||(qc?Number(pl(a.code)!==qc)-Number(pl(b.code)!==qc):0))
 },[all,q,ctx,show,chapter,doc]);
 // Xem theo quyết định: mỗi văn bản hiện hành một dòng, kèm tình trạng và số kỹ thuật đang dẫn.
 const byDoc=useMemo(()=>{const m=new Map<string,{doc:string;title:string;state:string;tone:string;n:number;prev:Set<string>}>();
 for(const row of results)for(const r of row.refs){const k=r.current||"Chưa có căn cứ Bộ Y tế";const e=m.get(k)||{doc:k,title:r.currentTitle,state:r.previous&&r.current!==r.previous?"Văn bản thay thế":r.basis.state,tone:r.previous&&r.current!==r.previous?"ok":r.basis.tone,n:0,prev:new Set<string>()};e.n++;if(r.previous&&r.previous!==r.current)e.prev.add(r.previous);m.set(k,e)}
 return [...m.values()].sort((a,b)=>b.n-a.n)},[results]);
 if(!data)return <p>{err||"Đang tải…"}</p>;
 return <>
 <section className="panel dvkt-ref-list">
 <div className="panel-title"><div><h2>Tra căn cứ Bộ Y tế theo dịch vụ kỹ thuật</h2><p>Gõ mã, tên kỹ thuật hoặc số quyết định. Căn cứ luôn là văn bản đang dùng; văn bản cũ đã bị thay chỉ ghi ở dòng “Trước đây”. Mã gây tê (_GT) hiện chung dòng với mã gốc.</p></div></div>
 {ctx.name&&<div className="dvkt-ctx"><strong>{ctx.name}</strong>
 <button type="button" className="button small secondary" onClick={()=>{setCtx({name:"",codes:"",pl1:"",status:""});setQ("")}}>Tra dịch vụ khác</button></div>}
 <div className="dvkt-search">
 <input aria-label="Tìm dịch vụ kỹ thuật" value={q} placeholder="Mã, tên kỹ thuật hoặc số quyết định (ví dụ 3771)…" onChange={e=>{setQ(e.target.value);setLimit(25);setDoc("")}}/>
 <select aria-label="Chương" value={chapter} onChange={e=>{setChapter(e.target.value);setLimit(25)}}><option value="">Mọi chương</option>{chapters.map(c=><option key={c} value={c}>{chapterLabel(c)}</option>)}</select>
 <select aria-label="Lọc để rà lại" value={show} onChange={e=>{setShow(e.target.value);setLimit(25)}}><option value="">Mọi tình trạng</option><option value="missing">Chưa có căn cứ</option><option value="replaced">Văn bản cũ đã bị thay</option></select>
 </div>
 <nav className="tabs" role="tablist" aria-label="Cách xem"><button type="button" role="tab" aria-selected={view==="items"} className={view==="items"?"active":""} onClick={()=>setView("items")}>Theo kỹ thuật ({results.length.toLocaleString("vi-VN")})</button><button type="button" role="tab" aria-selected={view==="docs"} className={view==="docs"?"active":""} onClick={()=>setView("docs")}>Theo quyết định ({byDoc.length})</button></nav>
 {doc&&<div className="dvkt-ctx"><span>Đang xem kỹ thuật theo <strong>{doc}</strong></span><button type="button" className="button small secondary" onClick={()=>setDoc("")}>Bỏ lọc</button></div>}
 {view==="docs"?<div className="table-wrap"><table><thead><tr><th>Quyết định đang dùng</th><th>Tình trạng</th><th>Thay văn bản</th><th>Số kỹ thuật</th></tr></thead><tbody>
 {byDoc.map(d=><tr key={d.doc}><td><strong>{d.doc}</strong>{d.title&&<span className="subline">{d.title}</span>}</td><td><span style={{color:tones[d.tone as keyof typeof tones],fontWeight:650}}>{d.state}</span></td><td>{d.prev.size?[...d.prev].join("; "):"—"}</td><td><button type="button" className="link-button" onClick={()=>{setDoc(d.doc);setView("items");setLimit(25)}}>{d.n.toLocaleString("vi-VN")} kỹ thuật</button></td></tr>)}
 </tbody></table></div>:<>
 <p className="dvkt-count">{results.length?results.length.toLocaleString("vi-VN")+" kết quả":ctx.name&&!q&&!show?"Chưa có căn cứ Bộ Y tế cho dịch vụ này.":"Không tìm thấy dịch vụ phù hợp."}</p>
 <div className="dvkt-results">
 {results.slice(0,limit).map(({line,code,name,refs,gt})=><article key={line} className="dvkt-ref-item">
 <strong>{code?code+" · ":""}{name}</strong>
 {!code?<div className="subline">Tên quy trình trong quyết định, chưa gắn mã TT23</div>:null}
 {gt.length?<div className="subline">Mã gây tê cùng kỹ thuật: {gt.map(g=>g.code).join(", ")}</div>:null}
 {refs.length>1?<div className="subline">Kỹ thuật này có {refs.length} quyết định làm căn cứ</div>:null}
 {refs.map(({ref,basis,current,currentTitle,previous})=><div key={ref}>
 <div>Căn cứ: {current?<b>{current}</b>:"chưa có"}{currentTitle&&<> · {currentTitle}</>}</div>
 {previous&&previous!==current?<div className="subline">Trước đây: {previous} ({basis.state.charAt(0).toLowerCase()+basis.state.slice(1)})</div>:<div>Tình trạng: <span style={{color:tones[basis.tone],fontWeight:650}}>{basis.state}</span>{basis.replaced?" · đối chiếu từng quy trình trong văn bản mới":""}</div>}
 </div>)}
 </article>)}
 {limit<results.length&&<button type="button" className="button small secondary" onClick={()=>setLimit(limit+25)}>Xem thêm</button>}
 </div></>}
 </section>
 {manage&&<LibraryAdmin data={data}/>}</>
}
function fold(value:string) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").replace(/[^a-z0-9]+/g," ").trim();
}
