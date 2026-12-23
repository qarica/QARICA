export type Original=[string,string,string,number];
type Entry=[string,string,string|null];
const norm=(s:string|null)=>String(s||"").normalize("NFC").trim().replace(/\s+/g," ");
const chapter=(s:string|null)=>norm(s).match(/^0*(\d+)\./)?.[1]||"?";
const zero=(k:string)=>k.includes(".")?k.replace(/0+$/,""):k;
export function audit(app:number,source:Original[],live:Entry[]){
 const expected=app===1?19438:9128;
 if(source?.length!==expected||source.some((r,i)=>r[3]!==i+1)||new Set(source.map(r=>r[0])).size!==expected)throw Error("Mốc đối chiếu không đầy đủ");
 const groups=new Map<string,{key:string;title:string;expected:number;actual:number;bad:number}>();
 function group(s:string|null){
 const k=chapter(s);
 if(!groups.has(k))groups.set(k,{key:k,title:norm(s)||"Trống chương",expected:0,actual:0,bad:0});
 return groups.get(k)!;
 }
 const index=new Map<string,Entry>(),dups=new Set<string>(),variants=new Map<string,string[]>();
 const orig=new Set(source.map(r=>r[0]));
 for(const r of source)group(r[2]).expected++;
 for(const row of live){
 const k=row[0];group(row[2]).actual++;
 if(index.has(k))dups.add(k);
 index.set(k,row);
 const z=zero(k);if(!variants.has(z))variants.set(z,[]);variants.get(z)!.push(k);
 }
 let matched=0,missing=0,extra=0,nameDiff=0,chapterDiff=0,empty=0;
 const issues:string[][]=[];
 for(const [k,name,ch,no] of source){
 const r=index.get(k),notes:string[]=[];
 if(!r){
 missing++;notes.push("Thiếu mã");
 const near=variants.get(zero(k));
 if(near?.length)notes.push("Kiểm tra số 0 cuối với "+near.join(", "));
 }else{
 matched++;
 if(dups.has(k))notes.push("Trùng mã");
 if(!name){notes.push("Nguồn trống tên");empty++}
 else if(norm(name)!==norm(r[1])){notes.push("Khác tên");nameDiff++}
 if(norm(ch)!==norm(r[2])){notes.push("Khác chương");chapterDiff++}
 }
 if(!ch)notes.push("Nguồn trống chương");
 if(notes.length){
 group(ch).bad++;
 issues.push(["PL"+app,String(no),k,notes.join(" · "),name,r?.[1]||"",ch,r?.[2]||""]);
 }
 }
 for(const [k,r] of index)if(!orig.has(k)){
 extra++;group(r[2]).bad++;
 issues.push(["PL"+app,"",k,dups.has(k)?"Ngoài bảng · Trùng mã":"Ngoài bảng","",r[1],"",r[2]||""]);
 }
 return {app,expected,actual:live.length,matched,missing,extra,duplicates:dups.size,nameDiff,chapterDiff,empty,issues,chapters:[...groups.values()]};
}
export type Audit=ReturnType<typeof audit>;