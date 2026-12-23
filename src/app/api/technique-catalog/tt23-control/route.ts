import {techniqueApiContext} from "@/lib/technique-catalog-server";
import {audit} from "@/lib/tt23-control";
export async function GET(){
 const ctx=await techniqueApiContext("technique_catalog.view");
 if(!ctx.ok)return ctx.response;
 try{
 const result=await Promise.all([1,2].map(async app=>{
 const {data,error}=await ctx.admin.rpc("qarica_tt23_control_v1",{p_app:app,p_original_only:false});
 if(error||!data?.source)throw Error();
 return audit(app,data.source,data.live||[]);
 }));
 return Response.json(result,{headers:{"Cache-Control":"private, no-store"}});
 }catch{return Response.json({error:"Không thể kiểm chứng đầy đủ hai phụ lục."},{status:503})}
}