import { NextResponse } from "next/server";
import { callerOrganizationId, requireApiPermission } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { isCohort, validateMorbidityRows } from "@/lib/hsba-morbidity";

const fail = (error:string,status=400)=>NextResponse.json({error},{status});
export async function GET(request:Request) {
  const auth=await requireApiPermission("hsba_audit.view"); if(!auth.ok)return auth.response;
  const admin=createAdminClient();
  const {organizationId,error}=await callerOrganizationId(admin,auth.user.id);
  if(error||!organizationId)return fail("Tài khoản chưa gắn tổ chức.",403);
  const id=new URL(request.url).searchParams.get("id");
  let query=admin.from("hsba_morbidity_reports").select(id?"*":"id,cohort,period_label,period_confirmed,notes,source_filename,reported_total,created_at").eq("organization_id",organizationId);
  if(id)query=query.eq("id",id);
  const {data,error:dbError}=await query.order("created_at",{ascending:false}).limit(id?1:200);
  if(dbError)return fail("Không đọc được báo cáo.",500);
  return NextResponse.json({reports:data});
}
export async function POST(request:Request) {
  const auth=await requireApiPermission("hsba_audit.manage"); if(!auth.ok)return auth.response;
  const admin=createAdminClient();
  const {organizationId,error}=await callerOrganizationId(admin,auth.user.id);
  if(error||!organizationId)return fail("Tài khoản chưa gắn tổ chức.",403);
  const raw=await request.text(); if(raw.length>3500000)return fail("Dữ liệu quá lớn.",413);
  let b; try{b=JSON.parse(raw);}catch{return fail("Dữ liệu không hợp lệ.");}
  if(!b||!isCohort(b.cohort))return fail("Phạm vi không hợp lệ.");
  const period=typeof b.period_label==="string"?b.period_label.trim():"";
  const notes=typeof b.notes==="string"?b.notes.trim():"";
  const source=typeof b.source_filename==="string"?b.source_filename.trim():"";
  if(!period||period.length>150||notes.length>2000||!source||source.length>255||typeof b.period_confirmed!=="boolean"||(!b.period_confirmed&&!notes))return fail("Kiểm tra kỳ thống kê, nguồn và ghi chú giới hạn.");
  let rows; try{rows=validateMorbidityRows(b.rows,b.cohort);}catch(e){return fail(e instanceof Error?e.message:"Dữ liệu không hợp lệ.");}
  const total=rows.reduce((s,r)=>s+r.count,0);
  const reported=b.reported_total??null;
  if(!total || (reported!==null&&(b.cohort!=="OUTPATIENT"||!Number.isSafeInteger(reported)||reported<total||reported>1000000000)))return fail("Tổng số ca không hợp lệ.");
  const {data,error:dbError}=await admin.from("hsba_morbidity_reports").insert({organization_id:organizationId,created_by:auth.user.id,cohort:b.cohort,period_label:period,period_confirmed:b.period_confirmed,notes,source_filename:source,reported_total:reported,rows}).select("id").single();
  if(dbError)return fail(dbError.code==="23505"?"Đã có báo cáo phạm vi/kỳ này. Không ghi đè dữ liệu đã nhập.":"Không lưu được báo cáo.",dbError.code==="23505"?409:500);
  return NextResponse.json({id:data.id});
}
