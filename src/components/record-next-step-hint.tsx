import type { NextStep } from "@/lib/record-next-step";

// Gợi ý bước kế tiếp: chỉ hiển thị (không đổi trạng thái/quyền).
export function RecordNextStepHint({ steps }: { steps: NextStep[] }) {
  if (!steps.length) return null;
  return (
    <section className="rns-hint" aria-label="Gợi ý bước tiếp theo">
      <style>{`
        .rns-hint{border:1px solid #dbe4ef;background:#f6f9fd;border-radius:10px;padding:10px 14px;display:grid;gap:6px}
        .rns-hint h3{margin:0;font-size:13px;font-weight:600;color:#33465e}
        .rns-hint ul{margin:0;padding:0;list-style:none;display:grid;gap:4px}
        .rns-hint li{font-size:13px;line-height:1.5;padding-left:10px;border-left:3px solid #7aa2e8}
        .rns-hint li.warn{border-left-color:#e0a030}
        .rns-hint li.danger{border-left-color:#d8564b}
      `}</style>
      <h3>Gợi ý bước tiếp theo</h3>
      <ul>{steps.map((s, i) => <li key={i} className={s.tone}>{s.text}</li>)}</ul>
    </section>
  );
}
