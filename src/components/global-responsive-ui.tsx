"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Lớp tinh chỉnh giao diện dùng chung (yêu cầu của chủ sở hữu: bỏ kéo ngang, cỡ chữ không quá nhỏ):
//  1) Bảng nào rộng hơn khung chứa → tự chuyển sang dạng THẺ (mỗi dòng là một thẻ, nhãn cột đứng trước giá trị)
//     để người dùng không phải kéo qua lại. Bảng vừa khung vẫn giữ dạng bảng.
//  2) Chữ nhỏ hơn 12px được nâng lên 12px (bằng class, không sửa style của từng component).
const MIN_FONT_PX = 12;
const FIT_MIN_VIEWPORT = 900;

function labelCells(table: HTMLTableElement) {
  const heads = Array.from(table.querySelectorAll("thead th")).map((th) => (th.textContent || "").replace(/\s+/g, " ").trim());
  if (!heads.length) return;
  for (const tr of Array.from(table.querySelectorAll("tbody tr"))) {
    const cells = Array.from(tr.children) as HTMLElement[];
    if (cells.length === 1 && (cells[0] as HTMLTableCellElement).colSpan > 1) continue;
    cells.forEach((td, i) => {
      if (!td.hasAttribute("data-label")) td.setAttribute("data-label", heads[i] || "");
    });
  }
}

export function applyResponsiveUi(root: ParentNode = document) {
  for (const table of Array.from(root.querySelectorAll<HTMLTableElement>("main table"))) {
    const wrap = table.closest<HTMLElement>(".table-wrap") || table.parentElement;
    if (!wrap) continue;
    table.classList.remove("umc-cards", "umc-fit");
    const overflows = () => wrap.scrollWidth > wrap.clientWidth + 2;
    const cols = table.querySelectorAll("thead th").length;
    if (!overflows() || cols < 3) continue;
    // Màn hình rộng: thử ép bảng vừa khung (ô được xuống dòng, bỏ min-width) trước khi chuyển sang thẻ.
    if (window.innerWidth > FIT_MIN_VIEWPORT) {
      table.classList.add("umc-fit");
      if (!overflows()) continue;
      table.classList.remove("umc-fit");
    }
    // Ma trận có ô tick (vd phân quyền theo vai trò) giữ dạng bảng: chuyển thẻ làm mất so sánh giữa các cột.
    if (cols < 5 || table.querySelectorAll('tbody input[type="checkbox"]').length >= 3) continue;
    labelCells(table);
    table.classList.add("umc-cards");
  }
  for (const el of Array.from(root.querySelectorAll<HTMLElement>("main :is(span,small,strong,b,em,p,li,label,th,td,a,div,button)"))) {
    if (el.classList.contains("umc-min-font")) continue;
    if (!Array.from(el.childNodes).some((n) => n.nodeType === 3 && (n.textContent || "").trim())) continue;
    const size = parseFloat(getComputedStyle(el).fontSize);
    if (size > 0 && size < MIN_FONT_PX) el.classList.add("umc-min-font");
  }
}

export function GlobalResponsiveUi() {
  const pathname = usePathname();
  useEffect(() => {
    let timer = 0;
    const run = () => { window.clearTimeout(timer); timer = window.setTimeout(() => applyResponsiveUi(), 250); };
    run();
    window.addEventListener("resize", run);
    const main = document.querySelector("main");
    const observer = main ? new MutationObserver(run) : null;
    if (main && observer) observer.observe(main, { childList: true, subtree: true });
    return () => { window.clearTimeout(timer); window.removeEventListener("resize", run); observer?.disconnect(); };
  }, [pathname]);
  return null;
}
