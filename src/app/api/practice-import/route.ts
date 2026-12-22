import { NextResponse } from "next/server";
import { callerOrganizationId, requireApiPermission } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { validatePracticeRows, validateUnifiedPracticeRows } from "@/lib/practice-import";

export async function POST(request:Request){
  if(Number(request.headers.get("content-length")??0)>5*1024*1024)return NextResponse.json({error:"Dữ liệu import quá lớn."},{status:413});
  const body=await request.json().catch(()=>null);
  if(!body||(!["credentials","registrations","unified"].includes(body.kind))||!["preview","commit"].includes(body.mode))return NextResponse.json({error:"Yêu cầu import không hợp lệ."},{status:400});
  const kind=body.kind as "registrations"|"credentials"|"unified";
  const auth=kind==="registrations"?await requireApiPermission("physician_license.manage"):await requireApiPermission("practitioner_credentials.manage");
  if(!auth.ok)return auth.response;
  if(kind==="unified"){const regAuth=await requireApiPermission("physician_license.manage");if(!regAuth.ok)return regAuth.response;}
  const admin=createAdminClient();
  const {organizationId,error:callerError}=await callerOrganizationId(admin,auth.user.id);
  if(callerError||!organizationId)return NextResponse.json({error:"Không xác định được tổ chức."},{status:400});
  if(!Array.isArray(body.rows)||body.rows.length<1||body.rows.length>500)return NextResponse.json({error:"Cần 1–500 dòng."},{status:400});
  const table=kind==="registrations"?"physician_license_registrations":"practitioner_credentials";
  // Phân trang đầy đủ để không bỏ sót bản ghi trùng ngoài giới hạn mặc định của Supabase.
  async function allRows(tableName:string,columns:string,active=false){
    const all:Record<string,unknown>[]=[];
    for(let from=0;;from+=500){
      let q=admin.from(tableName).select(columns).eq("organization_id",organizationId).order("id").range(from,from+499);
      if(active)q=q.eq("is_active",true);
      const {data,error}=await q;
      if(error)throw new Error("Không đọc được danh mục để đối chiếu.");
      all.push(...((data??[]) as unknown as Record<string,unknown>[]));
      if((data?.length??0)<500)return all;
    }
  }
  try{
    if(kind==="unified"){
      const [depts,credentials,registrations]=await Promise.all([
        allRows("departments","id,name",true),
        allRows("practitioner_credentials","id,full_name,department_id,date_of_birth,license_number,national_id"),
        allRows("physician_license_registrations","id,credential_id,department_id,physician_name,physician_code,effective_date")
      ]);
      const {preview,bundles}=validateUnifiedPracticeRows(body.rows,depts.map(d=>({id:String(d.id),name:String(d.name)})),credentials,registrations);
      if(body.mode==="preview")return NextResponse.json({ok:true,preview,count:bundles.length});
      if(preview.some(r=>r.status==="error"))return NextResponse.json({error:"Có dòng lỗi. Chưa ghi dữ liệu.",preview},{status:400});
      if(!bundles.length)return NextResponse.json({ok:true,count:0,preview});
      const {error}=await admin.rpc("save_practice_bundles",{p_org:organizationId,p_actor:auth.user.id,p_rows:bundles});
      if(error)return NextResponse.json({error:"Không lưu được lô hợp nhất (chưa ghi dữ liệu). Kiểm tra trùng và chọn lại file.",preview},{status:400});
      return NextResponse.json({ok:true,count:bundles.length,preview});
    }
    const [depts,existing,credentials]=await Promise.all([
      allRows("departments","id,name",true),
      allRows(table,kind==="registrations"?"id,department_id,physician_name,physician_code,effective_date":"id,full_name,date_of_birth,license_number,national_id"),
      kind==="registrations"?allRows("practitioner_credentials","id,full_name,license_number"):Promise.resolve([]),
    ]);
    const {preview,inserts}=validatePracticeRows(kind,body.rows,depts.map(d=>({id:String(d.id),name:String(d.name)})),existing,credentials);
    const invalid=preview.some(r=>r.status==="error");
    if(body.mode==="preview")return NextResponse.json({ok:true,preview,count:inserts.length});
    if(invalid)return NextResponse.json({error:"Có dòng lỗi. Chưa ghi bất kỳ dòng nào.",preview},{status:400});
    if(!inserts.length)return NextResponse.json({ok:true,count:0,preview,registrations:[]});
    // Một INSERT cho cả lô, không update/upsert. Preview không ghi dữ liệu; commit luôn kiểm tra lại.
    const payload=inserts.map(r=>({...r,organization_id:organizationId,created_by:auth.user.id,...(kind==="credentials"?{updated_by:auth.user.id}:{})}));
    const selection=kind==="registrations"?"id,department_id,physician_name,physician_code,role_type,case_type,effective_date,deadline,status,notes,credential_id":"id";
    const {data,error}=await admin.from(table).insert(payload).select(selection);
    if(error)return NextResponse.json({error:"Không lưu được lô import. Không có bản ghi nào được ghi từ lô lỗi."},{status:400});
    let auditWarning=false;
    if(kind==="credentials"&&data?.length){
      const {error:auditError}=await admin.from("audit_logs").insert(data.map(r=>({actor_user_id:auth.user.id,table_name:table,row_id:(r as unknown as {id:string}).id,action_type:"PRACTITIONER_CREDENTIAL_CREATE",new_value:{id:(r as unknown as {id:string}).id},reason:"Import hồ sơ năng lực hành nghề từ Excel.",request_meta:{source:"qlcl-excel-import"}})));
      auditWarning=!!auditError;
    }
    return NextResponse.json({ok:true,count:data?.length??0,preview,registrations:kind==="registrations"?data:[],auditWarning});
  }catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Không kiểm tra được dữ liệu."},{status:400});}
}
