// Match both the date and the number. A replacement of a volume does not prove a per-service match.
const dates:Record<string,string>={"373":"05/02/2026","374":"05/02/2026","375":"05/02/2026","426":"11/02/2026","486":"13/02/2026","622":"11/03/2026","623":"11/03/2026","915":"08/04/2026","916":"08/04/2026","1007":"14/04/2026","1008":"14/04/2026","1034":"16/04/2026","1035":"16/04/2026","1186":"28/04/2026","1187":"28/04/2026","1269":"06/05/2026","1270":"06/05/2026","1271":"06/05/2026","1296":"08/05/2026","1396":"15/05/2026","1585":"03/06/2026","1586":"03/06/2026","1920":"26/06/2026","1921":"26/06/2026","1986":"01/07/2026","2149":"15/07/2026","2480":"04/08/2026","2481":"04/08/2026","2482":"04/08/2026","2483":"04/08/2026","2506":"06/08/2026","2507":"06/08/2026","2531":"08/08/2025","2532":"08/08/2025","2598":"18/08/2025","2633":"19/08/2025","2643":"20/08/2025","2644":"20/08/2025","2645":"20/08/2025","2646":"20/08/2025","2678":"22/08/2025","2679":"22/08/2025","2775":"29/08/2025","2776":"29/08/2025","2980":"22/09/2026","2981":"22/09/2026","2982":"22/09/2026","2983":"22/09/2026","3073":"02/10/2026","3074":"02/10/2026","3123":"02/10/2025","3142":"08/10/2026","3247":"15/10/2025","3286":"17/10/2025","3287":"17/10/2025","3365":"29/10/2025","3375":"29/10/2025","3376":"29/10/2025","3517":"12/11/2025","3518":"12/11/2025","3519":"12/11/2025","3553":"14/11/2025","3554":"14/11/2025","3555":"14/11/2025","3632":"24/11/2025","3633":"24/11/2025","3634":"24/11/2025","3635":"24/11/2025","3639":"25/11/2025","3675":"28/11/2025","3676":"28/11/2025","3771":"08/12/2025","3772":"08/12/2025"};
const full:Record<string,string>={
 "20140103_25":"622 623","20250829_2775":"622","20250829_2776":"623","20260211_426":"1269 1271",
 "20140228_705":"2646","20140605_1981":"3375","20121012_3906":"3517 3519",
 "20140106_54":"3553 3555","20171222_5737":"3553 3555","20190618_2520":"3553 3555","20230928_3665":"3553 3555",
 "20130829_3207":"3634","20200521_2121":"3634","20141003_3983":"3675",
 "20130405_1119":"3771","20181227_7749":"3771","20171025_4790":"1007","20130228_638":"1007",
 "20171221_5731":"1186","20130424_1377":"1296"
};
const partial:Record<string,string>={
 "20140103_26":"2633","20181108_6769":"2633","20130909_3338":"2644 1585","20140530_1904":"3365 1920","20140911_3592":"3365",
 "20140609_2017":"3632","20170720_3336":"3632","20130312_792":"486","20201230_5480":"486",
 "20140821_3154":"2480","20140116_200":"2481","20160818_4485":"2481","20171213_5590":"2481","20220104_11":"2481 2981",
 "20140224_654":"2980","20180607_3449":"3073","20180413_2482":"3365"
};
const aliases:Record<string,string>={"20130103_26":"20140103_26"};
export function phase(status:string){
 if(/hết hiệu lực|được thay thế|đã thay thế|bị bãi bỏ/i.test(status))return "Lịch sử";
 if(/2028/.test(status)&&new Date().getTime()<Date.parse("2028-01-01T00:00:00+07:00"))return "Từ 2028";
 return "Đang dùng";
}
export function hostLabel(url:string){
 try{const h=new URL(url).hostname;return h==="thuvienphapluat.vn"?"Thư Viện Pháp Luật":h}catch{return "Nguồn"}
}
export function historyTerms(id:string,date:string){
 if(dates[id]!==date)return "";
 return Object.entries({...full,...partial}).filter(([,targets])=>targets.split(" ").includes(id)).map(([k])=>k.split("_")[1]+"/QĐ-BYT").join(" ");
}
export function resolver(docs:string[][]){
 const byId=new Map<string,string[][]>();
 const cache=new Map<string,ReturnType<typeof resolve>>();
 for(const d of docs){if(!byId.has(d[0]))byId.set(d[0],[]);byId.get(d[0])!.push(d)}
 function resolve(ref:string){
 // Some source rows drop the slash or write QĐ/BYT (e.g. 20130829_3207QĐ-BYT); accept them.
 const m=ref.trim().match(/^(\d{4})(\d{2})(\d{2})_(\d+)\/?QĐ[-_/]BYT$/i);
 // Old uploads wrote QĐ 26 (Vi sinh) as 2013; the signed decision is dated 03/01/2014.
 const raw=m?m[1]+m[2]+m[3]+"_"+m[4]:"";
 const key=aliases[raw]||raw;
 const date=key?key.slice(6,8)+"/"+key.slice(4,6)+"/"+key.slice(0,4):"";
 const origin=m?byId.get(m[4])?.find(d=>d[1]===date):undefined;
 const retired=Boolean(full[key]||origin&&phase(origin[3])==="Lịch sử");
 const pending=Boolean(origin&&phase(origin[3])==="Từ 2028");
 const ids=(full[key]||partial[key]||"").split(" ").filter(Boolean);
 const current=ids.flatMap(id=>(byId.get(id)||[]).filter(d=>phase(d[3])==="Đang dùng"&&d[1]===dates[id]));
 const options=ids.length?current:origin&&!retired&&!pending?[origin]:[];
 const label=partial[key]&&m?m[4]+"/QĐ-BYT (trong file)":options.length?options.map(d=>d[0]).join(", ")+"/QĐ-BYT":retired?"Chờ xác minh QĐ mới":pending?"Chưa áp dụng":m?m[4]+"/QĐ-BYT":ref.replace(/^\d{8}_/,"");
 const note=partial[key]?"Thay thế một phần · cần đối chiếu từng kỹ thuật":retired?(options.length>1?"Đối chiếu từng tập":"Văn bản thay thế"):pending?"Chưa đến ngày áp dụng":origin?origin[3]:"Chưa xác minh hiệu lực";
 // What the uploaded file itself cites, and what has happened to that decision since.
 const fileRef=m?"QĐ "+m[4]+"/QĐ-BYT ngày "+date:ref.trim();
 const fileState=partial[key]?"đã bị thay một phần":full[key]?"đã bị thay toàn bộ":retired?"đã hết hiệu lực":pending?"chưa đến ngày áp dụng":origin?origin[3]:"chưa thấy văn bản thay thế";
 return {label,note,options,retired,partial:!!partial[key],date,fileRef,fileState,replaced:!!(full[key]||partial[key]),origin};
 }
 return (ref:string)=>{if(!cache.has(ref))cache.set(ref,resolve(ref));return cache.get(ref)!};
}
// Users look up a service and need only the Ministry decision it rests on: number, date, name and whether it still applies.
export type Basis={text:string;title:string;state:string;tone:"ok"|"warn"|"bad"|"muted";missing:boolean;replaced:boolean};
export function basisOf(info:ReturnType<ReturnType<typeof resolver>>,ref:string):Basis{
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
 if(info.origin)return {text,title,state:info.origin[3],tone:/còn hiệu lực/i.test(info.origin[3])?"ok":/chưa thấy văn bản thay thế/i.test(info.origin[3])?"muted":"warn",missing:false,replaced:false};
 return {text,title,state:"Chưa thấy văn bản thay thế",tone:"muted",missing:false,replaced:false};
}
export const basisTones={ok:"#15803d",warn:"#b45309",bad:"#b91c1c",muted:"var(--muted)"};
