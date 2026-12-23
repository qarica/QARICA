"use client";
import {useEffect,useState} from "react";
import {resolver,hostLabel} from "@/lib/technique-decisions";
import Link from "next/link";
type Row=[number,string,string,string];
type Data={links?:Row[];docs?:string[][]};
type Hit={row:Row;rank:number};
const foldName=(s:string)=>s.normalize("NFC").replace(/\s+/g," ").trim();
const baseCode=(s:string)=>s.toUpperCase().trim().replace(/^((?:BS_)?[^_]+)_.+$/,"$1");
const plCode=(s:string)=>{
 const m=s.trim().toUpperCase().match(/^(BS_)?(\d+)\.(\d+)([A-Z]?)(?:\.|_|$)/);
 return m?(m[1]||"")+Number(m[2])+"."+Number(m[3])+m[4]:"";
};
const split=(s:string)=>s.toUpperCase().split(/[,;\s]+/).filter(Boolean);
function indexData(data:Data){
 const map=new Map<string,Row[]>();
 const add=(key:string,row:Row)=>{if(key.length>2){if(!map.has(key))map.set(key,[]);map.get(key)!.push(row)}};
 for(const row of data.links||[]){
 const code=row[1].toUpperCase().trim();
 add("c:"+code,row);add("b:"+baseCode(code),row);add("p:"+plCode(code),row);add("n:"+foldName(row[2]),row);
 }
 function find(name:string,codes:string,pl1:string){
 const hits=new Map<string,Hit>();
 const title=foldName(name);
 function take(key:string,rank:number){
 for(const row of map.get(key)||[]){
 const r=rank===0&&foldName(row[2])!==title?1:rank;
 const prior=hits.get(row[3]);
 if(!prior||prior.rank>r)hits.set(row[3],{rank:r,row});
 }}
 const keys=split(pl1).map(plCode).filter(Boolean);
 for(const c of split(codes)){take("c:"+c,0);take("b:"+baseCode(c),3)}
 for(const k of keys)take("p:"+k,4);
 for(const row of map.get("n:"+title)||[]){
 const k=plCode(row[1]);
 if(k&&keys.length&&!keys.includes(k))continue;
 const rank=k&&keys.includes(k)?2:5;
 if((hits.get(row[3])?.rank??9)>rank)hits.set(row[3],{row,rank});
 }
 return Array.from(hits.values()).sort((a,b)=>a.rank-b.rank);
 }
 return {find,resolve:resolver(data.docs||[])};
}
type Index=ReturnType<typeof indexData>|null|false;
export function useDecisionIndex(){
 const [index,setIndex]=useState<Index>(null);
 useEffect(()=>{
 const controller=new AbortController();
 fetch("/api/technique-catalog/qtkt",{cache:"no-store",signal:controller.signal}).then(async r=>{
 if(!r.ok)throw Error();
 const body=await r.json();
 if(!controller.signal.aborted)setIndex(indexData(body));
 }).catch(()=>{if(!controller.signal.aborted)setIndex(false)});
 return ()=>controller.abort();
 },[]);
 return index;
}
const reasons=["Khớp mã và tên","Khớp mã, khác tên","Khớp PL1 và tên","Gợi ý theo mã bỏ hậu tố","Gợi ý theo PL1","Gợi ý theo tên"];
export function DecisionCell({index,name,codes,pl1}:{index:Index;name:string;codes:string;pl1:string}){
 if(!index)return <td>{index===false?"Lỗi tải QĐ":"…"}</td>;
 const hits=index.find(name,codes,pl1);
 if(!hits.length)return <td><small>Chưa có căn cứ</small></td>;
 const top=hits[0],main=index.resolve(top.row[3]);
 const labels=new Set(hits.map(h=>index.resolve(h.row[3]).label));
 return <td className="dvkt-qd">
 <details key={name+codes+pl1}>
 <summary><strong>{main.label}</strong>{labels.size>1?" +"+(labels.size-1):""}
 <span>{labels.size>1?"Nhiều căn cứ · kiểm tra":main.partial||main.retired||!main.options.length?main.note:reasons[top.rank]}</span>
 </summary>
 <div className="dvkt-qd-content">
 {hits.map(({row,rank})=>{
 const info=index.resolve(row[3]);
 return <section key={row[3]}>
 <b>{info.note}</b>{info.partial && <div>QĐ cần đối chiếu theo phạm vi thay thế</div>}
 {info.options.map(doc=><div key={doc[0]+doc[1]}>
 <a href={doc[5]} target="_blank" rel="noopener noreferrer">{doc[0]}/QĐ-BYT · {doc[1]} · {hostLabel(doc[5])} ↗</a>
 <div>{doc[2]} · {doc[3]}</div></div>)}
 <small>{reasons[rank]} · {row[1]||"Thiếu mã"} · Dòng {row[0]}</small>
 <div>{row[2]}</div>
 <details><summary>Xem dữ liệu gốc</summary>{row[3]}</details>
 </section>})}
 <Link href={{pathname:"/technique-catalog/qtkt",query:{name,codes,pl1}}} target="_blank" rel="noopener noreferrer">Đối chiếu trong thư viện ↗</Link>
 </div></details></td>
}