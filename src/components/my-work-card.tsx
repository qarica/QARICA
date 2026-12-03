"use client";

import { useState, type ReactNode } from "react";

// Thẻ việc trên mobile: mặc định gọn (tiêu đề + chip ưu tiên/loại/hạn), bấm "Chi tiết" để xổ ngày giao và các nút thao tác
// (cùng kiểu danh sách Thư viện văn bản). Nội dung là phần tử server truyền vào nên mọi nút/hành động giữ nguyên.
export function MyWorkCard({ overdue, title, chips, detail }: { overdue?: boolean; title: ReactNode; chips: ReactNode; detail: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <article className={`mw-card ${overdue ? "overdue" : ""} ${open ? "open" : ""}`}>
      <div className="mw-head">
        <div className="mw-main">
          <div className="mw-title">{title}</div>
          <div className="mw-chips">{chips}</div>
        </div>
        <button type="button" className="mw-toggle" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          {open ? "Thu gọn" : "Chi tiết"} <span aria-hidden="true">{open ? "▴" : "▾"}</span>
        </button>
      </div>
      {open ? <div className="mw-detail">{detail}</div> : null}
    </article>
  );
}
