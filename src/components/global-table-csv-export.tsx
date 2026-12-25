"use client";

import { downloadXlsx } from "@/lib/xlsx-browser";
import { csvToRows } from "@/lib/xlsx-rows";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";

// Danh sách chưa có nút xuất riêng: thêm nút "Xuất Excel" dùng chung vào thanh thao tác của tiêu đề trang.
// Xuất đúng những gì đang hiển thị trong bảng danh sách đầu tiên (đã áp bộ lọc/tìm kiếm). Không gọi máy chủ.
const EXPORT_PATHS = /^\/(incidents|monitoring|feedback|inspections|assessments|external-assessments|indicators|improvement\/(projects|proposals)|safety-alerts|fmea)\/?$/;

function csvCell(value: string) {
  const text = value.replace(/\s+/g, " ").trim();
  return /[",\n;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function tableToCsv(table: HTMLTableElement): string {
  const lines: string[] = [];
  for (const tr of Array.from(table.querySelectorAll("tr"))) {
    const cells = Array.from(tr.querySelectorAll("th,td"));
    if (!cells.length || cells.some((c) => (c as HTMLTableCellElement).colSpan > 4)) continue;
    lines.push(cells.map((c) => csvCell((c as HTMLElement).innerText || "")).join(","));
  }
  return lines.join("\r\n");
}

export function GlobalTableCsvExport() {
  const pathname = usePathname();
  const [host, setHost] = useState<Element | null>(null);

  useEffect(() => {
    setHost(null);
    if (!EXPORT_PATHS.test(pathname)) return;
    let tries = 0;
    const timer = window.setInterval(() => {
      tries += 1;
      // Có danh sách "⋯" của đầu trang thì nút xuất vào đó (một nút chính nổi, nút phụ trong "⋯").
      const target = document.querySelector(".page-header .page-actions .qarica-more-list") || document.querySelector(".page-header .page-actions") || document.querySelector(".page-header");
      const table = document.querySelector("main table");
      // Trang đã có nút xuất riêng (vd. "Xuất chi tiết sự cố", "Xuất Excel") thì không thêm nút thứ hai.
      const scope = target?.closest(".page-actions") ?? target;
      const hasOwnExport = !!scope && Array.from(scope.querySelectorAll("a,button")).some((el) => /xuất/i.test(el.textContent || "") || /\/export/.test(el.getAttribute("href") || ""));
      if (target && table && hasOwnExport) { window.clearInterval(timer); }
      else if (target && table) { setHost(target); window.clearInterval(timer); }
      else if (tries > 20) window.clearInterval(timer);
    }, 400);
    return () => window.clearInterval(timer);
  }, [pathname]);

  if (!host) return null;
  return createPortal(
    <button
      type="button"
      className="button secondary"
      onClick={() => {
        const table = document.querySelector("main table") as HTMLTableElement | null;
        if (!table) return;
        void downloadXlsx(`${pathname.replace(/\W+/g, "-").replace(/^-|-$/g, "") || "danh-sach"}-${new Date().toISOString().slice(0, 10)}.xlsx`, csvToRows(tableToCsv(table)), "Danh sách");
      }}
    >
      Xuất Excel
    </button>,
    host,
  );
}
