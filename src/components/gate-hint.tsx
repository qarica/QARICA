"use client";

// Gợi ý "cần gì để mở/đạt": chỉ hiển thị, không đổi hành vi nút hay điều kiện gate.
export function GateHint({ title, steps }: { title: string; steps: string[] }) {
  if (!steps.length) return null;
  return (
    <div className="gate-hint" role="note">
      <style>{`
        .gate-hint{border:1px solid #f1d9a8;background:#fff8ea;border-radius:8px;padding:8px 12px;font-size:13px;line-height:1.5;color:#6b4a0a}
        .gate-hint strong{font-weight:600}
        .gate-hint ol{margin:4px 0 0;padding-left:20px}
      `}</style>
      <strong>{title}</strong>
      <ol>{steps.map((s) => <li key={s}>{s}</li>)}</ol>
    </div>
  );
}
