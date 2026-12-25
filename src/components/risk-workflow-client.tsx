"use client";

import { FormEvent, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { DictationTextarea } from "@/components/dictation-textarea";
import { StatusBadge } from "@/components/status-badge";

import { VnDateInput } from "@/components/vn-date-input";
type AssessmentInfo = {
  assessmentType?: string | null;
  assessmentDate?: string | null;
  severity?: number | null;
  likelihood?: number | null;
  calculatedScore?: number | null;
  calculatedLevel?: string | null;
  rationale?: string | null;
} | null;

type MatrixInfo = {
  id: string;
  name: string;
  versionNo: number;
  severityMax: number;
  likelihoodMax: number;
} | null;

const STATUS_LABEL: Record<string,string> = {
  IDENTIFIED:"Đã nhận diện",
  ASSESSED:"Đã đánh giá",
  TREATMENT_REQUIRED:"Cần xử lý",
  IN_TREATMENT:"Đang xử lý",
  REASSESSMENT:"Chờ đánh giá lại",
  MONITORING:"Theo dõi",
  RISK_ACCEPTED:"Đã chấp nhận rủi ro",
  RETIRED:"Đã ngừng theo dõi",
};

function levelTone(level?: string | null) {
  const value = String(level || "").toUpperCase();
  if (["EXTREME","CRITICAL","VERY_HIGH","HIGH","RED"].includes(value)) return "danger";
  if (["MEDIUM","MODERATE","YELLOW","AMBER"].includes(value)) return "warning";
  if (["LOW","GREEN"].includes(value)) return "success";
  return "info";
}

export function RiskWorkflowClient({
  recordId,
  status,
  canManage,
  actionCount,
  incompleteActionCount,
  evidenceCount,
  latestAssessment,
  matrix,
}: {
  recordId: string;
  status: string;
  canManage: boolean;
  actionCount: number;
  incompleteActionCount: number;
  evidenceCount: number;
  latestAssessment: AssessmentInfo;
  matrix: MatrixInfo;
}) {
  const router = useRouter();const [refreshing, startRefresh] = useTransition();
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  const [severity,setSeverity] = useState(String(latestAssessment?.severity || 1));
  const [likelihood,setLikelihood] = useState(String(latestAssessment?.likelihood || 1));
  const [rationale,setRationale] = useState(latestAssessment?.rationale || "");
  const [evidenceSummary,setEvidenceSummary] = useState("");
  const [acceptDecision,setAcceptDecision] = useState("ACCEPT_WITH_MONITORING");
  const [acceptReason,setAcceptReason] = useState("");
  const [nextReviewDate,setNextReviewDate] = useState("");
  const [retireReason,setRetireReason] = useState("");

  const canAssess = !!matrix && canManage && ["IDENTIFIED","ASSESSED","REASSESSMENT","MONITORING"].includes(status);
  const progress = useMemo(() => {
    const order=["IDENTIFIED","ASSESSED","TREATMENT_REQUIRED","IN_TREATMENT","REASSESSMENT","MONITORING","RISK_ACCEPTED","RETIRED"];
    return Math.max(0, order.indexOf(status));
  },[status]);

  async function command(action:string,payload:Record<string,unknown>={}) {
    if (busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const res = await fetch(`/api/risks/${recordId}/workflow`, {
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({action,...payload}),
      });
      const json = await res.json().catch(()=>({}));
      if(!res.ok) throw new Error(json.error || "Không xử lý được rủi ro.");
      setNotice(json.message || "Đã cập nhật rủi ro.");
      startRefresh(() => router.refresh());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không xử lý được rủi ro.");
    } finally { setBusy(false); }
  }

  function submitAssessment(e:FormEvent) {
    e.preventDefault();
    if(!matrix) { setError("Chưa có ma trận rủi ro đã phát hành."); return; }
    const s=Number(severity), l=Number(likelihood);
    if(!Number.isInteger(s)||s<1||s>matrix.severityMax){setError(`Severity phải từ 1 đến ${matrix.severityMax}.`);return;}
    if(!Number.isInteger(l)||l<1||l>matrix.likelihoodMax){setError(`Likelihood phải từ 1 đến ${matrix.likelihoodMax}.`);return;}
    command("ASSESS",{severity:s,likelihood:l,rationale:rationale.trim(),evidence_summary:evidenceSummary.trim()});
  }

  function submitAcceptance(e:FormEvent) {
    e.preventDefault();
    if(!acceptReason.trim()){setError("Cần nhập lý do quyết định chấp nhận/theo dõi rủi ro.");return;}
    if(acceptDecision==="ACCEPT_WITH_MONITORING"&&!nextReviewDate){setError("Cần chọn ngày rà soát tiếp theo.");return;}
    command("ACCEPT",{decision:acceptDecision,acceptance_reason:acceptReason.trim(),next_review_date:nextReviewDate||null});
  }

  const steps=["Nhận diện","Đánh giá","Xử lý","Đánh giá lại","Theo dõi / chấp nhận"];

  return <section className="panel risk-workflow-panel">
    <style>{`
      .risk-workflow-panel{overflow:hidden}.risk-wf-head{display:flex;justify-content:space-between;gap:14px;align-items:flex-start;padding:18px 19px;border-bottom:1px solid #edf2f3}.risk-wf-head h2{margin:0;font-size:18px}.risk-wf-head p{margin:5px 0 0;color:#64748b;font-size:12px;line-height:1.5}.risk-wf-status{font-size:11px;font-weight:850;padding:6px 10px;border-radius:999px;background:#EEF2FF;color:#172554;white-space:nowrap}.risk-stepper{display:grid;grid-template-columns:repeat(5,1fr);gap:7px;padding:14px 18px;background:#fbfdff;border-bottom:1px solid #eef2f3}.risk-step{display:grid;gap:5px;justify-items:center;text-align:center;color:#94a3b8;font-size:10px;font-weight:800}.risk-step span{display:grid;place-items:center;width:26px;height:26px;border-radius:999px;background:#e8edef;color:#65747a}.risk-step.active{color:#172554}.risk-step.active span{background:#C7D2FE;color:#172554}.risk-gates{display:grid;grid-template-columns:repeat(4,1fr);gap:9px;padding:14px 18px}.risk-gate{border:1px solid #e2e8f0;border-radius:12px;padding:11px 12px;background:#fff;display:grid;gap:3px}.risk-gate strong{font-size:18px}.risk-gate span{font-size:10px;color:#64748b}.risk-body{display:grid;gap:12px;padding:0 18px 18px}.risk-box{padding:14px;border:1px solid #dfe8ea;border-radius:13px;background:#fff}.risk-box h3{font-size:14px;margin:0 0 5px}.risk-box p{font-size:11px;color:#64748b;margin:0 0 12px;line-height:1.5}.risk-form{display:grid;grid-template-columns:1fr 1fr;gap:11px}.risk-form .wide{grid-column:1/-1}.risk-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.risk-alert{margin:0 18px 14px}.risk-current{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:10px;border-radius:11px;background:#f8fafc;margin-bottom:12px}.risk-current div{display:grid;gap:2px}.risk-current span{font-size:9px;color:#64748b;text-transform:uppercase}.risk-current strong{font-size:13px}.risk-matrix-note{font-size:10px;color:#64748b;margin-top:6px}.risk-level{display:inline-flex;width:max-content;padding:4px 8px;border-radius:999px;font-size:10px;font-weight:850}.risk-level.danger{background:#fff0f0;color:#b91c1c}.risk-level.warning{background:#fff7e6;color:#a16207}.risk-level.success{background:#eaf7ef;color:#166534}.risk-level.info{background:#edf5ff;color:#1d4ed8}@media(max-width:760px){.risk-stepper{grid-template-columns:repeat(2,1fr)}.risk-gates,.risk-current{grid-template-columns:1fr 1fr}.risk-form{grid-template-columns:1fr}.risk-form .wide{grid-column:auto}.risk-wf-head{display:grid}.risk-wf-status{width:max-content}.risk-actions .button{width:100%}}
    `}</style>
    <div className="risk-wf-head"><div><h2>Sổ đăng ký rủi ro · Vòng xử lý rủi ro</h2><p>Điểm rủi ro lấy từ ma trận rủi ro đã phát hành; sau xử lý phải đánh giá rủi ro còn lại trước khi chấp nhận hoặc tiếp tục theo dõi.</p></div><StatusBadge status={status} label={STATUS_LABEL[status]||status} /></div>
    <div className="risk-stepper">{steps.map((s,i)=><div className={`risk-step ${progress>=Math.min(i+1,4)||status==="RETIRED"?"active":""}`} key={s}><span>{i+1}</span>{s}</div>)}</div>
    <div className="risk-gates"><div className="risk-gate"><strong>{latestAssessment?.calculatedScore ?? "-"}</strong><span>Điểm rủi ro gần nhất</span></div><div className="risk-gate"><strong>{actionCount}</strong><span>Việc khắc phục xử lý · còn {incompleteActionCount}</span></div><div className="risk-gate"><strong>{evidenceCount}</strong><span>Minh chứng</span></div><div className="risk-gate"><strong>{matrix?`v${matrix.versionNo}`:"-"}</strong><span>Ma trận rủi ro đang dùng</span></div></div>
    {error?<div className="alert error risk-alert">{error}</div>:null}{notice?<div className="alert success risk-alert">{notice}{refreshing?" Đang cập nhật trang...":""}</div>:null}
    <div className="risk-body">
      {latestAssessment?<div className="risk-box"><h3>Đánh giá gần nhất</h3><div className="risk-current"><div><span>Loại</span><strong>{latestAssessment.assessmentType||"-"}</strong></div><div><span>Mức độ nghiêm trọng</span><strong>{latestAssessment.severity??"-"}</strong></div><div><span>Khả năng xảy ra</span><strong>{latestAssessment.likelihood??"-"}</strong></div><div><span>Mức</span><strong className={`risk-level ${levelTone(latestAssessment.calculatedLevel)}`}>{latestAssessment.calculatedLevel||"-"}</strong></div></div></div>:null}

      {canAssess?<form className="risk-box" onSubmit={submitAssessment}><h3>{status==="REASSESSMENT"?"Bước 4 · Đánh giá rủi ro còn lại":"Bước 2 · Đánh giá rủi ro"}</h3><p>{matrix?`Ma trận: ${matrix.name} · v${matrix.versionNo}. Hệ thống tự tìm điểm/mức từ đúng ô Mức độ nghiêm trọng × Khả năng xảy ra.`:"Chưa có Risk Matrix ở trạng thái PUBLISHED; không được tự nhập điểm rủi ro."}</p><div className="risk-form"><label>Mức độ nghiêm trọng (S) *<input type="number" min="1" max={matrix?.severityMax||9} value={severity} onChange={e=>setSeverity(e.target.value)} /></label><label>Khả năng xảy ra (L) *<input type="number" min="1" max={matrix?.likelihoodMax||9} value={likelihood} onChange={e=>setLikelihood(e.target.value)} /></label><label className="wide">Căn cứ / lý do đánh giá<DictationTextarea rows={3} value={rationale} onValueChange={setRationale} disabled={busy||refreshing} placeholder="Tóm tắt cơ sở chấm mức độ và khả năng xảy ra..." /></label><label className="wide">Tóm tắt minh chứng<DictationTextarea rows={3} value={evidenceSummary} onValueChange={setEvidenceSummary} disabled={busy||refreshing} placeholder="Dữ liệu, sự cố, đánh giá nội bộ, chỉ số hoặc bằng chứng liên quan..." /></label></div><div className="risk-matrix-note">Không nhập điểm bằng tay. Điểm và mức rủi ro được lấy từ ma trận đã phát hành.</div><div className="risk-actions"><button className="button primary" disabled={busy||refreshing||!matrix}>{busy?"Đang lưu...":status==="REASSESSMENT"?"Lưu rủi ro còn lại":"Lưu đánh giá"}</button></div></form>:null}

      {status==="ASSESSED"&&canManage?<div className="risk-box"><h3>Bước 3 · Quyết định xử lý</h3><p>Nếu cần giảm/né/chuyển giao/dự phòng, chuyển sang lập việc khắc phục. Nếu mức rủi ro phù hợp để chấp nhận, có thể ghi quyết định chấp nhận kèm lý do và lịch review.</p><div className="risk-actions"><button className="button primary" disabled={busy||refreshing} onClick={()=>command("REQUIRE_TREATMENT")}>Yêu cầu lập việc khắc phục xử lý</button></div></div>:null}

      {status==="TREATMENT_REQUIRED"&&canManage?<div className="risk-box"><h3>Bước 3 · Lập việc khắc phục xử lý</h3><p>Dùng khối “Hành động / nhiệm vụ liên kết” bên dưới để tạo việc khắc phục và chọn loại xử lý Avoid / Reduce / Transfer / Accept / Contingency.</p><div className="risk-actions"><button className="button primary" disabled={busy||refreshing||actionCount<1} onClick={()=>command("START_TREATMENT")}>Bắt đầu triển khai xử lý</button></div></div>:null}

      {status==="IN_TREATMENT"&&canManage?<div className="risk-box"><h3>Bước 3–4 · Hoàn tất xử lý</h3><p>Chỉ chuyển sang đánh giá rủi ro còn lại khi toàn bộ việc khắc phục đang áp dụng đã hoàn tất và có minh chứng.</p><div className="risk-current"><div><span>Việc khắc phục</span><strong>{actionCount}</strong></div><div><span>Chưa xong</span><strong>{incompleteActionCount}</strong></div><div><span>Minh chứng</span><strong>{evidenceCount}</strong></div><div><span>Gate</span><strong>{actionCount>0&&incompleteActionCount===0&&evidenceCount>0?"Đủ":"Chưa đủ"}</strong></div></div><div className="risk-actions"><button className="button primary" disabled={busy||refreshing||actionCount<1||incompleteActionCount>0||evidenceCount<1} onClick={()=>command("REQUEST_REASSESSMENT")}>Chuyển đánh giá rủi ro còn lại</button></div></div>:null}

      {["ASSESSED","MONITORING"].includes(status)&&canManage&&latestAssessment?<form className="risk-box" onSubmit={submitAcceptance}><h3>Bước 5 · Chấp nhận / tiếp tục theo dõi</h3><p>Quyết định phải bám đánh giá gần nhất và được lưu thành một bản ghi acceptance riêng để truy vết.</p><div className="risk-form"><label>Quyết định<select value={acceptDecision} onChange={e=>setAcceptDecision(e.target.value)}><option value="ACCEPT">Chấp nhận</option><option value="ACCEPT_WITH_MONITORING">Chấp nhận có theo dõi</option><option value="NOT_ACCEPTED">Không chấp nhận</option><option value="ESCALATE">Escalate</option></select></label><label>Ngày rà soát tiếp<VnDateInput value={nextReviewDate} onChange={e=>setNextReviewDate(e.target.value)} /></label><label className="wide">Lý do quyết định *<DictationTextarea rows={3} value={acceptReason} onValueChange={setAcceptReason} disabled={busy||refreshing} /></label></div><div className="risk-actions"><button className="button primary" disabled={busy||refreshing}>Lưu quyết định</button></div></form>:null}

      {["RISK_ACCEPTED","MONITORING"].includes(status)&&canManage?<div className="risk-box"><h3>Kết thúc vòng rủi ro</h3><p>Chỉ ngừng theo dõi khi rủi ro không còn cần quản lý trong sổ đăng ký hiện hành. Không xóa hồ sơ; lịch sử đánh giá, việc khắc phục và quyết định chấp nhận vẫn được giữ.</p><div className="risk-form"><label className="wide">Lý do ngừng theo dõi *<DictationTextarea rows={3} value={retireReason} onValueChange={setRetireReason} disabled={busy||refreshing} placeholder="Nêu cơ sở xác nhận rủi ro không còn cần quản lý trong register hiện hành."/></label></div><div className="risk-actions"><button className="button secondary" disabled={busy||refreshing||!retireReason.trim()} onClick={()=>command("RETIRE",{comment:retireReason.trim()})}>Ngừng theo dõi rủi ro</button>{status==="RISK_ACCEPTED"?<button className="button primary" disabled={busy||refreshing} onClick={()=>command("REQUIRE_TREATMENT")}>Mở lại xử lý</button>:null}</div></div>:null}
    </div>
  </section>;
}
