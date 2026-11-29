"use client";

import { useRef, type ReactNode } from "react";

// Bộ lọc kiểu Kho hóa chất: chọn là lọc, gõ là lọc (chờ người dùng ngừng gõ một chút) — không cần nút "Áp dụng lọc".
// Vẫn là form GET thường nên Enter, bookmark và chia sẻ link lọc vẫn chạy như cũ.
export function AutoSubmitForm({ className, children }: { className?: string; children: ReactNode }) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  return <form className={className} method="get" onChange={(e) => {
    const form = e.currentTarget;
    const target = e.target as HTMLElement;
    if (timer.current) clearTimeout(timer.current);
    const delay = target instanceof HTMLInputElement && (target.type === "text" || target.type === "search" || !target.type) ? 500 : 0;
    timer.current = setTimeout(() => form.requestSubmit(), delay);
  }}>{children}</form>;
}
