"use client";
import {useEffect,useState} from "react";
import type {Audit} from "@/lib/tt23-control";
const fmt=(n:number)=>n.toLocaleString("vi-VN");
export function OriginalCheck(){
 const [reports,setReports]=useState<Audit[]>([]),[error,setError]=useState(""),[tick,setTick]=useState(0);
 useEffect(()=>{
 let ok=true;
 fetch("/api/technique-catalog/tt23-control",{cache:"no-store"}).then(async r=>{if(!r.ok)throw Error();const data=await r.json();if(ok)setReports(data)}).catch(()=>{if(ok)setError("Chưa kiểm tra được dữ liệu. Không dùng kết quả cũ.")});
 return ()=>{ok=false};
 },[tick]);
 return <section className="panel" style={{padding:16}}>
 <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap"}}><h2>Kiểm soát bảng gốc TT23/2024</h2>
 <button className="button secondary small" onClick={()=>{setReports([]);setError("");setTick(t=>t+1)}}>Kiểm tra lại</button></div>
 <p>Đối chiếu toàn bộ danh mục Qarica với bản lưu hai phụ lục. PL1 dùng mã kỹ thuật, PL2 dùng STT. Tỷ lệ chỉ tính mã khớp. Không tính dữ liệu dự thảo net.kcb hay lọc theo phê duyệt viện.</p>
 {error||(!reports.length?"Đang đối chiếu…":null)}
 {reports.map(r=><Check key={r.app} r={r}/>)}
 <small>Nguồn cố định · Phụ lục 1 và 2 trong 23_2024_TT-BYT_618548.doc. Tên được chuẩn hóa Unicode và khoảng trắng. <a href="https://vanban.chinhphu.vn/?docid=211508&pageid=27160" target="_blank" rel="noopener noreferrer">Đối chiếu bản công bố ↗</a></small>
 </section>
}
function Check({r}:{r:Audit}){
 const [query,setQuery]=useState(""),[max,setMax]=useState(25),[err,setErr]=useState("");
 const issues=r.issues.filter(row=>row.join(" ").toLowerCase().includes(query.trim().toLowerCase()));
 const header=["Phụ lục","STT gốc","Mã","Cần kiểm tra","Tên gốc","Tên Qarica","Chương gốc","Chương Qarica"];
 async function download(){
 try{
 const {createFile}=await import("@/lib/technique-directory-export");
 const file=createFile([header,...issues],"TT23",false);
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([new Uint8Array(file)]));a.download="TT23_PL"+r.app+"_kiem_tra.xlsx";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 }catch{setErr("Không tạo được tệp Excel.")}
 }
 return <details style={{padding:"12px 0",borderTop:"1px solid #cbd5e1"}}>
 <summary style={{cursor:"pointer"}}><b>PL{r.app} · {fmt(r.actual)} / {fmt(r.expected)} dòng</b> · Khớp {fmt(r.matched)} mã ({(100*r.matched/r.expected).toLocaleString("vi-VN",{maximumFractionDigits:3})}%) · <strong style={{color:r.issues.length?"#965014":"#00685b"}}>{r.issues.length?fmt(r.issues.length)+" dòng cần rà soát":"Khớp mã, tên và chương"}</strong></summary>
 <p>Thiếu {r.missing} · Ngoài bảng {r.extra} · Trùng {r.duplicates} · Khác tên {r.nameDiff} · Khác chương {r.chapterDiff} · Nguồn trống tên {r.empty}</p>
 <details><summary style={{cursor:"pointer"}}>Xem số lượng theo chương</summary>
 <div className="table-wrap" style={{maxHeight:360,overflow:"auto"}}><table><thead><tr><th>Chương</th><th>Gốc</th><th>Qarica</th><th>Chênh lệch</th><th>Dòng cần xem</th></tr></thead><tbody>{r.chapters.map(c=><tr key={c.key}><td>{c.title}</td><td>{c.expected}</td><td>{c.actual}</td><td>{c.actual-c.expected}</td><td>{c.bad}</td></tr>)}</tbody></table></div></details>
 {r.issues.length>0&&<><div style={{display:"flex",gap:10,marginBlock:10,flexWrap:"wrap"}}><input aria-label="Lọc dòng cần kiểm tra" value={query} placeholder="Tìm mã, tên, chương, lý do…" onChange={e=>{setQuery(e.target.value);setMax(25)}}/><button className="button secondary small" disabled={!issues.length} onClick={download}>Tải Excel · {issues.length} dòng</button>{err}</div>
 <div className="table-wrap" style={{maxHeight:390,overflow:"auto"}}><table style={{minWidth:1000}}><thead><tr>{header.slice(1).map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{issues.slice(0,max).map((row,i)=><tr key={i}>{row.slice(1).map((s,j)=><td key={j} style={{minWidth:j===3||j===4?220:70}}>{s||"—"}</td>)}</tr>)}</tbody></table></div>
 {max<issues.length&&<button onClick={()=>setMax(max+25)}>Xem thêm 25 dòng</button>}</>}
 </details>
}