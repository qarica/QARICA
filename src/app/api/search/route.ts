import { NextResponse } from "next/server";
import { callerOrganizationId, requireApiContext } from "@/lib/api-auth";
import { canViewRecordType } from "@/lib/record-view-permissions";
import { createAdminClient } from "@/lib/supabase/admin";
import { routeForRecord } from "@/lib/record-route";
import { hasPermission } from "@/lib/auth";
import guidelineLibrary from "@/data/byt-guideline-library.json";
import { DOC_STATUS_LABEL, searchDocs, searchGroups, type GuidelineLibrary } from "@/lib/byt-guideline-library";
const RECORD_TYPE_LABELS:Record<string,string>={INCIDENT:"Sự cố y khoa",CAPA:"CAPA",FINDING:"Điểm chưa đạt",RISK:"Rủi ro",FMEA:"FMEA",AUDIT:"Đánh giá nội bộ",ASSESSMENT:"Tự đánh giá",INSPECTION:"Tiếp đoàn",ACTION:"Việc khắc phục",IMPROVEMENT_PROJECT:"Đề án cải tiến",IMPROVEMENT_PROPOSAL:"Đề xuất cải tiến",FEEDBACK:"Phản ánh",SAFETY_ALERT:"Bài học/Cảnh báo"};
const KNOWLEDGE_TYPE_LABELS:Record<string,string>={NOTE:"Knowledge · Ghi chú",JOURNAL:"Knowledge · Nhật ký",DECISION:"Knowledge · Quyết định",LESSON:"Knowledge · Bài học",REFERENCE:"Knowledge · Tham khảo"};
export async function GET(request:Request){const auth=await requireApiContext();if(!auth.ok)return auth.response;const{searchParams}=new URL(request.url);const q=(searchParams.get("q")||"").trim();if(q.length<2)return NextResponse.json({ok:true,results:[]});
 const admin=createAdminClient();const{organizationId,error:callerError}=await callerOrganizationId(admin,auth.user.id);if(callerError)return NextResponse.json({error:callerError.message},{status:400});
 let recordRows:any[]=[];if(organizationId){const BACKSLASH = String.fromCharCode(92);
    const ilikeEscaped = q.replace(/[\%_]/g, (m) => BACKSLASH + m);
    const orQuoted = (value: string) => '"' + value.split(BACKSLASH).join(BACKSLASH + BACKSLASH).replace(/"/g, BACKSLASH + '"') + '"';
    const pattern = orQuoted("%" + ilikeEscaped + "%");
 const{data,error}=await admin.from("records").select("id,record_type,record_code,title").eq("organization_id",organizationId).or("title.ilike."+pattern+",record_code.ilike."+pattern).order("created_at",{ascending:false}).limit(8);if(error)return NextResponse.json({error:error.message},{status:400});recordRows=data??[];}
 const{data:knowledgeRows,error:knowledgeError}=await auth.supabase.from("knowledge_notes").select("id,note_type,visibility,title,content").eq("status","ACTIVE").textSearch("search_document",q,{type:"websearch",config:"simple"}).order("created_at",{ascending:false}).limit(8);if(knowledgeError)return NextResponse.json({error:knowledgeError.message},{status:400});
 // Chỉ trả loại hồ sơ mà người dùng có quyền xem riêng (cùng bảng phân quyền với Trợ lý QLCL / Hồ sơ đã hủy).
 const recordResults=recordRows.filter((r:any)=>canViewRecordType(auth.context.user,r.record_type)).map((r:any)=>({id:r.id,kind:"RECORD",label:RECORD_TYPE_LABELS[r.record_type]||r.record_type,title:r.title,code:r.record_code,href:routeForRecord(r.record_type,r.id)}));
 const knowledgeResults=(knowledgeRows??[]).map((n:any)=>({id:"knowledge:"+n.id,kind:"KNOWLEDGE",label:KNOWLEDGE_TYPE_LABELS[n.note_type]||"Knowledge",title:n.title,code:n.visibility==="PRIVATE"?"Riêng tư":n.visibility==="TEAM"?"Cùng tổ chức":"Theo hồ sơ",href:"/me#knowledge-journal"}));
 // Phác đồ Bộ Y tế (tab Phác đồ BYT): theo tên bệnh, mã ICD, số văn bản, mã quy tắc; chỉ cho người xem được Rà soát chi phí BHYT.
 let guidelineResults:any[]=[];
 if(hasPermission(auth.context.user,"bhyt_review.view")){const lib=guidelineLibrary as unknown as GuidelineLibrary;
  const docHits=/\d{2,5}/.test(q)?searchDocs(lib.docs,q).slice(0,3).map((d)=>({id:"bytdoc:"+d.no,kind:"GUIDELINE",label:"Phác đồ BYT · Văn bản",title:`${d.no}${d.title?": "+d.title:""}`,code:d.status==="in_force"?DOC_STATUS_LABEL[d.status]:`${DOC_STATUS_LABEL[d.status]}${d.replacedBy?", thay bằng "+d.replacedBy:""}`,href:"/bhyt-review?tab=guidelines&q="+encodeURIComponent(d.no)})):[];
  const groupHits=searchGroups(lib,q).slice(0,4).map((g)=>({id:"bytgroup:"+g.id,kind:"GUIDELINE",label:"Phác đồ BYT · Bệnh",title:g.name,code:g.current.slice(0,120),href:"/bhyt-review?tab=guidelines&q="+encodeURIComponent(g.name)}));
  guidelineResults=[...docHits,...groupHits].slice(0,5);}
 return NextResponse.json({ok:true,results:[...guidelineResults,...recordResults,...knowledgeResults].slice(0,12)});}
