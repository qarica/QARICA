export type Snapshot={p1:string[][];p2:string[][];pairs:string[][]};
export function parseNet(sheets:unknown[][][]){
 const tables=new Map<string,string[][]>();
 const versions=new Set<string>(),dates=new Set<string>();
 for(const rows of sheets){
 const meta=String(rows[2]?.[0]??"");
 const edition=meta.match(/(?:dự thảo|phiên bản)\s*:\s*([^|]+)/i)?.[1].trim();
 const date=meta.match(/Ngày xuất:\s*(\d{2}\/\d{2}\/\d{4})/i)?.[1];
 if(!edition||!date||edition.length>60)throw Error("Thiếu phiên bản hoặc ngày xuất ở dòng 3.");
 versions.add(edition);dates.add(date);
 const h=(rows[4]||[]).map(x=>String(x).trim());
 const app=h[3]==="Mã PL1"?"1":h[3]==="Mã PL2"?"2":"";
 const map=h[5]==="Mã PL"+(app==="1"?"2":"1");
 const key=(map?"m":"p")+app;
 if(!app||(!map&&(h[5]!=="PT/TT"||h[6]!=="Trạng thái"))||tables.has(key))throw Error("Cần đủ 2 danh mục và 2 chiều ánh xạ khác nhau theo mẫu net.kcb.");
 const data:string[][]=[];
 for(let i=5;i<rows.length;i++){
 const r=rows[i];
 if(!r.some(x=>x!=null&&x!==""))continue;
 if(typeof r[3]!=="string"||(map&&typeof r[5]!=="string"))throw Error(key+" dòng "+(i+1)+": mã phải là văn bản để giữ số 0 cuối.");
 const v=Array.from({length:map||app==="2"?6:7},(_,j)=>String(r[j+1]??"").trim());
 if(!v[2]||!v[3]||!v[5])throw Error(key+" dòng "+(i+1)+": thiếu thông tin.");
 data.push(v);
 }
 if(!data.length)throw Error("Có bảng trống.");
 tables.set(key,data);
 }
 if(versions.size!==1||dates.size!==1||tables.size!==4)throw Error("Bốn file phải cùng phiên bản và ngày xuất.");
 const p1=tables.get("p1")!,p2=tables.get("p2")!;
 const a=new Map(p1.map(r=>[r[2],r])),b=new Map(p2.map(r=>[r[2],r]));
 if(a.size!==p1.length||b.size!==p2.length)throw Error("Mã kỹ thuật bị trùng trong danh mục.");
 const pairs:string[][]=[],seen=new Set<string>();
 for(const reverse of [false,true]){
 for(const [ch,chapter,code,name,to,title] of tables.get(reverse?"m2":"m1")!){
 const left=(reverse?b:a).get(code),right=(reverse?a:b).get(to);
 if(!left||!right||ch!==left[0]||chapter!==left[1]||name!==left[3]||title!==right[3])throw Error("Sai mã, chương hoặc tên ở cặp "+code+" → "+to);
 const pair=reverse?[to,code]:[code,to],key=JSON.stringify(pair);
 if(reverse){if(!seen.delete(key))throw Error("Ánh xạ ngược bị trùng hoặc khác tại "+key)}
 else{if(seen.has(key))throw Error("Cặp trùng "+key);seen.add(key);pairs.push(pair)}
 }
 }
 if(seen.size)throw Error("Thiếu "+seen.size+" cặp ánh xạ ngược.");
 return {edition:[...versions][0],exported:[...dates][0],data:{p1,p2,pairs}};
}