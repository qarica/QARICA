import { techniqueApiContext } from "@/lib/technique-catalog-server";
import readXlsxFile from "read-excel-file/node";
import {csvToRows} from "@/lib/xlsx-rows";
const table="technique_qtkt_versions";
const fail=(error:string)=>Response.json({error},{status:400});
export async function GET(){
 const ctx=await techniqueApiContext("technique_catalog.view");
 if(!ctx.ok)return ctx.response;
 const query=()=>ctx.admin.from(table).select("id,kind,label,created_at,size").eq("organization_id",ctx.organizationId).eq("ready",true).order("created_at",{ascending:false});
 const [l,d]=await Promise.all([query().eq("kind","links").limit(30),query().eq("kind","docs").limit(30)]);
 if(l.error||d.error)return fail("Không đọc được lịch sử.");
 const versions=[...l.data,...d.data];
 const {data,error}=await ctx.admin.from(table).select("kind,payload").eq("organization_id",ctx.organizationId).eq("ready",true).in("id",[l.data[0]?.id,d.data[0]?.id].filter(Boolean));
 if(error)return fail("Không tải được dữ liệu.");
 return Response.json({versions,...Object.fromEntries(data.map(r=>[r.kind,r.payload]))},{headers:{"Cache-Control":"private, no-store"}});
}
export async function POST(req:Request){
 const ctx=await techniqueApiContext("technique_catalog.manage");
 if(!ctx.ok)return ctx.response;
 const form=await req.formData(),kind=form.get("kind"),restore=form.get("restore");
 if(kind!=="docs"&&kind!=="links")return fail("Sai loại dữ liệu.");
 const base=()=>ctx.admin.from(table).select("id,label,payload").eq("organization_id",ctx.organizationId).eq("kind",kind).eq("ready",true);
 let label="",payload:(string|number)[][]=[];
 if(typeof restore==="string"){
  const {data}=await base().eq("id",restore).maybeSingle();
  if(!data)return fail("Không tìm thấy phiên bản.");
  label="Khôi phục "+data.label;payload=data.payload;
 }else{
 const file=form.get("file");
 if(!(file instanceof File)||file.size>4000000)return fail("Chọn tệp Excel hoặc CSV dưới 4 MB.");
 label=file.name.slice(0,150);
 try{
 const sheets=label.toLowerCase().endsWith(".csv")?[{sheet:"CSV",data:csvToRows(await file.text(),true)}]:await readXlsxFile(Buffer.from(await file.arrayBuffer())) as unknown as {sheet:string,data:unknown[][]}[];
 const rows=(sheets.find(s=>s.sheet===(kind==="links"?"Tổng hợp":"Văn bản"))||sheets[0]).data;
 const cols=rows[0].map(v=>String(v).trim().toUpperCase());
 const indexes=(kind==="links"?["MA_DICH_VU","TEN_DICH_VU","QUY_TRINH"]:["SO_QD","NGAY","TEN","HIEU_LUC","GHI_CHU","URL","NGUON"]).map(k=>cols.indexOf(k));
 if(indexes.includes(-1))return fail("Thiếu cột. Tải mẫu hiện tại và giữ nguyên tiêu đề.");
 const seen=new Set<string>();
 for(let i=1;i<rows.length;i++){
 const values=indexes.map(j=>{const v=rows[i][j];return v instanceof Date?v.toISOString().slice(0,10).split("-").reverse().join("/"):String(v??"").trim()});
 if(!values.some(Boolean))continue;
 const [code,name,ref]=values;
 if(kind==="links"&&/^chương\s/i.test(name))continue;
 if(!name||!ref)return fail("Thiếu tên hoặc căn cứ ở dòng "+(i+1));
 if(kind==="docs"&&(!code||!values[3]||!/^https:\/\/[^\s]+$/i.test(values[5])))return fail("Kiểm tra số QĐ, hiệu lực và URL HTTPS dòng "+(i+1));
 const key=kind==="links"?JSON.stringify(values):code+"|"+name;
 if(seen.has(key)){if(kind==="docs")return fail("Trùng QĐ dòng "+(i+1));continue}
 seen.add(key);payload.push(kind==="links"?[i+1,...values]:values);
 }
 }catch{return fail("Không đọc được tệp. Kiểm tra định dạng Excel hoặc CSV.")}
 }
 if(!payload.length||Buffer.byteLength(JSON.stringify(payload))>3100000)return fail("Bộ dữ liệu trống hoặc quá lớn.");
 const {data:current,error:err}=await base().order("created_at",{ascending:false}).limit(1).maybeSingle();
 if(err||String(form.get("previous")||"")!==(current?.id||""))return fail("Dữ liệu đã thay đổi. Tải lại trang.");
 if(form.get("mode")!=="commit")return Response.json({count:payload.length,sample:payload.slice(0,3)});
 const {error}=await ctx.admin.from(table).insert({organization_id:ctx.organizationId,created_by:ctx.user.id,kind,label,payload});
 return error?fail("Không lưu được phiên bản."):Response.json({ok:true});
}