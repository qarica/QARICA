// Đọc nhiều dòng từ PostgREST (trần 1.000 dòng/lần) mà KHÔNG nối đuôi từng trang: các trang/đoạn chạy song song
// theo lô, nên một đợt TCCS (2.026 tiêu chí) tốn vài vòng gọi thay vì hàng chục vòng tuần tự.
type PageResult = { data: any[] | null; error: any };
const PAGE = 1000;

export async function fetchAllPages(page: (from: number, to: number) => PromiseLike<PageResult>, batch = 4): Promise<{ data: any[]; error: any }> {
  const out: any[] = [];
  for (let start = 0; ; start += batch) {
    const results = await Promise.all(Array.from({ length: batch }, (_, i) => page((start + i) * PAGE, (start + i) * PAGE + PAGE - 1)));
    for (const r of results) {
      if (r.error) return { data: out, error: r.error };
      out.push(...(r.data ?? []));
    }
    if ((results[results.length - 1].data?.length ?? 0) < PAGE) break; // trang cuối ngắn → hết dữ liệu
  }
  return { data: out, error: null };
}

// `.in()` bị giới hạn độ dài URL → chia id thành đoạn ≤ size, chạy song song theo lô `concurrency`.
export async function fetchAllIn(ids: string[], page: (ids: string[], from: number, to: number) => PromiseLike<PageResult>, size = 100, concurrency = 8): Promise<{ data: any[]; error: any }> {
  const chunks: string[][] = [];
  for (let i = 0; i < ids.length; i += size) chunks.push(ids.slice(i, i + size));
  const out: any[] = [];
  for (let i = 0; i < chunks.length; i += concurrency) {
    const results = await Promise.all(chunks.slice(i, i + concurrency).map(c => page(c, 0, PAGE - 1)));
    for (const r of results) {
      if (r.error) return { data: out, error: r.error };
      out.push(...(r.data ?? []));
    }
  }
  out.sort((x, y) => (x.sequence_no ?? 0) - (y.sequence_no ?? 0));
  return { data: out, error: null };
}
