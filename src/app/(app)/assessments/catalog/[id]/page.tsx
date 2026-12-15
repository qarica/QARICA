import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CriteriaStructuredViewer } from "@/components/criteria-structured-viewer";
import { SetOverview } from "@/components/set-overview";
import { PRESETS } from "@/lib/criteria-presets-meta";
import { CriteriaSetEditorClient } from "@/components/criteria-set-editor-client";
import { fetchAllPages } from "@/lib/paging";
import { hasAnyPermission, requireUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function CriteriaSetDetailPage({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{edit?:string}>}){
 const {user}=await requireUserContext();if(!hasAnyPermission(user,["criteria.view","criteria.manage"]))redirect("/dashboard?forbidden=1");
 const {id}=await params;const sp=await searchParams;const supabase=await createClient();
 // Bộ tiêu chí, phiên bản và khoa/phòng độc lập nhau → chạy song song.
 const [{data:set,error:setError},{data:versions,error:versionsError},{data:departments,error:departmentsError}]=await Promise.all([
  supabase.from("criteria_sets").select("id,code,name,description,is_active,created_at,updated_at").eq("id",id).maybeSingle(),
  supabase.from("criteria_set_versions").select("id,version_no,status,effective_from,effective_to,published_at,created_at,updated_at").eq("criteria_set_id",id).order("version_no",{ascending:false}),
  supabase.from("departments").select("id,name,short_name").eq("is_active",true).order("name"),
 ]);
 if(setError)return <div className="alert error">Không tải được bộ tiêu chí: {setError.message}</div>;if(!set)notFound();
 const current=(versions??[]).find((v:any)=>v.status==="DRAFT")||(versions??[])[0]||null;
 const COLS="id,criteria_version_id,code,title,description,sequence_no,chapter_code,chapter_name,score_weight,is_core,is_mandatory,max_score,parent_criteria_item_id,item_type,owner_department_id,support_department_ids,is_active,created_at,updated_at,maturity_level,item_no,standard_code,standard_name,part_name,group_name,assessment_method,evidence_hint,update_flag,level_descriptions,is_bonus";
 // PostgREST giới hạn 1.000 dòng/lần → đọc theo trang để không cắt mất tiểu mục (TCCS 2.138 dòng).
 let items:any[]=[];let itemsError:any=null;
 if(current){const r=await fetchAllPages((from,to)=>supabase.from("criteria_items").select(COLS).eq("criteria_version_id",current.id).order("sequence_no",{ascending:true}).order("id",{ascending:true}).range(from,to));items=r.data;itemsError=r.error}
 const structured=items.length>0;
 const preset=PRESETS.find(p=>p.code===set.code);
 const overviewItems=items.map((x:any)=>({itemType:x.item_type||"",parentId:x.parent_criteria_item_id||null,level:x.maturity_level??null,standardCode:x.standard_code||"",chapter:x.chapter_name||(/^([A-Za-z]+\d+)/.exec(x.standard_code||x.code||"")?.[1]??""),part:x.part_name||""}));
 // Trình soạn thảo chỉ nhận danh sách tiêu chí khi thật sự mở (?edit=1 hoặc bản nháp): tránh nhân đôi ~1MB dữ liệu vào HTML.
 const editing=!structured||current?.status==="DRAFT"||sp?.edit==="1";
 const firstError=versionsError||itemsError||departmentsError;
 return <div className="page-stack" style={{maxWidth:1280,margin:"0 auto"}}>
  <section className="panel" style={{padding:20}}><Link className="table-link" href="/assessments/catalog">← Bộ tiêu chí</Link><div className="eyebrow" style={{marginTop:12}}>BỘ TIÊU CHÍ · {set.code||"CHƯA CÓ MÃ"}</div><h1 style={{margin:"5px 0 6px"}}>{set.name}</h1><p className="muted" style={{margin:0}}>{set.description||"Khai báo cấu trúc tiêu chí và tiểu mục của bộ tiêu chí."}</p></section>
  {firstError?<div className="alert error">Không tải được đầy đủ cấu trúc: {firstError.message}</div>:null}
  {structured?<SetOverview items={overviewItems} expected={preset?{parents:preset.parent_count,children:preset.child_count}:null} hasLevels={items.some((x:any)=>x.maturity_level!=null)}/>:null}
  {structured?<CriteriaStructuredViewer items={items as any[]} departments={(departments??[]) as any[]}/>:null}
  {editing?<CriteriaSetEditorClient criteriaSet={set as any} versions={(versions??[]) as any[]} version={current as any} items={(items??[]) as any[]} departments={(departments??[]) as any[]} canManage={user.permissions.includes("criteria.manage")}/>:<EditorPrompt canManage={user.permissions.includes("criteria.manage")} href={`/assessments/catalog/${id}?edit=1`}/>}
 </div>;
}

function EditorPrompt({canManage,href}:{canManage:boolean;href:string}){
 return <section className="panel" style={{padding:16,display:"flex",gap:12,alignItems:"center",justifyContent:"space-between",flexWrap:"wrap"}}>
  <div><strong>Chỉnh sửa bộ tiêu chí</strong><div className="muted" style={{fontSize:13}}>{canManage?"Mở trình soạn thảo để sửa nội dung hoặc tạo bản cập nhật mới (bản đang dùng không bị thay đổi).":"Bạn chỉ có quyền xem bộ tiêu chí này."}</div></div>
  {canManage?<Link className="button secondary" href={href} prefetch={false}>Mở trình soạn thảo</Link>:null}
 </section>;
}
