"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { VnDateInput } from "@/components/vn-date-input";
type EditValues = Record<string, string | boolean | null | undefined>;

type Props = {
  recordId: string;
  recordType: "FINDING" | "CAPA" | "RISK" | "IMPROVEMENT_PROPOSAL" | "DIRECTIVE" | "REPORT" | "FMEA";
  people?: { id: string; name: string }[];
  models?: { id: string; name: string }[];
  workflowStatus: string;
  initialValues: EditValues;
};

export function QualityRecordEditClient({ recordId, recordType, workflowStatus, initialValues, people = [], models = [] }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<EditValues>(initialValues);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const title = useMemo(() => recordType === "FINDING" ? "Chỉnh sửa Finding" : recordType === "CAPA" ? "Chỉnh sửa CAPA nháp" : recordType === "IMPROVEMENT_PROPOSAL" ? "Chỉnh sửa đề xuất cải tiến" : recordType === "DIRECTIVE" ? "Chỉnh sửa chỉ đạo / yêu cầu" : recordType === "REPORT" ? "Chỉnh sửa nghĩa vụ báo cáo" : recordType === "FMEA" ? "Chỉnh sửa FMEA / HFMEA nháp" : "Chỉnh sửa Risk Register", [recordType]);
  const set = (key: string, value: string | boolean) => setValues((current) => ({ ...current, [key]: value }));

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/quality-records/${recordId}/content`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, reason: reason.trim() || undefined }),
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(json.error || "Không lưu được thay đổi.");
      setNotice(json.message || "Đã lưu thay đổi.");
      setOpen(false);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không lưu được thay đổi.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="panel qre-panel">
    <style>{`
      .qre-panel{overflow:hidden}.qre-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:16px 18px}.qre-head h3{margin:0;font-size:15px}.qre-head p{margin:5px 0 0;color:#64748b;font-size:11px;line-height:1.45}.qre-status{font-size:10px;font-weight:800;color:#0f766e;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:999px;padding:5px 8px;white-space:nowrap}.qre-body{border-top:1px solid #e2e8f0;padding:16px 18px;display:grid;gap:12px}.qre-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.qre-grid .wide{grid-column:1/-1}.qre-grid label{display:grid;gap:5px;font-size:11px;font-weight:750;color:#334155}.qre-grid input,.qre-grid textarea,.qre-grid select{width:100%}.qre-actions{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}.qre-help{font-size:10px;color:#64748b;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:9px 10px}@media(max-width:720px){.qre-grid{grid-template-columns:1fr}.qre-grid .wide{grid-column:auto}}
    `}</style>
    <div className="qre-head"><div><h3>{title}</h3><p>Chỉ sửa dữ liệu nền khi hồ sơ còn ở giai đoạn cho phép. Mỗi lần lưu đều được ghi audit trail.</p></div><span className="qre-status">{workflowStatus}</span></div>
    {notice ? <div className="alert success" style={{margin:"0 18px 14px"}}>{notice}</div> : null}
    {!open ? <div className="qre-body"><div className="qre-help">Nếu nhập sai nội dung nhưng hồ sơ chưa qua gate nghiệp vụ, có thể sửa tại đây thay vì hủy và tạo lại.</div><div className="qre-actions"><button className="button secondary" type="button" onClick={() => { setError(""); setNotice(""); setOpen(true); }}>Sửa nội dung</button></div></div> :
    <form className="qre-body" onSubmit={submit}>
      <div className="qre-grid">
        <label className="wide">Tên hồ sơ *<input value={String(values.title || "")} onChange={e => set("title", e.target.value)} required /></label>
        {recordType === "FINDING" ? <>
          <label>Nguồn / loại phát hiện<input value={String(values.finding_type || "")} onChange={e => set("finding_type", e.target.value)} /></label>
          <label>Mức độ<select value={String(values.severity || "")} onChange={e => set("severity", e.target.value)}><option value="">— Chọn —</option><option value="MINOR">Nhẹ</option><option value="MAJOR">Nghiêm trọng</option><option value="CRITICAL">Tới hạn</option></select></label>
          <label>Thời điểm phát hiện<input type="datetime-local" value={String(values.identified_at || "")} onChange={e => set("identified_at", e.target.value)} /></label>
          <label>Hạn khắc phục<VnDateInput value={String(values.due_date || "")} onChange={e => set("due_date", e.target.value)} /></label>
          <label className="wide">Mô tả phát hiện *<textarea rows={4} value={String(values.description || "")} onChange={e => set("description", e.target.value)} required /></label>
          <label className="wide">Khắc phục tức thời<textarea rows={3} value={String(values.immediate_action || "")} onChange={e => set("immediate_action", e.target.value)} /></label>
        </> : null}
        {recordType === "CAPA" ? <>
          <label>Ưu tiên<select value={String(values.priority || "NORMAL")} onChange={e => set("priority", e.target.value)}><option value="LOW">Thấp</option><option value="NORMAL">Bình thường</option><option value="HIGH">Cao</option><option value="URGENT">Khẩn</option><option value="CRITICAL">Rất khẩn</option></select></label>
          <label>Hạn đánh giá hiệu lực<VnDateInput value={String(values.effectiveness_due_date || "")} onChange={e => set("effectiveness_due_date", e.target.value)} /></label>
          <label className="wide inline-check"><input type="checkbox" checked={Boolean(values.approval_required)} onChange={e => set("approval_required", e.target.checked)} /> Yêu cầu phê duyệt trước triển khai</label>
          <label className="wide">Vấn đề cần CAPA *<textarea rows={4} value={String(values.problem_statement || "")} onChange={e => set("problem_statement", e.target.value)} required /></label>
          <label className="wide">Khắc phục tức thời<textarea rows={3} value={String(values.immediate_correction || "")} onChange={e => set("immediate_correction", e.target.value)} /></label>
        </> : null}
        {recordType === "FMEA" ? <>
          <label>Quy trình<input value={String(values.process_name || "")} onChange={e => set("process_name", e.target.value)} /></label>
          <label>Mô hình chấm điểm<select value={String(values.scoring_model_version_id || "")} onChange={e => set("scoring_model_version_id", e.target.value)}><option value="">— Chưa chọn —</option>{models.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
          <label>Ngày bắt đầu<VnDateInput value={String(values.start_date || "")} onChange={e => set("start_date", e.target.value)} /></label>
          <label>Hạn hoàn thành<VnDateInput value={String(values.target_completion_date || "")} onChange={e => set("target_completion_date", e.target.value)} /></label>
          <label>Người phụ trách<select value={String(values.lead_user_id || "")} onChange={e => set("lead_user_id", e.target.value)}><option value="">— Chưa gán —</option>{people.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
          <label className="wide">Phạm vi<textarea rows={3} value={String(values.scope || "")} onChange={e => set("scope", e.target.value)} /></label>
        </> : null}
        {recordType === "DIRECTIVE" ? <>
          <label>Cơ quan ban hành / nguồn<input value={String(values.source_authority || "")} onChange={e => set("source_authority", e.target.value)} /></label>
          <label>Số, ký hiệu văn bản<input value={String(values.document_number || "")} onChange={e => set("document_number", e.target.value)} /></label>
          <label>Loại văn bản / yêu cầu<input value={String(values.directive_type || "")} onChange={e => set("directive_type", e.target.value)} /></label>
          <label>Người phụ trách<select value={String(values.owner_user_id || "")} onChange={e => set("owner_user_id", e.target.value)}><option value="">— Chưa gán —</option>{people.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
          <label>Ngày ban hành<VnDateInput value={String(values.issued_date || "")} onChange={e => set("issued_date", e.target.value)} /></label>
          <label>Ngày hiệu lực<VnDateInput value={String(values.effective_date || "")} onChange={e => set("effective_date", e.target.value)} /></label>
          <label>Ngày tiếp nhận<VnDateInput value={String(values.received_date || "")} onChange={e => set("received_date", e.target.value)} /></label>
          <label>Hạn thực hiện<VnDateInput value={String(values.implementation_due_date || "")} onChange={e => set("implementation_due_date", e.target.value)} /></label>
          <label>Hạn báo cáo<VnDateInput value={String(values.report_due_date || "")} onChange={e => set("report_due_date", e.target.value)} /></label>
          <label>Mức ưu tiên<select value={String(values.priority || "NORMAL")} onChange={e => set("priority", e.target.value)}><option value="LOW">Thấp</option><option value="NORMAL">Bình thường</option><option value="HIGH">Cao</option><option value="URGENT">Khẩn</option></select></label>
          <label className="wide">Tóm tắt nội dung / phạm vi áp dụng<textarea rows={3} value={String(values.summary || "")} onChange={e => set("summary", e.target.value)} /></label>
          <label className="wide">Nội dung phải thực hiện / sản phẩm<textarea rows={3} value={String(values.requirements || "")} onChange={e => set("requirements", e.target.value)} /></label>
        </> : null}
        {recordType === "REPORT" ? <>
          <label>Loại báo cáo<input value={String(values.report_type || "")} onChange={e => set("report_type", e.target.value)} /></label>
          <label>Kỳ báo cáo<input value={String(values.reporting_period || "")} onChange={e => set("reporting_period", e.target.value)} /></label>
          <label>Từ ngày<VnDateInput value={String(values.reporting_period_start || "")} onChange={e => set("reporting_period_start", e.target.value)} /></label>
          <label>Đến ngày<VnDateInput value={String(values.reporting_period_end || "")} onChange={e => set("reporting_period_end", e.target.value)} /></label>
          <label>Ngày chốt dữ liệu<VnDateInput value={String(values.data_cutoff_date || "")} onChange={e => set("data_cutoff_date", e.target.value)} /></label>
          <label>Hạn nộp<VnDateInput value={String(values.due_date || "")} onChange={e => set("due_date", e.target.value)} /></label>
          <label>Nơi nhận<input value={String(values.recipient_name || "")} onChange={e => set("recipient_name", e.target.value)} /></label>
          <label>Hình thức nộp<input value={String(values.submission_method || "")} onChange={e => set("submission_method", e.target.value)} /></label>
          <label>Người phụ trách chuẩn bị<select value={String(values.preparer_user_id || "")} onChange={e => set("preparer_user_id", e.target.value)}><option value="">— Chưa gán —</option>{people.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
          <label className="wide">Ghi chú<textarea rows={3} value={String(values.notes || "")} onChange={e => set("notes", e.target.value)} /></label>
        </> : null}
        {recordType === "IMPROVEMENT_PROPOSAL" ? <>
          <label>Nguồn vấn đề<input value={String(values.source_type || "")} onChange={e => set("source_type", e.target.value)} /></label>
          <label className="wide">Vấn đề / thực trạng *<textarea rows={4} value={String(values.problem_description || "")} onChange={e => set("problem_description", e.target.value)} required /></label>
          <label className="wide">Lý do cần cải tiến<textarea rows={3} value={String(values.reason_for_improvement || "")} onChange={e => set("reason_for_improvement", e.target.value)} /></label>
          <label className="wide">Dữ liệu nền hiện có<textarea rows={3} value={String(values.existing_data_summary || "")} onChange={e => set("existing_data_summary", e.target.value)} /></label>
          <label className="wide">Phạm vi đề xuất<textarea rows={3} value={String(values.proposed_scope || "")} onChange={e => set("proposed_scope", e.target.value)} /></label>
        </> : null}
        {recordType === "RISK" ? <>
          <label className="wide">Sự kiện rủi ro *<textarea rows={4} value={String(values.risk_event || "")} onChange={e => set("risk_event", e.target.value)} required /></label>
          <label className="wide">Nguyên nhân<textarea rows={3} value={String(values.cause_summary || "")} onChange={e => set("cause_summary", e.target.value)} /></label>
          <label className="wide">Hậu quả tiềm tàng<textarea rows={3} value={String(values.potential_consequence || "")} onChange={e => set("potential_consequence", e.target.value)} /></label>
          <label>Quy trình liên quan<input value={String(values.process_name || "")} onChange={e => set("process_name", e.target.value)} /></label>
          <label>Ngày rà soát tiếp<VnDateInput value={String(values.next_review_date || "")} onChange={e => set("next_review_date", e.target.value)} /></label>
          <label>Tần suất rà soát<input value={String(values.review_frequency || "")} onChange={e => set("review_frequency", e.target.value)} /></label>
        </> : null}
        <label className="wide">Lý do chỉnh sửa<textarea rows={2} value={reason} onChange={e => setReason(e.target.value)} placeholder="Khuyến nghị ghi ngắn gọn lý do thay đổi để dễ truy vết." /></label>
      </div>
      {error ? <div className="alert error">{error}</div> : null}
      <div className="qre-actions"><button type="button" className="button secondary" disabled={busy} onClick={() => setOpen(false)}>Hủy thao tác</button><button className="button primary" disabled={busy}>{busy ? "Đang lưu..." : "Lưu thay đổi"}</button></div>
    </form>}
  </section>;
}
