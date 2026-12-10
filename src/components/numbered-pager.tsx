"use client";

// Phân trang kiểu trang tìm kiếm: nút số trang (1 2 3 … n), trang hiện tại nổi bật, kèm Trước/Sau.
export function pageList(page: number, pages: number): (number | "gap")[] {
  const set = new Set<number>([1, pages, page - 2, page - 1, page, page + 1, page + 2]);
  const nums = Array.from(set).filter((n) => n >= 1 && n <= pages).sort((x, y) => x - y);
  const out: (number | "gap")[] = [];
  nums.forEach((n, i) => { if (i && n - nums[i - 1] > 1) out.push("gap"); out.push(n); });
  return out;
}
export function NumberedPager({ page, total, pageSize, onPage }: { page: number; total: number; pageSize: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="tc-pager">
      <span>{total} kết quả · trang {page}/{pages}</span>
      <button type="button" className="button small secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}>Trước</button>
      {pageList(page, pages).map((n, i) => n === "gap"
        ? <span key={`g${i}`} className="tc-pager-gap" aria-hidden="true">…</span>
        : <button type="button" key={n} className={`button small ${n === page ? "primary" : "secondary"}`} aria-current={n === page ? "page" : undefined} aria-label={`Trang ${n}`} onClick={() => onPage(n)}>{n}</button>)}
      <button type="button" className="button small secondary" disabled={page >= pages} onClick={() => onPage(page + 1)}>Sau</button>
    </div>
  );
}

// Số kết quả đặt phía TRÊN danh sách (ngay dưới ô lọc) để nhìn nhanh, không phải kéo xuống cuối trang.
export function ResultCount({ total, loading }: { total: number; loading?: boolean }) {
  return <p className="result-count" role="status" aria-live="polite">{loading && !total ? "Đang tải…" : <><strong>{total.toLocaleString("vi-VN")}</strong> kết quả</>}</p>;
}
