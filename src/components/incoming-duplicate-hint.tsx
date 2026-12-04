"use client";

import { useEffect, useState } from "react";

type Match = { id: string; received_at: string | null; document_no: string | null; issuing_authority: string | null; summary: string | null; reasons: string[] };

function fmt(iso: string | null) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "-";
}

// Cảnh báo công văn đến trùng (không chặn lưu): gọi gợi ý sau khi người dùng ngừng gõ ~600ms.
export function IncomingDuplicateHint({ documentNo, issuingAuthority, summary, date }: { documentNo: string; issuingAuthority: string; summary: string; date: string }) {
  const [matches, setMatches] = useState<Match[]>([]);
  useEffect(() => {
    if (documentNo.trim().length < 2 && summary.trim().length < 8) { setMatches([]); return; }
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const qs = new URLSearchParams({ document_no: documentNo.slice(0, 120), issuing_authority: issuingAuthority.slice(0, 200), summary: summary.slice(0, 400), date: date || "" });
        const res = await fetch(`/api/incoming-documents/duplicates?${qs.toString()}`, { signal: ctrl.signal });
        if (!res.ok) return;
        const json = await res.json();
        setMatches(Array.isArray(json.matches) ? json.matches : []);
      } catch { /* gợi ý không bắt buộc */ }
    }, 600);
    return () => { clearTimeout(timer); ctrl.abort(); };
  }, [documentNo, issuingAuthority, summary, date]);
  if (!matches.length) return null;
  return (
    <div className="idh-hint" role="note">
      <style>{`
        .idh-hint{border:1px solid #f1d9a8;background:#fff8ea;border-radius:8px;padding:8px 12px;font-size:13px;line-height:1.5;color:#6b4a0a}
        .idh-hint strong{font-weight:600}
        .idh-hint ul{margin:4px 0 0;padding-left:18px}
      `}</style>
      <strong>Có thể đã tiếp nhận công văn tương tự. Bạn vẫn lưu được, nhưng nên kiểm tra trước:</strong>
      <ul>{matches.map((m) => <li key={m.id}>{m.document_no || "Không số"} - {m.issuing_authority || "-"} - nhận {fmt(m.received_at)} - {(m.summary || "").slice(0, 90)} ({m.reasons.join(", ")})</li>)}</ul>
    </div>
  );
}
