import { techniqueApiContext } from "@/lib/technique-catalog-server";
export async function GET(req:Request){
 const ctx=await techniqueApiContext("technique_catalog.view");
 if(!ctx.ok)return ctx.response;
 const sp=new URL(req.url).searchParams;
 const skip=Number(sp.get("skip")||0);
 if(!Number.isSafeInteger(skip)||skip<0||skip>180000)return Response.json({error:"Sai vị trí"},{status:400});
 const {data,error}=await ctx.admin.rpc("qarica_tt23_directory_v1",{p_org:ctx.organizationId,p_appendix:sp.get("appendix")==="2"?2:1,p_skip:skip});
 if(error||!Array.isArray(data))return Response.json({error:"Không tải được danh mục"},{status:500});
 return Response.json(data,{headers:{"Cache-Control":"private, no-store"}});
}