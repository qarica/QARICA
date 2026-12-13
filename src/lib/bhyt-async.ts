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
