"use client";

import { useEffect, useState } from "react";

type Suggestion = { departmentId: string | null; departmentShare: number; dueDays: number | null; sample: number };

function addDays(iso: string, days: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
  if (!m) return "";
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + days));
  return d.toISOString().slice(0, 10);
}

// Gợi ý hạn xử lý và khoa thường nhận, theo lịch sử cùng cơ quan ban hành. Người dùng bấm "Áp dụng hạn" mới đổi ô Hạn.
export function IncomingAssignmentHint({ issuingAuthority, receivedAt, departmentName, onApplyDue }: { issuingAuthority: string; receivedAt: string; departmentName: (id: string | null) => string; onApplyDue: (iso: string) => void }) {
  const [s, setS] = useState<Suggestion | null>(null);
  useEffect(() => {
    if (issuingAuthority.trim().length < 2) { setS(null); return; }
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/incoming-documents/suggest-assignment?${new URLSearchParams({ issuing_authority: issuingAuthority.slice(0, 200) }).toString()}`, { signal: ctrl.signal });
        if (!res.ok) return;
        const json = await res.json();
        setS(json.suggestion ?? null);
      } catch { /* gợi ý không bắt buộc */ }
    }, 600);
    return () => { clearTimeout(timer); ctrl.abort(); };
  }, [issuingAuthority]);
  if (!s) return null;
  const dueIso = s.dueDays != null ? addDays(receivedAt, s.dueDays) : "";
  return (
    <div className="iah-hint" role="note">
      <style>{`
        .iah-hint{border:1px solid #bcd4f0;background:#f0f6fe;border-radius:8px;padding:8px 12px;font-size:13px;line-height:1.5;color:#1d3f6e;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
        .iah-hint strong{font-weight:600}
      `}</style>
      <span>
        <strong>Gợi ý theo {s.sample} công văn trước của cơ quan này:</strong>
        {s.departmentId ? ` thường giao cho ${departmentName(s.departmentId)}` : ""}
        {s.dueDays != null ? `${s.departmentId ? "," : ""} hạn xử lý khoảng ${s.dueDays} ngày` : ""}.
      </span>
      {dueIso ? <button type="button" className="button tertiary small" onClick={() => onApplyDue(dueIso)}>Áp dụng hạn</button> : null}
    </div>
  );
}
