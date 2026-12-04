"use client";
import { useEffect, useState, type ReactNode } from "react";

/** Dải thu gọn kiểu UMC: tiêu đề + nút Ẩn/Hiện, ghi nhớ lựa chọn theo từng người dùng (localStorage). */
export function CollapsibleStrip({ id, title, hint, children }: { id: string; title: string; hint?: string; children: ReactNode }) {
  const key = `qarica.strip.${id}`;
  const [open, setOpen] = useState(true);
  useEffect(() => {
    try { if (window.localStorage.getItem(key) === "0") setOpen(false); } catch { /* không có localStorage: giữ mặc định */ }
  }, [key]);
  function toggle() {
    setOpen((v) => {
      try { window.localStorage.setItem(key, v ? "0" : "1"); } catch { /* bỏ qua */ }
      return !v;
    });
  }
  return (
    <div className="collapsible-strip">
      <div className="collapsible-strip-head">
        <strong>{title}</strong>
        {hint ? <small>{hint}</small> : null}
        <button type="button" className="button tertiary small kb-toggle-btn" aria-expanded={open} onClick={toggle}>{open ? "Ẩn ▴" : "Hiện ▾"}</button>
      </div>
      {open ? children : null}
    </div>
  );
}
