/** Chạy fn trên từng phần tử với tối đa `limit` tác vụ cùng lúc; kết quả giữ ĐÚNG thứ tự đầu vào (nên áp dụng kết quả như khi chạy tuần tự). Một tác vụ lỗi thì lỗi chung được ném ra như Promise.all. */
export async function mapLimit<T, R>(items: readonly T[], limit: number, fn: (item: T, index: number) => PromiseLike<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (true) {
      const i = next++;
      if (i >= items.length) return;
      out[i] = await fn(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, worker));
  return out;
}

/**
 * Tải ĐỦ mọi dòng của một truy vấn Supabase bằng phân trang range() (PostgREST mặc định cắt ở 1000 dòng, và .limit(n) cắt im lặng).
 * `build(from, to)` phải trả truy vấn ĐÃ có `.order(<khóa duy nhất>)` để thứ tự xác định giữa các trang.
 * Lỗi bất kỳ → ném "Không tải được <nhãn>." (không trả kết quả như thể đã kiểm tra đủ). Dừng khi trang ngắn hơn pageSize.
 */
export async function fetchAllRows<T>(label: string, build: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>, pageSize = 1000, maxPages = 2000): Promise<T[]> {
  const out: T[] = [];
  for (let page = 0; page < maxPages; page++) {
    const { data, error } = await build(page * pageSize, page * pageSize + pageSize - 1);
    if (error) throw new Error(`Không tải được ${label}.`);
    const rows = data ?? [];
    out.push(...rows);
    if (rows.length < pageSize) return out;
  }
  throw new Error(`Không tải được ${label}: vượt giới hạn số trang an toàn.`);
}
