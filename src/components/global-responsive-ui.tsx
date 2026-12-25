"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Lớp tinh chỉnh giao diện dùng chung (yêu cầu của chủ sở hữu: bỏ kéo ngang, cỡ chữ không quá nhỏ):
//  1) Bảng nào rộng hơn khung chứa → tự chuyển sang dạng THẺ (mỗi dòng là một thẻ, nhãn cột đứng trước giá trị)
//     để người dùng không phải kéo qua lại. Bảng vừa khung vẫn giữ dạng bảng.
//  2) Chữ nhỏ hơn 12px được nâng lên 12px (bằng class, không sửa style của từng component).
const MIN_FONT_PX = 12;
const FIT_MIN_VIEWPORT = 900;

// React 18 chỉ gắn khóa __reactFiber$… vào phần tử DOM SAU KHI đã hydrate nó. Sửa DOM (chèn cột STT, đổi chữ ngày...) trước lúc đó
// làm hydrate lệch HTML từ server → React báo lỗi #418 và phải dựng lại cả khung. Vì vậy chỉ đụng vào phần tử đã hydrate.
// Khóa fiber được gắn vào phần tử ngay khi React BẮT ĐẦU hydrate nó (con của nó có thể còn chờ do hydrate nhả luồng giữa chừng),
// nên 1 lần thấy khóa chưa đủ an toàn: trong giai đoạn hydrate đầu trang (HYDRATE_SETTLE_MS) phải thấy khóa ở ít nhất 2 lượt quét
// liên tiếp. Sau giai đoạn đó, phần tử mới là do React dựng ở client (không có HTML server để lệch) nên xử lý ngay.
const HYDRATE_SETTLE_MS = 1500;
let hydrateStart = 0;
const seenHydrated = new WeakMap<Element, number>(); // phần tử → mốc thời gian lần đầu thấy khóa fiber
function isHydrated(el: Element | null): boolean {
  if (!el) return false;
  let has = false;
  for (const k in el) if (k.startsWith("__reactFiber$")) { has = true; break; }
  if (!has) return false;
  if (!hydrateStart || performance.now() - hydrateStart > HYDRATE_SETTLE_MS) return true;
  // Lần đầu thấy khóa: ghi mốc; chỉ coi là xong khi đã thấy khóa từ ≥80ms trước (tức một lượt quét trước đó), không đếm trùng trong cùng lượt.
  const now = performance.now();
  const first = seenHydrated.get(el);
  if (first === undefined) { seenHydrated.set(el, now); return false; }
  return now - first >= 80;
}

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

// ---- Cột STT cho mọi bảng dữ liệu (yêu cầu: "tất cả các bảng trong tất cả màn hình đều phải có cột STT") ----
const STT_SKIP_SELECTOR = ".role-matrix, .emr-matrix-panel table, [data-no-stt], [class*='calendar'], [class*='heatmap'], .mx-mini";
const STT_HEAD = /^(stt|#|no\.?|số tt|tt)$/i;

function ensureStt(table: HTMLTableElement) {
  if (!isHydrated(table)) return;
  if (table.matches(STT_SKIP_SELECTOR) || table.closest(STT_SKIP_SELECTOR)) return;
  const headRow = table.tHead?.rows[0];
  if (!headRow || headRow.cells.length < 2) return;
  const first = headRow.cells[0];
  const hasOwn = first.hasAttribute("data-stt");
  if (!hasOwn) {
    // Bảng đã có cột STT riêng (cột 1, hoặc cột 2 sau cột mở rộng ▸): giữ nguyên nhưng gắn nhãn để không ngắt dòng.
    const sttIdx = Array.from(headRow.cells).slice(0, 2).findIndex((c) => STT_HEAD.test((c.textContent || "").replace(/\s+/g, " ").trim()));
    if (sttIdx >= 0) {
      for (const tr of Array.from(table.rows)) tr.cells[sttIdx]?.classList.add("umc-stt-col");
      return;
    }
  }
  const body = table.tBodies[0];
  if (!body) return;
  if (!hasOwn) {
    const th = document.createElement("th");
    th.setAttribute("data-stt", "");
    th.textContent = "STT";
    th.style.width = "52px";
    headRow.insertBefore(th, first);
  }
  let n = 0;
  for (const tr of Array.from(body.rows)) {
    const own = tr.firstElementChild?.hasAttribute("data-stt") ? (tr.firstElementChild as HTMLElement) : null;
    const only = tr.cells.length - (own ? 1 : 0) === 1 ? (tr.cells[own ? 1 : 0] as HTMLTableCellElement) : null;
    if (only && only.colSpan > 1) { // dòng trống/ghi chú trải cột: mở rộng thêm 1 cột STT (đánh dấu để không cộng lặp)
      if (!only.hasAttribute("data-stt-span")) { only.colSpan += 1; only.setAttribute("data-stt-span", ""); }
      continue;
    }
    const isSub = /subrow|sub-row|detail|expand/i.test(tr.className);
    const text = isSub ? "" : String(++n);
    if (own) { if (own.textContent !== text) own.textContent = text; continue; }
    const td = document.createElement("td");
    td.setAttribute("data-stt", "");
    td.setAttribute("data-label", "STT"); // chế độ thẻ trên mobile: có nhãn như các cột khác
    td.textContent = text;
    tr.insertBefore(td, tr.firstElementChild);
  }
}

// ---- Ngày thống nhất dd/mm/yyyy: đổi chuỗi ISO (yyyy-mm-dd, hoặc ISO có giờ) hiển thị thô thành dd/mm/yyyy ----
const VN_DATE = /^\s*\d{2}\/\d{2}\/\d{4}\s*$/;
// Ô chỉ chứa mã hồ sơ (CAPA-2026-0002, PROGRAM-2026-0005…) hoặc khoảng ngày: không bẻ dòng giữa chừng.
const CODE_TEXT = /^\s*[A-Z][A-Z0-9]*(?:-[A-Z0-9.]+)+\s*$/;
const DATE_RANGE = /^\s*(?:đến\s+)?\d{2}\/\d{2}\/\d{4}\s*$/;
const ISO_DATE = /^\s*(\d{4})-(\d{2})-(\d{2})\s*$/;
const ISO_DATETIME = /^\s*(\d{4}-\d{2}-\d{2})[T ](\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?\s*$/;
function viDateTime(iso: string): string | null {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(d);
}
function formatIsoTexts(root: ParentNode) {
  const main = root.querySelector("main");
  if (!main) return;
  const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = n as Text;
    if (t.data.length < 3 || t.data.length > 40) continue;
    const parent = t.parentElement;
    if (!parent || !isHydrated(parent)) continue;
    if (parent.closest("input,textarea,select,script,style,code,pre,[data-keep-iso]")) continue;
    nodes.push(t);
  }
  for (const t of nodes) {
    // Ô chỉ có 1 từ ngắn (Việc khắc phục, điểm chưa đạt, 2026…): không bẻ từng ký tự khi bảng bị ép hẹp.
    const cell = t.parentElement?.closest("td");
    if (cell && /^\S{2,16}$/.test(t.data.trim()) && (cell.textContent || "").trim().length <= 16) cell.classList.add("umc-nowrap");
    if (t.data.length < 8) continue;
    const m = ISO_DATE.exec(t.data);
    if (m) { t.data = `${m[3]}/${m[2]}/${m[1]}`; t.parentElement?.closest("td")?.classList.add("umc-nowrap"); continue; }
    if (CODE_TEXT.test(t.data)) {
      // Cột mã nhỏ gọn; ô liền sau (thường là tiêu đề) được ưu tiên bề rộng.
      const codeCell = t.parentElement?.closest("td");
      if (codeCell) {
        codeCell.classList.add("umc-nowrap", "umc-code");
        const next = codeCell.nextElementSibling;
        if (next && (next.textContent || "").trim().length > 14) next.classList.add("umc-title");
      }
      continue;
    }
    if (VN_DATE.test(t.data) || DATE_RANGE.test(t.data)) { t.parentElement?.closest("td")?.classList.add("umc-nowrap"); continue; }
    const m2 = ISO_DATETIME.exec(t.data);
    if (m2) {
      const out = m2[4] ? viDateTime(t.data.trim()) : `${m2[1].split("-").reverse().join("/")} ${m2[2]}:${m2[3]}`;
      if (out) t.data = out;
    }
  }
}

// Bước nhanh (chèn cột STT + đổi ngày): chạy NGAY trong callback của MutationObserver (trước lúc vẽ)
// để bảng không "nhảy" cột/chữ sau khi đã hiện - nguyên nhân cảm giác giật khi đổi màn hình.
// Mọi nút "Xuất Excel/Xuất danh sách…" đều thành 1 nút biểu tượng Excel duy nhất (chỉ CSS + title, không đụng nội dung do React quản lý).
const XLSX_LABEL = /^\s*(xuất|tải)\s+(excel|danh sách|báo cáo excel|file excel)/i;
function markExcelButtons(root: ParentNode) {
  for (const el of Array.from(root.querySelectorAll<HTMLElement>("main :is(button,a,summary)"))) {
    if (el.classList.contains("umc-xlsx")) continue;
    const text = (el.textContent || "").trim();
    if (text.length > 40 || !XLSX_LABEL.test(text)) continue;
    el.classList.add("umc-xlsx");
    if (!el.getAttribute("title")) el.setAttribute("title", text.replace(/\s*\(\d+\)\s*$/, ""));
    if (!el.getAttribute("aria-label")) el.setAttribute("aria-label", text);
  }
}

// Mọi nút "Sửa" (không phải nút gửi form) thành nút biểu tượng cây bút gọn; chỉ CSS + title/aria-label.
function markEditButtons(root: ParentNode) {
  for (const el of Array.from(root.querySelectorAll<HTMLElement>("main :is(button,a)"))) {
    if (el.classList.contains("umc-edit")) continue;
    if ((el.textContent || "").trim() !== "Sửa") continue;
    if (el.getAttribute("type") === "submit") continue;
    el.classList.add("umc-edit");
    if (!el.getAttribute("title")) el.setAttribute("title", "Sửa");
    if (!el.getAttribute("aria-label")) el.setAttribute("aria-label", "Sửa");
  }
}

// Mọi nút "Chi tiết / Xem / Xem chi tiết / Mở / Mở hồ sơ" (không phải tab) dùng chung 1 kiểu viên thuốc + nhấp nháy.
const DETAIL_LABEL = /^(chi tiết|xem chi tiết|xem|mở|mở hồ sơ|xem hồ sơ|mở chi tiết)(\s*[▾▸▴▶])?$/i;
function markDetailButtons(root: ParentNode) {
  for (const el of Array.from(root.querySelectorAll<HTMLElement>("main :is(button,a)"))) {
    const text = (el.textContent || "").trim();
    if (text.length > 20 || !DETAIL_LABEL.test(text)) continue;
    if (el.closest('[role="tablist"],.cw-tabs,nav,.modal-card,[class*="tabs"]') || el.getAttribute("role") === "tab" || el.getAttribute("type") === "submit") continue;
    el.classList.add("umc-detail-btn");
    el.classList.toggle("is-open", el.getAttribute("aria-expanded") === "true");
  }
}

export function applyQuickUi(root: ParentNode = document) {
  markDetailButtons(root);
  markExcelButtons(root);
  markEditButtons(root);
  for (const table of Array.from(root.querySelectorAll<HTMLTableElement>("main table"))) ensureStt(table);
  formatIsoTexts(root);
}

// Quyết định bố cục của MỘT bảng: giữ dạng bảng / ép vừa khung (umc-fit) / chuyển thẻ (umc-cards).
// Đánh dấu data-ui-layout để bảng mới xuất hiện được xử lý ngay (không đợi debounce 250ms → không thoáng hiện bảng rộng rồi mới đổi).
function layoutTable(table: HTMLTableElement) {
  if (!isHydrated(table)) return;
  table.setAttribute("data-ui-layout", "1");
  const wrap = table.closest<HTMLElement>(".table-wrap") || table.parentElement;
  if (!wrap) return;
  table.classList.remove("umc-cards", "umc-fit");
  // Bảng tự lo bố cục điện thoại (vd. bảng tiêu chuẩn màn Đánh giá) thì không đổi sang thẻ chung.
  if (table.hasAttribute("data-ui-keep")) return;
  const overflows = () => wrap.scrollWidth > wrap.clientWidth + 2;
  const cols = table.querySelectorAll("thead th").length;
  if (!overflows() || cols < 3) return;
  // Màn hình rộng: thử ép bảng vừa khung (ô được xuống dòng, bỏ min-width) trước khi chuyển sang thẻ.
  if (window.innerWidth > FIT_MIN_VIEWPORT) {
    table.classList.add("umc-fit");
    if (!overflows()) return;
    table.classList.remove("umc-fit");
  }
  // Màn hình rộng: giữ mỗi bản ghi 1 hàng (cho cuộn ngang nếu cần), KHÔNG đổi sang thẻ nhiều cột làm trang dài ra.
  if (window.innerWidth >= 900) return;
  // Ma trận có ô tick (vd phân quyền theo vai trò) giữ dạng bảng: chuyển thẻ làm mất so sánh giữa các cột.
  if (cols < 5 || table.querySelectorAll('tbody input[type="checkbox"]').length >= 3) return;
  labelCells(table);
  table.classList.add("umc-cards");
}

function layoutNewTables(root: ParentNode = document) {
  for (const table of Array.from(root.querySelectorAll<HTMLTableElement>("main table:not([data-ui-layout])"))) layoutTable(table);
}

export function applyResponsiveUi(root: ParentNode = document) {
  applyQuickUi(root);
  for (const table of Array.from(root.querySelectorAll<HTMLTableElement>("main table"))) layoutTable(table);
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
    const main = document.querySelector("main");
    const opts = { childList: true, subtree: true };
    const run = () => { window.clearTimeout(timer); timer = window.setTimeout(() => applyResponsiveUi(), 250); };
    const observer: MutationObserver | null = main ? new MutationObserver(() => {
      // Tắt quan sát khi tự sửa DOM để không tự kích hoạt vòng lặp.
      observer?.disconnect();
      applyQuickUi();
      layoutNewTables();
      observer?.observe(main, opts);
      run();
    }) : null;
    hydrateStart = performance.now();
    applyQuickUi();
    run();
    // Phần chưa hydrate bị bỏ qua ở lượt đầu → thử lại ngắn (≈4s) cho tới khi React hydrate xong.
    let ticks = 0;
    const retry = window.setInterval(() => {
      observer?.disconnect();
      applyQuickUi();
      layoutNewTables();
      if (main && observer) observer.observe(main, opts);
      if (++ticks >= 40) window.clearInterval(retry);
    }, 100);
    window.addEventListener("resize", run);
    if (main && observer) observer.observe(main, opts);
    return () => { window.clearTimeout(timer); window.clearInterval(retry); window.removeEventListener("resize", run); observer?.disconnect(); };
  }, [pathname]);
  return null;
}
