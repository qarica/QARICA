"use client";

import { useState } from "react";
import { Icon } from "@/components/icon";

export type QtktPresetCard = { key: string; name: string; summary: string; sectionCount: number; itemCount: number };

export function QtktPresetCreateClient({ presets, existingNames, onCreated }: { presets: QtktPresetCard[]; existingNames: string[]; onCreated: (templateId: string) => void | Promise<void> }) {
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  async function create(key: string) {
    setBusyKey(key);
    setMessage(null);
    try {
      const res = await fetch("/api/hsba-audit/checklist-templates/preset-qtkt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preset_key: key }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không tạo được bảng kiểm.");
      setMessage({ tone: "success", text: data.existing ? "Bảng kiểm đã có trong danh sách mẫu." : "Đã tạo bản nháp. Khoa chuyên môn rà lại rồi phát hành." });
      await onCreated(data.id);
    } catch (error) {
      setMessage({ tone: "error", text: error instanceof Error ? error.message : "Có lỗi xảy ra." });
    } finally {
      setBusyKey(null);
    }
  }

  if (!presets.length) return null;
  return (
    <section className="panel procedure-presets">
      <div className="eyebrow">BẢNG KIỂM QTKT DỰNG SẴN</div>
      <h2>Tạo bảng kiểm QTKT từ biểu mẫu nguồn</h2>
      <p className="muted">Số hóa nguyên văn từ biểu mẫu của Khoa Lọc thận; tạo ở dạng nháp. Quy ước chấm: Có = Đạt, Không = Không đạt, Sai = Một phần.</p>
      <div className="procedure-presets-list">
        {presets.map((p) => {
          const created = existingNames.includes(p.name);
          return (
            <div className="procedure-preset-card" key={p.key}>
              <div>
                <strong>{p.name}</strong>
                <div className="muted">{p.summary}</div>
                <div className="procedure-preset-meta"><span>{p.sectionCount} nhóm</span><span>{p.itemCount} tiêu chí</span><span>Có · Không · Sai</span></div>
              </div>
              <button type="button" className="button primary" disabled={!!busyKey} onClick={() => void create(p.key)}>
                <Icon name="check-square" size={16} /> {busyKey === p.key ? "Đang tạo..." : created ? "Mở bảng kiểm" : "Tạo bảng kiểm"}
              </button>
            </div>
          );
        })}
      </div>
      {message ? <div className={`alert ${message.tone}`}>{message.text}</div> : null}
    </section>
  );
}
