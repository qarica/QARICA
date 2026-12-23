import { techniqueApiContext } from "@/lib/technique-catalog-server";
import {parseNet} from "@/lib/technique-net";
import {gzipSync} from "node:zlib";
import {createHash} from "node:crypto";
import readXlsxFile from "read-excel-file/node";
const table="technique_net_snapshots";
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
export async function GET(req:Request){
 const ctx=await techniqueApiContext("technique_catalog.view");
 if(!ctx.ok)return ctx.response;
 const id=new URL(req.url).searchParams.get("id");
 if(id){
 const {data,error}=await ctx.admin.from(table).select("packed").eq("organization_id",ctx.organizationId).eq("ready",true).eq("id",id).single();
 return error?reply({error:"Không đọc được phiên bản."},404):reply(data);
 }
 const {data,error}=await ctx.admin.from(table).select("id,edition,exported,created_at,pl1,pl2,pairs").eq("organization_id",ctx.organizationId).eq("ready",true).order("created_at",{ascending:false});
 return error?reply({error:"Không đọc được lịch sử."},400):reply(data);
}
export async function POST(req:Request){
 const ctx=await techniqueApiContext("technique_catalog.manage");
 if(!ctx.ok)return ctx.response;
 const form=await req.formData(),files=form.getAll("files");
 if(files.length!==4)return reply({error:"Chọn đủ 4 file Excel."},400);
 const sheets:unknown[][][]=[];
 try{
 for(const file of files){
 if(!(file instanceof File)||!file.name.toLowerCase().endsWith(".xlsx"))throw Error();
 const book=await readXlsxFile(Buffer.from(await file.arrayBuffer())) as unknown as {data:unknown[][]}[];
 if(book.length!==1)throw Error();
 sheets.push(book[0].data);
 }
 }catch{return reply({error:"Cần 4 tệp .xlsx gốc, mỗi tệp có 1 trang tính."},400)}
 try{
 const {edition,exported,data}=parseNet(sheets);
 const packed=gzipSync(JSON.stringify(data)).toString("base64");
 const token=createHash("sha256").update(JSON.stringify([edition,exported,packed])).digest("hex");
 const info={edition,exported,pl1:data.p1.length,pl2:data.p2.length,pairs:data.pairs.length};
 if(!form.has("token"))return reply({...info,packed,token});
 if(token!==form.get("token"))return reply({error:"Nội dung thay đổi. Hãy xem trước lại."},409);
 const {data:added,error}=await ctx.admin.from(table).insert({...info,organization_id:ctx.organizationId,created_by:ctx.user.id,packed}).select("id").single();
 return error?reply({error:error.code==="23505"?"Phiên bản và ngày xuất đã tồn tại.":"Không thể lưu bản tham chiếu."},409):reply(added);
 }catch(e){return reply({error:e instanceof Error?e.message:"Không phân tích được tệp."},400)}
}