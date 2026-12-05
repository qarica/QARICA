"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icon";

type Department = { id: string; name: string; short_name: string | null };
type PresetCard = { key: string; name: string; summary: string; sectionCount: number; itemCount: number; criticalCount: number; created: boolean };

export function ProcedurePresetCreateClient({ presets, departments, canManage }: { presets: PresetCard[]; departments: Department[]; canManage: boolean }) {
  const router = useRouter();
  const suggested = useMemo(() => departments[0]?.id || "", [departments]);
  const [departmentId, setDepartmentId] = useState(suggested);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  if (!canManage || !presets.length) return null;

  async function create(key: string) {
    if (!departmentId) return setMessage({ tone: "error", text: "Vui lòng chọn khoa/phòng quản lý bảng kiểm." });
    setBusyKey(key);
    setMessage(null);
    try {
      const res = await fetch("/api/monitoring/templates/preset-procedure", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preset_key: key, owner_department_id: departmentId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không tạo được bảng kiểm.");
      setMessage({ tone: "success", text: data.existing ? "Bảng kiểm đã có ở khoa/phòng này. Đang mở…" : "Đã tạo bản nháp. Đang mở để khoa chuyên môn thẩm định…" });
      router.refresh();
      setTimeout(() => { if (data.id) router.push(`/monitoring/templates/${data.id}`); }, 300);
    } catch (error) {
      setMessage({ tone: "error", text: error instanceof Error ? error.message : "Có lỗi xảy ra." });
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <section className="panel procedure-presets">
      <div className="eyebrow">BẢNG KIỂM QUY TRÌNH KỸ THUẬT</div>
      <h2>Tạo bảng kiểm quy trình kỹ thuật từ mẫu dựng sẵn</h2>
      <p className="muted">Nội dung là bản nháp; khoa chuyên môn thẩm định, chỉnh sửa rồi mới phát hành.</p>
      <label className="procedure-presets-dept"><span>Khoa/phòng quản lý</span>
        <select value={departmentId} disabled={!!busyKey} onChange={(e) => setDepartmentId(e.target.value)}>
          <option value="">- Chọn khoa/phòng -</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </label>
      <div className="procedure-presets-list">
        {presets.map((p) => (
          <div className="procedure-preset-card" key={p.key}>
            <div>
              <strong>{p.name}</strong>
              <div className="muted">{p.summary}</div>
              <div className="procedure-preset-meta"><span>{p.sectionCount} nhóm</span><span>{p.itemCount} tiêu chí</span><span>{p.criticalCount} then chốt</span></div>
            </div>
            <button className="button primary" disabled={!!busyKey || !departmentId} onClick={() => void create(p.key)}>
              <Icon name="check-square" size={16} /> {busyKey === p.key ? "Đang tạo..." : p.created ? "Mở bảng kiểm" : "Tạo bảng kiểm"}
            </button>
          </div>
        ))}
      </div>
      {message ? <div className={`alert ${message.tone}`}>{message.text}</div> : null}
    </section>
  );
}
