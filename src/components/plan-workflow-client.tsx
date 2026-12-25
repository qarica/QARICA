"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icon";
import { DictationTextarea } from "@/components/dictation-textarea";

export function PlanWorkflowClient({
  planId,
  currentStatus,
  canManage,
  requiredActions,
  completedActions,
  composerReady = true,
  draftActionCount = 0,
  draftIndicatorCount = 0,
  draftMonitoringCount = 0,
  draftRecurringMonitoringCount = 0,
  draftAssessmentCount = 0,
  draftAuditCount = 0,
  draftImprovementCount = 0,
}: {
  planId: string;
  currentStatus: string;
  canManage: boolean;
  requiredActions: number;
  completedActions: number;
  composerReady?: boolean;
  draftActionCount?: number;
  draftIndicatorCount?: number;
  draftMonitoringCount?: number;
  draftRecurringMonitoringCount?: number;
  draftAssessmentCount?: number;
  draftAuditCount?: number;
  draftImprovementCount?: number;
}) {
  const router = useRouter();const [refreshing, startRefresh] = useTransition();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [returnOpen, setReturnOpen] = useState(false);
  const [returnNote, setReturnNote] = useState("");
  const allRequiredDone = requiredActions > 0 && completedActions >= requiredActions;

  if (!canManage && currentStatus !== "COMPLETED") return null;

  async function run(action: "SUBMIT" | "APPROVE" | "RETURN" | "START" | "HOLD" | "RESUME" | "COMPLETE", providedNote = "") {
    let note = providedNote;
    if (action === "SUBMIT" && !composerReady) { setMessage("Chưa đủ điều kiện xác nhận ban hành: cần hoàn thiện dữ liệu nguồn và ít nhất 01 nhiệm vụ đầy đủ."); return; }
    if (action === "SUBMIT" && !window.confirm(`Xác nhận kế hoạch đã được ký/đóng dấu ban hành và chuẩn bị tạo ${draftActionCount} nhiệm vụ triển khai?`)) return;
    if (action === "APPROVE") {
      const parts = [`${draftActionCount} nhiệm vụ`];
      if (draftIndicatorCount > 0) parts.push(`${draftIndicatorCount} kỳ đo chỉ số`);
      if (draftMonitoringCount > 0) parts.push(`${draftMonitoringCount} đợt giám sát`);
      if (draftRecurringMonitoringCount > 0) parts.push(`${draftRecurringMonitoringCount} lịch giám sát định kỳ`);
      if (draftAssessmentCount > 0) parts.push(`${draftAssessmentCount} đợt tự đánh giá`);
      if (draftAuditCount > 0) parts.push(`${draftAuditCount} Đánh giá nội bộ / Truy vết`);
      if (draftImprovementCount > 0) parts.push(`${draftImprovementCount} đề án cải tiến nháp`);
      const summary = parts.join(", ");
      if (!window.confirm(`Xác nhận triển khai kế hoạch đã ban hành sẽ TẠO NGAY công việc thật:\n\n${summary}.\n\nChỉ tiếp tục khi dữ liệu đã đối chiếu đúng văn bản ban hành. Xác nhận triển khai?`)) return;
    }
    if (action === "HOLD" && !window.confirm("Tạm dừng triển khai kế hoạch này?")) return;
    if (action === "RESUME" && !window.confirm("Tiếp tục triển khai kế hoạch này?")) return;
    if (action === "COMPLETE" && allRequiredDone && !window.confirm("Xác nhận hoàn thành kế hoạch? Kế hoạch sẽ được khóa ở trạng thái Hoàn thành.")) return;

    if (action === "RETURN") {
      note = providedNote.trim();
      if (note.length < 5) { setMessage("Vui lòng ghi rõ nội dung cần chỉnh sửa."); return; }
    }

    setBusy(true); setMessage(null); setNotice(null);
    try {
      const res = await fetch(`/api/plans/${planId}/workflow`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, note }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không cập nhật được trạng thái kế hoạch.");
      if (action === "APPROVE" && data.recurring_sync_warning) setNotice(data.recurring_sync_warning);
      else if (action === "APPROVE" && Array.isArray(data.recurring_sync) && data.recurring_sync.length) {
        const created = data.recurring_sync.reduce((sum: number, item: any) => sum + Number(item?.created_monitoring_rounds || 0), 0);
        setNotice(`Đã xác nhận kế hoạch ban hành và đồng bộ lịch giám sát định kỳ${created ? `: tạo thêm ${created} đợt trong 90 ngày tới` : ""}.`);
      }
      startRefresh(() => router.refresh());
    } catch (error) { setMessage(error instanceof Error ? error.message : "Có lỗi xảy ra."); }
    finally { setBusy(false); }
  }

  let controls: React.ReactNode = null;
  if (currentStatus === "DRAFT") {
    controls = <button type="button" className="button primary" disabled={busy||refreshing || !composerReady} title={!composerReady ? "Hoàn thiện dữ liệu nguồn và ít nhất 01 nhiệm vụ trước khi xác nhận ban hành." : undefined} onClick={() => run("SUBMIT")}><Icon name="check" size={17} /> {busy ? "Đang kiểm tra..." : "Xác nhận đã ban hành"}</button>;
  } else if (currentStatus === "PENDING_APPROVAL") {
    controls = <><button type="button" className="button secondary" disabled={busy||refreshing} onClick={() => { setReturnOpen(true); setReturnNote(""); }}>Trả lại chỉnh sửa</button><button type="button" className="button primary" disabled={busy||refreshing} onClick={() => run("APPROVE")}><Icon name="play" size={17} /> {busy ? "Đang xử lý..." : "Tạo công việc & triển khai"}</button>{returnOpen ? <div style={{ width: "100%", display: "grid", gap: 8, marginTop: 8 }}><label style={{ display: "grid", gap: 5 }}>Nội dung cần chỉnh sửa *<DictationTextarea rows={3} value={returnNote} onValueChange={setReturnNote} disabled={busy||refreshing} /></label><div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}><button type="button" className="button secondary" disabled={busy||refreshing} onClick={() => { setReturnOpen(false); setReturnNote(""); }}>Hủy</button><button type="button" className="button primary" disabled={busy||refreshing || returnNote.trim().length < 5} onClick={() => run("RETURN", returnNote)}>Xác nhận trả lại</button></div></div> : null}</>;
  } else if (currentStatus === "IN_PROGRESS") {
    controls = <><button type="button" className="button secondary" disabled={busy||refreshing} onClick={() => run("HOLD")}>Tạm dừng</button><button type="button" className="button primary" disabled={busy||refreshing || !allRequiredDone} title={!allRequiredDone ? `Chưa đủ điều kiện: mới hoàn thành ${completedActions}/${requiredActions} nhiệm vụ bắt buộc.` : undefined} onClick={() => run("COMPLETE")}><Icon name="check" size={17} /> {busy ? "Đang kiểm tra..." : "Hoàn thành kế hoạch"}</button></>;
  } else if (currentStatus === "ON_HOLD") {
    controls = <button type="button" className="button primary" disabled={busy||refreshing} onClick={() => run("RESUME")}><Icon name="play" size={17} /> {busy ? "Đang cập nhật..." : "Tiếp tục triển khai"}</button>;
  } else if (currentStatus === "COMPLETED") {
    controls = <div role="status" aria-label="Kế hoạch đã hoàn thành" style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 14px 9px 10px", borderRadius: 14, border: "1px solid #86efac", background: "linear-gradient(180deg, #f0fdf4 0%, #dcfce7 100%)", color: "#166534", boxShadow: "0 4px 14px rgba(22, 101, 52, 0.12)", minWidth: 245 }}><span style={{ width: 34, height: 34, borderRadius: 999, display: "inline-flex", alignItems: "center", justifyContent: "center", background: "#16a34a", color: "white", flexShrink: 0 }}><Icon name="badge-check" size={20} /></span><span style={{ display: "flex", flexDirection: "column", gap: 1, lineHeight: 1.25 }}><strong style={{ fontSize: 13, letterSpacing: ".01em" }}>KẾ HOẠCH ĐÃ HOÀN THÀNH</strong><span style={{ fontSize:12, fontWeight: 600, color: "#15803d" }}>100% · {completedActions}/{requiredActions} nhiệm vụ bắt buộc</span></span></div>;
  }

  if (!controls && !message && !notice) return null;
  return <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 8, flexWrap: "wrap" }}>{message ? <span className="tiny" style={{ color: "#b42318" }}>{message}</span> : null}{notice ? <span className="tiny" style={{ color: notice.includes("chưa đồng bộ") ? "#b45309" : "#166534", maxWidth: 420 }}>{notice}</span> : null}{controls}</div>;
}
