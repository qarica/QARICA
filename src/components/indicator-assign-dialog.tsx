"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icon";
import { VnDateInput } from "@/components/vn-date-input";

export type AssignOption = { id: string; name: string };

const FREQ: Record<string, string> = { DAILY: "Hằng ngày", WEEKLY: "Hằng tuần", MONTHLY: "Hằng tháng", QUARTERLY: "Hằng quý", SEMIANNUAL: "6 tháng", ANNUAL: "Hằng năm" };

// Phân công chỉ số đã phát hành cho khoa/phòng + người thu thập (API /api/indicators/assignments đã có sẵn
// nhưng trước đây không có giao diện nào gọi → chỉ số mới tạo không dùng được cho kỳ đo).
export function IndicatorAssignDialog({ versionId, title, defaultFrequency, departments, people, onClose }: {
  versionId: string; title: string; defaultFrequency: string | null; departments: AssignOption[]; people: AssignOption[]; onClose: () => void;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [f, setF] = useState({
    department_id: "", collector_user_id: "", work_year: String(new Date().getFullYear()), frequency: defaultFrequency && FREQ[defaultFrequency] ? defaultFrequency : "MONTHLY",
    local_target: "", target_lower: "", target_upper: "", active_from: "", active_to: "",
  });
  const set = (k: keyof typeof f, v: string) => setF((c) => ({ ...c, [k]: v }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError(""); setDone("");
    try {
      const res = await fetch("/api/indicators/assignments", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          indicator_version_id: versionId, department_id: f.department_id || null, collector_user_id: f.collector_user_id || null,
          work_year: Number(f.work_year), frequency: f.frequency, local_target: f.local_target, target_lower: f.target_lower, target_upper: f.target_upper,
          active_from: f.active_from || null, active_to: f.active_to || null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Không phân công được.");
      setDone("Đã phân công chỉ số. Kỳ đo sẽ chọn được ở màn Chỉ số chất lượng → Nhập kỳ đo.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không phân công được.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop">
      <form className="modal-card" onSubmit={submit} style={{ width: "min(720px,calc(100vw - 24px))" }}>
        <div className="modal-head">
          <div><div className="eyebrow">PHÂN CÔNG CHỈ SỐ</div><h2>{title}</h2></div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Đóng"><Icon name="x" /></button>
        </div>
        <div className="modal-body">
          {error ? <div className="alert error">{error}</div> : null}
          {done ? <div className="alert success">{done}</div> : null}
          <div className="form-grid two">
            <label>Khoa/phòng thực hiện<select value={f.department_id} onChange={(e) => set("department_id", e.target.value)}><option value="">Toàn viện</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
            <label>Người thu thập số liệu<select value={f.collector_user_id} onChange={(e) => set("collector_user_id", e.target.value)}><option value="">Chưa gán</option>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
            <label>Năm áp dụng *<input inputMode="numeric" value={f.work_year} onChange={(e) => set("work_year", e.target.value)} /></label>
            <label>Tần suất<select value={f.frequency} onChange={(e) => set("frequency", e.target.value)}>{Object.entries(FREQ).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label>Mục tiêu của đơn vị<input inputMode="decimal" value={f.local_target} onChange={(e) => set("local_target", e.target.value)} placeholder="VD: 90" /></label>
            <span />
            <label>Ngưỡng dưới<input inputMode="decimal" value={f.target_lower} onChange={(e) => set("target_lower", e.target.value)} /></label>
            <label>Ngưỡng trên<input inputMode="decimal" value={f.target_upper} onChange={(e) => set("target_upper", e.target.value)} /></label>
            <label>Hiệu lực từ<VnDateInput value={f.active_from} onChange={(e) => set("active_from", e.target.value)} /></label>
            <label>Hiệu lực đến<VnDateInput value={f.active_to} onChange={(e) => set("active_to", e.target.value)} /></label>
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="button secondary" onClick={onClose} disabled={busy}>{done ? "Đóng" : "Hủy"}</button>
          <button className="button primary" disabled={busy || !!done}>{busy ? "Đang lưu…" : "Phân công"}</button>
        </div>
      </form>
    </div>
  );
}
