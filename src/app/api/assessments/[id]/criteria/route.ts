import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { isMissingRpcFunction, rpcErrorMessage } from "@/lib/rpc-compat";

const ACTIONS=new Set(["SAVE_DRAFT","SUBMIT"]);
const SAVE_RPC="qlcl_save_criterion_assessment_v1";
const LEVELED_RPC="qlcl_save_leveled_assessment_v1";
// Lưu có đối chiếu phiếu khoa tự chấm: kết quả khác khoa ghi thì bắt buộc lý do (CSDL kiểm tra, cùng giao dịch).
const REVIEW_RPC="qlcl_save_assessment_with_review_v1";
const intOrNull=(v:unknown)=>v===""||v==null?null:Number.isInteger(Number(v))?Number(v):NaN;

export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){
  const supabase=await createClient();
  const{data:auth}=await supabase.auth.getUser();
  if(!auth.user)return NextResponse.json({error:"Chưa đăng nhập."},{status:401});

  const[{data:canAssess},{data:canManage}]=await Promise.all([
    supabase.rpc("has_permission",{p_permission_code:"criteria.assess"}),
    supabase.rpc("has_permission",{p_permission_code:"criteria.manage"}),
  ]);
  if(!canAssess&&!canManage)return NextResponse.json({error:"Bạn chưa có quyền tự đánh giá tiêu chí."},{status:403});

  const{id:recordId}=await params;
  const body:any=await request.json().catch(()=>({}));
  const action=String(body.action||"").toUpperCase();
  const criterionId=String(body.criterion_id||"").trim();
  const scoreRaw=body.score;
  const score=scoreRaw===""||scoreRaw==null?null:Number(scoreRaw);
  const result=String(body.result||"").trim()||null;
  const note=String(body.summary_comment||"").trim()||null;
  const overrideReason=String(body.override_reason||"").trim()||null;
  const statusFor=(message:string)=>/quyền|đơn vị khác|ngoài phạm vi/i.test(message)?403:/đã đóng|giai đoạn|không áp dụng|không thuộc|đã được rà soát|điểm|trạng thái|khoa tự chấm/i.test(message)?409:400;

  const leveledResult=String(body.leveled_result||"").toUpperCase();
  const isLeveledSave=!!leveledResult;
  if(isLeveledSave){
    const sampleTotal=intOrNull(body.sample_total),samplePass=intOrNull(body.sample_pass);
    if(!ACTIONS.has(action)||!criterionId||!["PASS","FAIL","NA"].includes(leveledResult)||Number.isNaN(sampleTotal)||Number.isNaN(samplePass)){
      return NextResponse.json({error:"Kết quả, cỡ mẫu hoặc thao tác không hợp lệ."},{status:400});
    }
    const adminLv=createAdminClient();
    const reviewed=await adminLv.rpc(REVIEW_RPC,{
      p_assessment_record_id:recordId,p_actor_user_id:auth.user.id,p_criteria_item_id:criterionId,p_action:action,
      p_score:null,p_result:null,p_note:note,p_leveled_result:leveledResult,p_sample_total:sampleTotal,p_sample_pass:samplePass,
      p_risk_frequency:body.risk_frequency?String(body.risk_frequency):null,p_risk_consequence:body.risk_consequence?String(body.risk_consequence):null,
      p_override_reason:overrideReason,
    });
    if(!reviewed.error){
      const rv:any=reviewed.data;
      return NextResponse.json({ok:true,status:rv?.status||(action==="SUBMIT"?"SUBMITTED":"DRAFT"),message:rv?.message,leveled_result:rv?.leveled_result,risk_level:rv?.risk_level,override:!!rv?.override,transaction:"atomic"});
    }
    if(!isMissingRpcFunction(reviewed.error,REVIEW_RPC)){
      const message=rpcErrorMessage(reviewed.error,"Không lưu được đánh giá tiêu chí.");
      return NextResponse.json({error:message},{status:statusFor(message)});
    }
    const{data:lv,error:lvError}=await adminLv.rpc(LEVELED_RPC,{
      p_assessment_record_id:recordId,p_actor_user_id:auth.user.id,p_criteria_item_id:criterionId,p_action:action,
      p_leveled_result:leveledResult,p_sample_total:sampleTotal,p_sample_pass:samplePass,
      p_risk_frequency:body.risk_frequency?String(body.risk_frequency):null,
      p_risk_consequence:body.risk_consequence?String(body.risk_consequence):null,
      p_note:note,
    });
    if(lvError){
      const message=rpcErrorMessage(lvError,"Không lưu được đánh giá tiêu chí.");
      return NextResponse.json({error:message},{status:/quyền|đơn vị khác|ngoài phạm vi/i.test(message)?403:400});
    }
    return NextResponse.json({ok:true,status:lv?.status||(action==="SUBMIT"?"SUBMITTED":"DRAFT"),message:lv?.message,leveled_result:lv?.leveled_result,risk_level:lv?.risk_level,transaction:"atomic"});
  }

  if(!ACTIONS.has(action)||!criterionId||(score==null&&!result)||(score!=null&&!Number.isFinite(score))){
    return NextResponse.json({error:"Thiếu tiêu chí, kết quả đánh giá hoặc thao tác không hợp lệ."},{status:400});
  }

  const admin=createAdminClient();
  const reviewed=await admin.rpc(REVIEW_RPC,{
    p_assessment_record_id:recordId,p_actor_user_id:auth.user.id,p_criteria_item_id:criterionId,p_action:action,
    p_score:score,p_result:result,p_note:note,p_leveled_result:null,p_sample_total:null,p_sample_pass:null,
    p_risk_frequency:null,p_risk_consequence:null,p_override_reason:overrideReason,
  });
  if(!reviewed.error){
    const rv:any=reviewed.data;
    return NextResponse.json({ok:true,status:rv?.status||(action==="SUBMIT"?"SUBMITTED":"DRAFT"),message:rv?.message||(action==="SUBMIT"?"Đã gửi đánh giá tiêu chí.":"Đã lưu nháp tiêu chí."),override:!!rv?.override,transaction:"atomic"});
  }
  if(!isMissingRpcFunction(reviewed.error,REVIEW_RPC)){
    const message=rpcErrorMessage(reviewed.error,"Không lưu được đánh giá tiêu chí.");
    return NextResponse.json({error:message},{status:statusFor(message)});
  }
  // CSDL chưa có REVIEW_RPC (migration chưa áp): giữ đường cũ.
  const{data:tx,error:txError}=await admin.rpc(SAVE_RPC,{
    p_assessment_record_id:recordId,
    p_actor_user_id:auth.user.id,
    p_criteria_item_id:criterionId,
    p_action:action,
    p_score:score,
    p_result:result,
    p_note:note,
  });

  if(txError){
    const message=rpcErrorMessage(txError,"Không lưu được đánh giá tiêu chí.");
    return NextResponse.json(
      {error:message},
      {status:/quyền|đơn vị khác|ngoài phạm vi/i.test(message)?403:/đã đóng|giai đoạn|không áp dụng|không thuộc|đã được rà soát|điểm|trạng thái/i.test(message)?409:400},
    );
  }

  return NextResponse.json({
    ok:true,
    status:tx?.status|| (action==="SUBMIT"?"SUBMITTED":"DRAFT"),
    message:tx?.message|| (action==="SUBMIT"?"Đã gửi đánh giá tiêu chí.":"Đã lưu nháp tiêu chí."),
    transaction:"atomic",
  });
}
