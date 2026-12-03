"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

/** Ô chọn "Năm" riêng của trang: Tất cả (mặc định) hoặc một năm; đặt trong URL (?year=) nên giữ được khi tải lại/chia sẻ. */
export function YearFilter({ value, label = "Năm" }: { value: number | null; label?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const now = new Date().getFullYear();
  const years = Array.from({ length: 7 }, (_, i) => now + 1 - i);
  if (value && !years.includes(value)) years.push(value);
  years.sort((a, b) => b - a);
  function change(next: string) {
    const q = new URLSearchParams(params.toString());
    if (next) q.set("year", next);
    else q.delete("year");
    const qs = q.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  }
  return (
    <label className="year-select-wrap" title={`Lọc theo ${label.toLowerCase()} của bản ghi (Tất cả = không lọc)`}>
      <span>{label}</span>
      <select value={value ?? ""} onChange={(e) => change(e.target.value)} aria-label={`Lọc theo ${label.toLowerCase()}`}>
        <option value="">Tất cả</option>
        {years.map((y) => <option key={y} value={y}>{y}</option>)}
      </select>
    </label>
  );
}
