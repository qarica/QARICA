"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export type TickerItem = { text: string; href: string; tone: "danger" | "warning" | "info" };

// Thanh "Cần xử lý" dạng chữ chạy ngang: một hàng gọn, tự chạy khi nội dung dài hơn khung, dừng khi di chuột/chạm/focus,
// và đứng yên (xuống dòng bình thường) khi người dùng bật "giảm chuyển động". Mỗi mục vẫn là link bấm được.
export function AttentionTicker({ items }: { items: TickerItem[] }) {
  const viewRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(false);
  const [duration, setDuration] = useState(30);
  const sig = items.map((i) => i.text).join("|");

  useEffect(() => {
    const measure = () => {
      const view = viewRef.current;
      const track = trackRef.current;
      if (!view || !track) return;
      const reduce = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      // track chứa 1 bản (khi chưa chạy) hoặc 2 bản (khi chạy): đo bề rộng 1 bản qua phần tử đầu tiên.
      const first = track.firstElementChild as HTMLElement | null;
      const oneWidth = first ? first.getBoundingClientRect().width : 0;
      const need = !reduce && oneWidth > view.clientWidth + 4;
      setRun(need);
      if (need) setDuration(Math.max(18, Math.round(oneWidth / 40))); // ~40px/giây: đọc được, không vội
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [sig]);

  const group = (hidden: boolean) => (
    <div className="at-group" aria-hidden={hidden || undefined}>
      {items.map((c) => (
        <Link key={c.text} className={`cw-attn-item ${c.tone}`} href={c.href} tabIndex={hidden ? -1 : undefined}>{c.text}</Link>
      ))}
    </div>
  );
  return (
    <div className={`at-view${run ? " is-running" : ""}`} ref={viewRef}>
      <div className="at-track" ref={trackRef} style={run ? { animationDuration: `${duration}s` } : undefined}>
        {group(false)}
        {run ? group(true) : null}
      </div>
    </div>
  );
}
