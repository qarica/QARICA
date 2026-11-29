import { NextResponse } from "next/server";
import { requireApiPermission } from "@/lib/api-auth";
import { parseEstablishment } from "@/lib/department-establishment";
import { createAdminClient } from "@/lib/supabase/admin";

const ORG_ORIGINS = new Set(["ESTABLISHED_2013", "NEW_2018", "PLAN_ONLY_2019"]);

export async function PATCH(request:Request,context:{params:Promise<{id:string}>}){
  const auth=await requireApiPermission("departments.manage");
  if(!auth.ok)return auth.response;

  const {id}=await context.params;
  const body=await request.json();
  const name=String(body.name||"").trim();
  const code=String(body.code||"").trim().toUpperCase();
  if(!name||!code)return NextResponse.json({error:"Tên và mã đơn vị là bắt buộc."},{status:400});
  if(body.parent_department_id===id)return NextResponse.json({error:"Đơn vị không thể là đơn vị cha của chính nó."},{status:400});
  const floorOrder=body.floor_order===""||body.floor_order===null||body.floor_order===undefined?null:Number(body.floor_order);
  if(floorOrder!==null&&!Number.isInteger(floorOrder))return NextResponse.json({error:"Thứ tự tầng phải là số nguyên."},{status:400});
  const areaSqm=body.area_sqm===""||body.area_sqm===null||body.area_sqm===undefined?null:Number(body.area_sqm);
  if(areaSqm!==null&&(!Number.isFinite(areaSqm)||areaSqm<0))return NextResponse.json({error:"Diện tích không hợp lệ."},{status:400});
  const bedCount=body.bed_count===""||body.bed_count===null||body.bed_count===undefined?null:Number(body.bed_count);
  if(bedCount!==null&&(!Number.isInteger(bedCount)||bedCount<0))return NextResponse.json({error:"Số giường không hợp lệ."},{status:400});
  const staffCount=body.staff_count===""||body.staff_count===null||body.staff_count===undefined?null:Number(body.staff_count);
  if(staffCount!==null&&(!Number.isInteger(staffCount)||staffCount<0))return NextResponse.json({error:"Số nhân viên không hợp lệ."},{status:400});
  const orgOrigin=body.org_origin?String(body.org_origin):null;
  if(orgOrigin!==null&&!ORG_ORIGINS.has(orgOrigin))return NextResponse.json({error:"Nguồn gốc đơn vị không hợp lệ."},{status:400});
  const establishment=parseEstablishment(body);
  if("error" in establishment)return NextResponse.json({error:establishment.error},{status:400});

  const admin=createAdminClient();
  const {data:caller,error:callerError}=await admin
    .from("profiles")
    .select("organization_id,is_active")
    .eq("user_id",auth.user.id)
    .maybeSingle();
  if(callerError||!caller?.organization_id||!caller.is_active){
    return NextResponse.json({error:callerError?.message||"Tài khoản không hợp lệ hoặc chưa gắn tổ chức."},{status:403});
  }

  const {data:department,error:departmentError}=await admin
    .from("departments")
    .select("id,organization_id,code,name,short_name,department_type,parent_department_id,is_active,establishment_decision_no,establishment_decision_date,establishment_issuer,establishment_note")
    .eq("id",id)
    .eq("organization_id",caller.organization_id)
    .maybeSingle();
  if(departmentError)return NextResponse.json({error:departmentError.message},{status:400});
  if(!department)return NextResponse.json({error:"Không tìm thấy đơn vị trong tổ chức hiện tại."},{status:404});

  const parentDepartmentId=body.parent_department_id?String(body.parent_department_id):null;
  if(parentDepartmentId){
    const {data:parent,error:parentError}=await admin
      .from("departments")
      .select("id,organization_id,is_active")
      .eq("id",parentDepartmentId)
      .eq("organization_id",caller.organization_id)
      .maybeSingle();
    if(parentError)return NextResponse.json({error:parentError.message},{status:400});
    if(!parent||!parent.is_active)return NextResponse.json({error:"Đơn vị cha không hợp lệ, đã ngưng hoặc ngoài tổ chức hiện tại."},{status:400});
  }

  const nextIsActiveRequested=body.is_active!==false;
  if(department.is_active&&!nextIsActiveRequested&&!body.force_deactivate){
    const [{count:staffCount},{count:roleCount},{count:emrCount},{count:procurementCount}]=await Promise.all([
      admin.from("profiles").select("user_id",{count:"exact",head:true}).eq("primary_department_id",id).eq("is_active",true),
      admin.from("department_user_roles").select("id",{count:"exact",head:true}).eq("department_id",id).eq("is_active",true),
      admin.from("emr_rollout_items").select("id",{count:"exact",head:true}).eq("owner_department_id",id),
      admin.from("procurement_requests").select("id",{count:"exact",head:true}).eq("department_id",id).not("status","eq","NOTIFIED"),
    ]);
    const totalReferences=(staffCount||0)+(roleCount||0)+(emrCount||0)+(procurementCount||0);
    if(totalReferences>0){
      return NextResponse.json({
        error:`Đơn vị này còn ít nhất ${totalReferences} tham chiếu đang hoạt động (${staffCount||0} nhân sự, ${roleCount||0} vai trò Trưởng/Mạng lưới QLCL, ${emrCount||0} hạng mục EMR, ${procurementCount||0} đề xuất mua sắm chưa xử lý xong). Xác nhận lại nếu vẫn muốn ngưng hoạt động.`,
        requires_confirmation:true,
        reference_counts:{staff:staffCount||0,roles:roleCount||0,emr_items:emrCount||0,procurement_requests:procurementCount||0},
      },{status:409});
    }
  }

  const {data:updated,error}=await admin
    .from("departments")
    .update({
      code,
      name,
      short_name:body.short_name||null,
      department_type:body.department_type||null,
      parent_department_id:parentDepartmentId,
      is_active:body.is_active!==false,
      floor_order:floorOrder,
      floor_label:body.floor_label?String(body.floor_label).trim()||null:null,
      room_label:body.room_label?String(body.room_label).trim()||null:null,
      area_sqm:areaSqm,
      bed_count:bedCount,
      staff_count:staffCount,
      org_origin:orgOrigin,
      org_summary:body.org_summary?String(body.org_summary).trim()||null:null,
      ...establishment.value,
      updated_at:new Date().toISOString(),
    })
    .eq("id",id)
    .eq("organization_id",caller.organization_id)
    .select("id")
    .maybeSingle();

  if(error)return NextResponse.json({error:error.code==="23505"?"Mã đơn vị đã tồn tại.":error.message},{status:400});
  if(!updated)return NextResponse.json({error:"Đơn vị đã thay đổi hoặc không còn thuộc tổ chức hiện tại."},{status:409});

  const {error:auditError}=await admin.from("audit_logs").insert({
    actor_user_id:auth.user.id,
    table_name:"departments",
    row_id:id,
    action_type:department.is_active&&!nextIsActiveRequested?"DEPARTMENT_DEACTIVATE":"DEPARTMENT_UPDATE",
    old_value:{code:department.code,name:department.name,short_name:department.short_name,department_type:department.department_type,parent_department_id:department.parent_department_id,is_active:department.is_active,establishment_decision_no:department.establishment_decision_no,establishment_decision_date:department.establishment_decision_date,establishment_issuer:department.establishment_issuer,establishment_note:department.establishment_note},
    new_value:{code,name,short_name:body.short_name||null,department_type:body.department_type||null,parent_department_id:parentDepartmentId,is_active:nextIsActiveRequested,...establishment.value},
    reason:"Cập nhật khoa/phòng.",
    request_meta:{source:"qlcl-ui"},
  });
  if(auditError)return NextResponse.json({error:`Đã cập nhật nhưng không ghi được audit trail: ${auditError.message}`},{status:500});
  return NextResponse.json({ok:true});
}
