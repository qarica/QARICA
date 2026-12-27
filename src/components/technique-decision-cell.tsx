"use client";
import {guidelineRefsFor} from "@/lib/technique-guideline-refs";
import {useEffect,useState} from "react";
import {resolver,basisOf,basisTones} from "@/lib/technique-decisions";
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
// Show only the Ministry decision the service rests on: number, date, name and whether it still applies.
export function DecisionCell({index,name,codes,pl1}:{index:Index;name:string;codes:string;pl1:string}){
 const guides=guidelineRefsFor(name);
 const guideList=guides.map(g=><div key={g.id} className="dvkt-guide">Phác đồ Bộ Y tế ({g.scope}): {g.text} · <b>{g.doc}</b>, {g.clause}{g.rule&&<> · quy tắc rà soát BHYT {g.rule}</>}</div>);
 if(!index)return <td>{index===false?"Lỗi tải QĐ":"…"}{guideList}</td>;
 const hits=index.find(name,codes,pl1);
 if(!hits.length)return <td><small>Chưa có căn cứ Bộ Y tế</small>{guideList}</td>;
 const best=hits.filter(h=>h.rank===hits[0].rank);
 const seen=new Set<string>();
 const list=best.map(h=>basisOf(index.resolve(h.row[3]),h.row[3])).filter(b=>!seen.has(b.text)&&seen.add(b.text));
 return <td className="dvkt-qd">
 {list.map(b=><div key={b.text} className="dvkt-qd-basis">
 <strong>{b.text}</strong>
 {b.title&&<div>{b.title}</div>}
 <div style={{color:basisTones[b.tone],fontWeight:650}}>{b.state}</div>
 </div>)}
 {guideList}
 </td>
}
