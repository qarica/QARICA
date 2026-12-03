"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export type DuplicateRecordType = "INCIDENT" | "CAPA" | "FINDING" | "RISK" | "FMEA" | "AUDIT" | "IMPROVEMENT_PROJECT" | "IMPROVEMENT_PROPOSAL" | "SAFETY_ALERT" | "DIRECTIVE" | "REPORT";
type Match = { id: string; record_code: string; title: string; created_at: string; reasons: string[] };

// Cảnh báo trùng (không chặn lưu): tự gọi gợi ý sau khi người dùng ngừng gõ ~600ms.
export function DuplicateHint({ type, title, departmentId, date, hrefBase }: { type: DuplicateRecordType; title: string; departmentId?: string; date?: string; hrefBase: string }) {
  const [matches, setMatches] = useState<Match[]>([]);
  useEffect(() => {
    if ((title || "").trim().length < 6 && !departmentId) { setMatches([]); return; }
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const qs = new URLSearchParams({ type, title: title.slice(0, 300), department_id: departmentId || "", date: date || "" });
        const res = await fetch(`/api/records/duplicates?${qs.toString()}`, { signal: ctrl.signal });
        if (!res.ok) return;
        const json = await res.json();
        setMatches(Array.isArray(json.matches) ? json.matches : []);
      } catch { /* gợi ý không bắt buộc */ }
    }, 600);
    return () => { clearTimeout(timer); ctrl.abort(); };
  }, [type, title, departmentId, date]);
  if (!matches.length) return null;
  return (
    <div className="dup-hint" role="note">
      <style>{`
        .dup-hint{border:1px solid #f1d9a8;background:#fff8ea;border-radius:8px;padding:8px 12px;font-size:13px;line-height:1.5;color:#6b4a0a}
        .dup-hint strong{font-weight:600}
        .dup-hint ul{margin:4px 0 0;padding-left:18px}
        .dup-hint a{color:inherit;text-decoration:underline}
      `}</style>
      <strong>Có thể đã có hồ sơ tương tự. Bạn vẫn lưu được, nhưng nên xem trước:</strong>
      <ul>{matches.map((m) => <li key={m.id}><Link href={`${hrefBase}/${m.id}`} target="_blank">{m.record_code}</Link> - {m.title} ({m.reasons.join(", ")})</li>)}</ul>
    </div>
  );
}
