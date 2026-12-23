import type { Snapshot } from "./technique-net";
export type Live=[string,string,string|null,string|null,string|null,string,string|null,string|null,string|null,boolean|null,boolean,string|null];
const clean=(s:string)=>s.normalize("NFC").trim().replace(/\s+/g," ");
function names(rows:string[][]){
 const map=new Map<string,string>();
 for(const r of rows){const n=clean(r[3]);map.set(n,map.has(n)?"":r[2])}
 return map;
}
export function compareLive(d:Snapshot,live:Live[][]){
 const a=new Map(d.p1.map(r=>[r[2],r]));
 const oldNames=names(live[1].map(r=>["","",r[0],r[1]])),newNames=names(d.p2);
 const convert=new Map<string,string>();
 for(const r of d.p2){const n=clean(r[3]),old=oldNames.get(n);if(old&&newNames.get(n))convert.set(old,r[2])}
 const dest=new Map<string,string[]>();
 for(const [x,y] of d.pairs){if(!dest.has(y))dest.set(y,[]);dest.get(y)!.push(x)}
 const changes:string[][]=[];
 for(const [code,name,,,,,,,links] of live[1]){
 const target=convert.get(code),possible=target?dest.get(target)||[]:[];
 for(const src of (links||"").split(",").map(s=>s.trim()).filter(Boolean)){
 const status=!target?"Chưa ghép":possible.includes(src)?"Có cặp":"Khác cặp";
 const zeros=possible.filter(c=>c!==src&&c.includes(".")&&src.includes(".")&&c.replace(/0+$/,"")===src.replace(/0+$/,""));
 changes.push([status,src,code,name,target||"",possible.join(", "),status==="Khác cặp"?zeros.join(", "):"",a.get(src)?.[3]||""]);
 }}
 const old=new Map(live[0].map(r=>[r[0],r]));
 const pl1=d.p1.map(r=>{
 const row=old.get(r[2]);
 return [!row?"Không có mã":clean(row[1])===clean(r[3])?"Khớp":"Khác tên",r[2],r[3],row?.[1]||"",r[5],r[1],r[4],row?.[5]==="APPROVED"?"Đã duyệt":row?"Chưa duyệt":""];});
 for(const [code,name] of live[0])if(!a.has(code))pl1.push(["Chỉ ở Qarica",code,"",name,"","","",""]);
 return {changes,pl1};
}
export function delta(prev:Snapshot,next:Snapshot){
 return (["p1","p2","pairs"] as const).map(k=>{
 const index=(s:Snapshot)=>new Map(s[k].map(r=>[k==="pairs"?JSON.stringify(r):r[2],JSON.stringify(r.map(clean))]));
 const a=index(prev),b=index(next);
 let add=0,edit=0,removed=0;
 for(const [id,v] of b){if(!a.has(id))add++;else if(v!==a.get(id))edit++}
 for(const id of a.keys())if(!b.has(id))removed++;
 return {name:k==="pairs"?"Cặp ánh xạ":k==="p1"?"PL1":"PL2",add,edit,removed};
 });
}