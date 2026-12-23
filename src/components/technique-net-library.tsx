"use client";
import Link from "next/link";
import {useEffect,useMemo,useState} from "react";
import {gunzipSync,strFromU8} from "fflate";
import {NumberedPager as Pager} from "@/components/numbered-pager";
import {compareLive,delta,type Live} from "@/lib/technique-net-compare";
import type {Snapshot} from "@/lib/technique-net";

type Version={id:string;edition:string;exported:string;pl1:number;pl2:number;pairs:number};
const api="/api/technique-catalog/net-kcb";
const decode=(s:string):Snapshot=>JSON.parse(strFromU8(gunzipSync(Uint8Array.from(atob(s),c=>c.charCodeAt(0)))));
const fold=(s:string)=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replaceAll("đ","d").replace(/\s+/g," ").trim();
async function request(url:string,opt:RequestInit={}){
 const res=await fetch(url,{...opt,cache:"no-store"});
 const body=await res.json().catch(()=>null);
 if(!res.ok||!body)throw Error(body?.error||(res.status===413?"Bộ tệp vượt giới hạn tải lên.":"Không đọc được dữ liệu. Vui lòng thử lại."));
 return body;
}
async function fetchLive(app:number){
 const all:Live[]=[];
 for(let i=0;;i+=9000){
 const rows:Live[]=await request("/api/technique-catalog/directory?appendix="+app+"&skip="+i);
 all.push(...rows);if(rows.length<9000)return all;
 }
}
function NewVersion({prev,version}:{prev:Snapshot;version:Version}){
 const [preview,setPreview]=useState<{v:Version;form:FormData;diff:ReturnType<typeof delta>}|null>(null);
 const [busy,setBusy]=useState(false),[note,setNote]=useState("");
 async function submit(form:FormData,save=false){
 setBusy(true);setNote("");
 try{
 const v=await request(api,{method:"POST",body:form});
 if(save){window.location.assign("?id="+encodeURIComponent(v.id));return}
 form.set("token",v.token);setPreview({v,form,diff:delta(prev,decode(v.packed))});
 }catch(e){setNote(e instanceof Error?e.message:"Không cập nhật được.");setPreview(null)}finally{setBusy(false)}
 }
 return <details className="panel" style={{padding:16}}>
 <summary style={{cursor:"pointer"}}>Cập nhật phiên bản từ 4 file net.kcb</summary>
 <p>Chọn cùng lúc danh mục PL1, PL2 và hai bảng ánh xạ gốc (.xlsx). Dùng bản xuất đầy đủ. Bản mới được lưu riêng, không ghi đè danh mục viện.</p>
 <form onSubmit={e=>{e.preventDefault();submit(new FormData(e.currentTarget))}}>
 <input required multiple type="file" name="files" accept=".xlsx" disabled={busy} onChange={()=>{setPreview(null);setNote("")}}/>
 <button disabled={busy}>Kiểm tra và xem trước</button></form>
 {preview&&<><p><b>{preview.v.edition} · {preview.v.exported}</b> so với {version.edition} · {version.exported}</p>
 {preview.diff.map(d=><p key={d.name}>{d.name} · Thêm {d.add} · Thay đổi {d.edit} · Không còn {d.removed}</p>)}
 <button disabled={busy} onClick={()=>submit(preview.form,true)}>Lưu phiên bản tham chiếu riêng</button></>}
 <div role="status">{busy?"Đang kiểm tra…":note}</div></details>
}
function directory(d:Snapshot,app:number){
 const map=new Map<string,string[]>();
 for(const pair of d.pairs){
 const from=pair[app-1],to=pair[2-app];
 if(!map.has(from))map.set(from,[]);
 map.get(from)!.push(to)
 }
 return (app===1?d.p1:d.p2).map(([ch,chapter,code,name,kind,state])=>{
 const links=map.get(code)||[],flags=[];
 if(!links.length)flags.push("Chưa ánh xạ");
 if(chapter==="Chưa phân chương")flags.push("Chưa phân chương");
 else if(app===2&&code.split(".")[0]!==ch)flags.push("Khác tiền tố chương");
 if(!kind)flags.push("Thiếu PT/TT");
 return [code,name,state,links.join(", "),chapter,kind,String(links.length),flags.join(" · ")];
 })
}
function Contents({d,v,manage}:{d:Snapshot;v:Version;manage:boolean}){
 const [view,setView]=useState(0),[q,setQ]=useState(""),[state,setState]=useState(""),[flag,setFlag]=useState(""),[page,setPage]=useState(1),[ch,setCh]=useState("");
 const [live,setLive]=useState<Live[][]|null>(null),[busy,setBusy]=useState(false),[err,setErr]=useState("");
 const comparison=useMemo(()=>live?compareLive(d,live):null,[d,live]);
 const app=view+1,dir=view<2;
 const rows=useMemo(()=>dir?directory(d,app):view===2?comparison?.pl1||[]:comparison?.changes||[],[app,d,dir,comparison,view]);
 const chapters=useMemo(()=>dir?[...new Set(rows.map(r=>r[4]))]:[],[rows,dir]);
 const choices=useMemo(()=>[...new Set(rows.map(r=>r[dir?2:0]))],[rows,dir]);
 const filtered=useMemo(()=>{
 const term=fold(q);
 return rows.filter(r=>(!state||r[dir?2:0]===state)&&(!ch||r[4]===ch)&&(!flag||(dir?(flag==="Plus"?Number(r[6])>1:r[7].includes(flag)):Boolean(r[6])))&&(!term||fold(r.join(" ")).includes(term)));
 },[rows,q,ch,state,flag,dir]);
 const headers=dir?["Mã PL"+app,"Tên kỹ thuật","Trạng thái nguồn","Mã PL"+(3-app)+" liên quan","Chương","PT/TT","Số mã","Lưu ý"]:view===2?["Đối chiếu","Mã PL1","Tên net.kcb","Tên Qarica","Nguồn","Chương","PT/TT nguồn","Duyệt tại viện"]:["Đối chiếu","PL1 Qarica","PL2 Qarica","Tên PL2 Qarica","PL2 theo tên","PL1 liên quan trên net.kcb","Mã khác số 0 cuối","Tên PL1 net.kcb"];
 function reset(){setQ("");setCh("");setFlag("");setState("");setPage(1);setErr("")}
 async function open(i:number){
 reset();setView(i);
 if(i>1&&!live){setBusy(true);try{setLive(await Promise.all([fetchLive(1),fetchLive(2)]))}catch{setErr("Không đọc được dữ liệu viện. Chọn lại mục đối chiếu để thử lại.")}finally{setBusy(false)}}
 }
 async function download(word:boolean){
 setBusy(true);setErr("");
 try{
 const {createFile}=await import("@/lib/technique-directory-export");
 const bytes=createFile([headers,...filtered],v.edition+" · "+v.exported+" · "+headers[0]+" · "+filtered.length+" dòng",word);
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([new Uint8Array(bytes)]));a.download=v.edition+"_"+["PL1","PL2","DoiChieuPL1","DoiChieuCap"][view]+"_"+filtered.length+(word?".docx":".xlsx");a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 }catch{setErr("Không xuất được tệp. Thử lọc theo chương.")}finally{setBusy(false)}
 }
 return <>
 <section className="panel" style={{padding:16}}>
 <div className="tc-kpis">{[["PL1",v.pl1],["PL2",v.pl2],["Cặp ánh xạ",v.pairs],["PL1 dự thảo",d.p1.filter(r=>r[5]==="Dự thảo").length]].map(([k,n])=><div className="tc-kpi" key={k}><span>{k}</span><strong>{n.toLocaleString("vi-VN")}</strong></div>)}</div>
 <div className="module-tabs" style={{flexWrap:"wrap"}}>{["PL1 → PL2","PL2 → PL1","Đối chiếu tên và mã PL1","Đối chiếu cặp Qarica"].map((t,i)=><button key={i} disabled={busy} aria-pressed={i===view} className={i===view?"active":""} onClick={()=>open(i)}>{t}</button>)}</div>
 <p className="scope-note">{dir?"Trạng thái lấy từ file net.kcb. Dự thảo chỉ dùng tham khảo. Tra QĐ theo tên và mã PL1, kể cả kỹ thuật chưa được duyệt.":view===2?"So mã PL1 nguyên văn và tên có phân biệt chữ hoa, chữ thường. Trạng thái duyệt lấy từ danh mục viện.":"Đối chiếu các cặp của viện theo mã PL1 và tên PL2 trùng duy nhất hai bên. Kết quả chỉ là gợi ý. Kiểm tra số 0 cuối trước khi điều chỉnh."}</p>
 {!dir&&comparison&&<div style={{display:"flex",gap:6,flexWrap:"wrap"}}>{choices.map(c=><button key={c} onClick={()=>{reset();setState(c)}}>{c} · {rows.filter(r=>r[0]===c).length}</button>)}{view===3&&<button onClick={()=>{reset();setFlag("zero")}}>Khác số 0 cuối · {rows.filter(r=>r[6]).length}</button>}</div>}
 <div className="net-controls" onChange={()=>setPage(1)}>
 <style>{`.net-controls{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}.net-controls>*{padding:8px;max-width:100%;border-radius:6px;border:1px solid #beccdc;min-width:0}.net-controls input{flex:1 1 200px}.net-controls select{max-width:min(100%,260px)}.net-controls button{cursor:pointer}`}</style>
 <input type="search" aria-label="Tìm mã hoặc tên" placeholder="Tìm mã, tên, mã đối ứng…" value={q} onChange={e=>setQ(e.target.value)}/>
 {dir&&<select aria-label="Chương" value={ch} onChange={e=>setCh(e.target.value)}><option value="">Tất cả chương</option>{chapters.map(c=><option key={c}>{c}</option>)}</select>}
 <select aria-label="Trạng thái" value={state} onChange={e=>setState(e.target.value)}><option value="">Tất cả trạng thái</option>{choices.map(c=><option key={c}>{c}</option>)}</select>
 {view!==2&&<select aria-label="Cảnh báo" value={flag} onChange={e=>setFlag(e.target.value)}><option value="">Tất cả dòng</option>{dir?<><option>Chưa ánh xạ</option><option value="Plus">Nhiều mã đối ứng</option><option>Thiếu PT/TT</option><option>Chưa phân chương</option><option>Khác tiền tố chương</option></>:<option value="zero">Khác số 0 cuối</option>}</select>}
 <button onClick={reset}>Xóa lọc</button><button disabled={busy||!filtered.length} onClick={()=>download(false)}>Tải Excel</button><button disabled={busy||!filtered.length} onClick={()=>download(true)}>Word A4</button>
 </div>
 <p role="status">{err||(busy?"Đang xử lý…":filtered.length.toLocaleString("vi-VN")+" dòng · "+v.edition+" · "+v.exported)}</p>
 <div className="table-wrap" style={{maxHeight:"62vh",overflow:"auto"}}><table style={{minWidth:1050}}><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead>
 <tbody>{filtered.slice((page-1)*50,page*50).map((r,i)=><tr key={i}>{r.map((cell,j)=><td key={j} style={{minWidth:j===1&&dir?240:80,overflowWrap:"anywhere"}}>
 {dir&&j===2?<span className={"status-badge "+(cell==="Ban hành"?"success":"danger")}>{cell}</span>:cell||"–"}
 {dir&&j===0&&<div><Link href={{pathname:"/technique-catalog/qtkt",query:{name:r[1],pl1:view===0?r[0]:r[3],status:v.edition+" · PL"+app+" "+r[0]+" · "+r[2]+" theo nguồn"}}}>Tra QĐ</Link></div>}
 </td>)}</tr>)}</tbody></table></div>
 <Pager page={page} total={filtered.length} pageSize={50} onPage={setPage}/>
 </section>{manage&&<NewVersion prev={d} version={v}/>}</>
}
export function NetLibrary({manage}:{manage:boolean}){
 const [items,setItems]=useState<Version[]>([]),[id,setId]=useState(""),[d,setD]=useState<Snapshot|null>(null),[err,setErr]=useState("");
 useEffect(()=>{request(api).then((list:Version[])=>{setItems(list);const wanted=new URLSearchParams(window.location.search).get("id");setId((list.find(r=>r.id===wanted)||list[0])?.id||"");if(!list.length)setErr("Chưa có phiên bản.")}).catch(()=>setErr("Không đọc được lịch sử phiên bản."))},[]);
 useEffect(()=>{if(!id)return;let alive=true;setErr("");request(api+"?id="+encodeURIComponent(id)).then(x=>{if(alive)setD(decode(x.packed))}).catch(()=>{if(alive)setErr("Không mở được phiên bản.")});return ()=>{alive=false}},[id]);
 const v=items.find(r=>r.id===id);
 return <><section className="panel" style={{padding:16}}><h2>Danh mục tham chiếu net.kcb</h2>
 <label>Phiên bản và ngày xuất <select value={id} onChange={e=>{setD(null);setId(e.target.value)}}>{items.map(r=><option key={r.id} value={r.id}>{r.edition} · {r.exported}</option>)}</select></label>
 <p>Chọn lại phiên bản cũ để tra cứu. Danh mục bệnh viện và phê duyệt theo khoa được giữ riêng.</p></section>
 {d&&v?<Contents key={id} d={d} v={v} manage={manage}/>:<p>{err||"Đang tải dữ liệu…"}</p>}</>
}