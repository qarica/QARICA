"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// Nút thao tác ngay trên dòng (khuôn Kho hóa chất: Nhập/Xuất ngay tại dòng). Gọi đúng API workflow sẵn có của nghiệp vụ —
// mọi kiểm tra quyền, 4 mắt, trạng thái hợp lệ vẫn do API xử lý; nút chỉ là lối tắt, không có logic nghiệp vụ riêng.
export function InlineWorkflowButton({ url, method = "POST", body, label, confirmText, tone = "primary", note }: { url: string; method?: "POST" | "PATCH"; body: Record<string, unknown>; label: string; confirmText: string; tone?: "primary" | "secondary" | "danger"; note?: boolean }) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "confirm" | "busy">("idle");
  const [error, setError] = useState<string | null>(null);
  const [comment, setComment] = useState("");
  async function run() {
    setState("busy"); setError(null);
    try {
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, ...(note && comment.trim() ? { note: comment.trim(), comment: comment.trim() } : {}) }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Không thực hiện được.");
      setState("idle"); router.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Không thực hiện được."); setState("confirm"); }
  }
  if (state === "idle") return <button type="button" className={`button small ${tone === "danger" ? "danger" : tone}`} onClick={() => { setState("confirm"); setError(null); }}>{label}</button>;
  return <span className="inline-workflow-confirm">
    <small>{confirmText}</small>
    {note ? <input aria-label="Ghi chú" placeholder="Ghi chú (không bắt buộc)" value={comment} onChange={(e) => setComment(e.target.value)} /> : null}
    <span className="inline-workflow-actions">
      <button type="button" className={`button small ${tone === "danger" ? "danger" : "primary"}`} disabled={state === "busy"} onClick={run}>{state === "busy" ? "Đang lưu…" : "Xác nhận"}</button>
      <button type="button" className="button small tertiary" disabled={state === "busy"} onClick={() => { setState("idle"); setError(null); }}>Hủy</button>
    </span>
    {error ? <small className="inline-workflow-error">{error}</small> : null}
  </span>;
}
