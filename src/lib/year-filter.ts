// Bộ lọc "Năm" riêng của từng trang (khác "Năm làm việc" toàn cục): mặc định KHÔNG lọc (Tất cả), để dữ liệu dùng liên năm
// (minh chứng, lớp đào tạo chưa lên kế hoạch...) không biến mất khi sang năm mới.
export function parseYearFilter(raw: string | string[] | undefined | null): number | null {
  const v = Array.isArray(raw) ? raw[0] : raw;
  if (!v || !/^\d{4}$/.test(v)) return null;
  const n = Number(v);
  return n >= 2000 && n <= 2200 ? n : null;
}

/** Khoảng [start, end) theo giờ Việt Nam cho cột timestamp; startDate/endDate cho cột date (end là ngày cuối cùng của năm). */
export function yearBounds(year: number) {
  return {
    start: `${year}-01-01T00:00:00+07:00`,
    end: `${year + 1}-01-01T00:00:00+07:00`,
    startDate: `${year}-01-01`,
    endDate: `${year}-12-31`,
  };
}
