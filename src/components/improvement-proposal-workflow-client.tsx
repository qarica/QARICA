"use client";
import { VnDateInput } from "@/components/vn-date-input";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { DictationTextarea } from "@/components/dictation-textarea";
import { PRIORITY_CRITERIA, priorityLevel, priorityTotal } from "@/lib/improvement-proposal";

const LABEL: Record<string, string> = { DRAFT: "Nháp", RETURNED: "Cần bổ sung", SUBMITTED: "Chờ thẩm định", APPROVED: "Đã phê duyệt", REJECTED: "Không phê duyệt" };
type Priority = { impact: number | null; feasibility: number | null; urgency: number | null; note: string | null };
type ScoreKey = "priority_impact" | "priority_feasibility" | "priority_urgency";
const FROM_PROP: Record<ScoreKey, keyof Priority> = { priority_impact: "impact", priority_feasibility: "feasibility", priority_urgency: "urgency" };

export function ImprovementProposalWorkflowClient({ recordId, status, canSubmit, canManage, hasProblem, hasBaseline, hasScope, projectRecordId, reviewNote = null, priority = null }: {
  recordId: string; status: string; canSubmit: boolean; canManage: boolean; hasProblem: boolean; hasBaseline: boolean; hasScope: boolean; projectRecordId: string | null;
  reviewNote?: string | null; priority?: Priority | null;
}) {
  const router = useRouter();const [refreshing, startRefresh] = useTransition();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [reviewAction, setReviewAction] = useState<"RETURN" | "REJECT" | null>(null);
  const [note, setNote] = useState("");
  const [scores, setScores] = useState<Record<ScoreKey, string>>({
    priority_impact: priority?.impact ? String(priority.impact) : "",
    priority_feasibility: priority?.feasibility ? String(priority.feasibility) : "",
    priority_urgency: priority?.urgency ? String(priority.urgency) : "",
  });
  const [priorityNote, setPriorityNote] = useState(priority?.note || "");

  async function command(action: string, payload: Record<string, unknown> = {}) {
    if (busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const r = await fetch(`/api/improvement/proposals/${recordId}/workflow`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, ...payload }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Không xử lý được đề xuất.");
      setNotice(j.message);
      setReviewAction(null);
      startRefresh(() => router.refresh());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không xử lý được đề xuất.");
    } finally { setBusy(false); }
  }

  const ready = hasProblem && hasBaseline && hasScope;
  const savedTotal = priorityTotal(priority ? { priority_impact: priority.impact, priority_feasibility: priority.feasibility, priority_urgency: priority.urgency } : null);
  const savedLevel = priorityLevel(savedTotal);
  const draftTotal = priorityTotal(scores);
  const draftLevel = priorityLevel(draftTotal);
  const scoresChanged = (Object.keys(FROM_PROP) as ScoreKey[]).some((k) => scores[k] !== (priority?.[FROM_PROP[k]] ? String(priority[FROM_PROP[k]]) : "")) || priorityNote.trim() !== (priority?.note || "");

  return <section className="panel ip-wf"><style>{`.ip-wf{overflow:hidden}.ip-head{display:flex;justify-content:space-between;gap:12px;padding:18px;border-bottom:1px solid #e7eef0}.ip-head h2{margin:0;font-size:18px}.ip-head p{margin:5px 0 0;color:#64748b;font-size:12px}.ip-status{padding:6px 10px;border-radius:999px;background:#EEF2FF;color:#172554;font-size:11px;font-weight:850;height:max-content}.ip-body{display:grid;gap:12px;padding:14px 18px 18px}.ip-gates{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.ip-gate{padding:11px;border:1px solid #dfe8ea;border-radius:11px}.ip-gate strong{display:block}.ip-gate span{font-size:10px;color:#64748b}.ip-box{padding:14px;border:1px solid #dfe8ea;border-radius:12px}.ip-box h3{margin:0 0 5px;font-size:14px}.ip-box p{margin:0 0 11px;font-size:11px;color:#64748b}.ip-form{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ip-scores{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.ip-scores small{display:block;color:#64748b;font-size:10px;font-weight:400;margin-top:2px}.ip-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:11px;align-items:center}.ip-note{padding:12px 14px;border-radius:12px;border:1px solid #fcd34d;background:#fffbeb}.ip-note.reject{border-color:#fca5a5;background:#fef2f2}.ip-note strong{display:block;font-size:12px;margin-bottom:4px}.ip-note p{margin:0;white-space:pre-wrap;font-size:13px}.ip-level{font-weight:800}.ip-level.HIGH{color:#b91c1c}.ip-level.MEDIUM{color:#b45309}.ip-level.LOW{color:#475569}@media(max-width:700px){.ip-gates,.ip-form,.ip-scores{grid-template-columns:1fr}.ip-head{display:grid}}`}</style>
    <div className="ip-head"><div><h2>Sàng lọc đề xuất cải tiến</h2><p>Chỉ chuyển thành đề án khi vấn đề, dữ liệu nền, phạm vi đã rõ và đã chấm điểm ưu tiên.</p></div><span className="ip-status">{LABEL[status] || status}</span></div>
    <div className="ip-body">
      {error ? <div className="alert error">{error}</div> : null}
      {notice ? <div className="alert success">{notice}{refreshing?" Đang cập nhật trang...":""}</div> : null}
      {reviewNote && ["RETURNED", "REJECTED"].includes(status) ? <div className={`ip-note${status === "REJECTED" ? " reject" : ""}`}><strong>{status === "RETURNED" ? "Nội dung cần bổ sung" : "Lý do không phê duyệt"}</strong><p>{reviewNote}</p></div> : null}
      <div className="ip-gates">
        <div className="ip-gate"><strong>{hasProblem ? "Đủ" : "Thiếu"}</strong><span>Vấn đề rõ</span></div>
        <div className="ip-gate"><strong>{hasBaseline ? "Đủ" : "Thiếu"}</strong><span>Dữ liệu nền</span></div>
        <div className="ip-gate"><strong>{hasScope ? "Đủ" : "Thiếu"}</strong><span>Phạm vi</span></div>
        <div className="ip-gate"><strong>{savedTotal !== null ? `${savedTotal}/15` : "Chưa chấm"}</strong><span>{savedLevel ? savedLevel.label : "Điểm ưu tiên"}</span></div>
      </div>
      {["DRAFT", "RETURNED"].includes(status) && canSubmit ? <div className="ip-box"><h3>Gửi thẩm định</h3><p>{status === "RETURNED" ? "Bổ sung theo nội dung ở trên (mục Sửa nội dung), rồi gửi lại." : "Hệ thống chặn gửi nếu thiếu vấn đề, dữ liệu nền hoặc phạm vi."}</p><button className="button primary" disabled={busy||refreshing || !ready} onClick={() => command("SUBMIT")}>{status === "RETURNED" ? "Gửi lại đề xuất" : "Gửi đề xuất"}</button></div> : null}
      {status === "SUBMITTED" && canManage ? <>
        <div className="ip-box"><h3>Chấm điểm ưu tiên</h3><p>Mỗi tiêu chí 1 đến 5 điểm. Tổng từ 12 trở lên là ưu tiên cao, 8 đến 11 trung bình, dưới 8 thấp.</p>
          <div className="ip-scores">{PRIORITY_CRITERIA.map((c) => <label key={c.key}>{c.label} *<small>{c.hint}</small><select value={scores[c.key]} disabled={busy||refreshing} onChange={(e) => setScores((s) => ({ ...s, [c.key]: e.target.value }))}><option value="">Chọn điểm</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>)}</div>
          <label>Ghi chú chấm điểm<DictationTextarea rows={2} value={priorityNote} onValueChange={setPriorityNote} disabled={busy||refreshing} /></label>
          <div className="ip-actions"><button type="button" className="button secondary" disabled={busy||refreshing || draftTotal === null || !scoresChanged} onClick={() => command("PRIORITIZE", { ...scores, comment: priorityNote.trim() })}>Lưu điểm ưu tiên</button>{draftTotal !== null ? <span>Tổng <strong>{draftTotal}/15</strong> · <span className={`ip-level ${draftLevel?.code}`}>{draftLevel?.label}</span></span> : null}</div>
        </div>
        <div className="ip-box"><h3>Thẩm định và chuyển thành đề án</h3><p>{savedTotal === null ? "Cần lưu điểm ưu tiên trước khi phê duyệt." : "Nếu phê duyệt, hệ thống tạo một hồ sơ đề án riêng và giữ liên kết với đề xuất gốc."}</p>
          <div className="ip-form"><label>Ngày bắt đầu *<VnDateInput value={start} onChange={(e) => setStart(e.target.value)} /></label><label>Hạn mục tiêu *<VnDateInput value={end} onChange={(e) => setEnd(e.target.value)} /></label></div>
          <div className="ip-actions"><button className="button primary" disabled={busy||refreshing || !start || !end || savedTotal === null} onClick={() => command("APPROVE_AND_CREATE_PROJECT", { start_date: start, target_end_date: end })}>Phê duyệt & tạo đề án</button><button className="button secondary" disabled={busy||refreshing} onClick={() => { setReviewAction("RETURN"); setNote(""); }}>Trả bổ sung</button><button className="button tertiary" disabled={busy||refreshing} onClick={() => { setReviewAction("REJECT"); setNote(""); }}>Không phê duyệt</button></div>
          {reviewAction ? <div className="page-stack"><label>{reviewAction === "RETURN" ? "Nội dung cần bổ sung" : "Lý do không phê duyệt"} *<DictationTextarea rows={3} value={note} onValueChange={setNote} disabled={busy||refreshing} /></label><div className="ip-actions"><button type="button" className="button secondary" disabled={busy||refreshing} onClick={() => { setReviewAction(null); setNote(""); }}>Hủy</button><button type="button" className="button primary" disabled={busy||refreshing || !note.trim()} onClick={() => command(reviewAction, { comment: note.trim() })}>Xác nhận</button></div></div> : null}
        </div>
      </> : null}
      {status === "APPROVED" && projectRecordId ? <div className="ip-box"><h3>Đã chuyển thành đề án</h3><p>Đề xuất gốc tiếp tục được giữ để truy xuất nguồn hình thành đề án.</p><Link className="button primary" href={`/improvement/projects/${projectRecordId}`}>Mở đề án cải tiến</Link></div> : null}
    </div>
  </section>;
}
