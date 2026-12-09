import { describe, expect, it } from "vitest";
import { fetchAllIn, fetchAllPages } from "./paging";

const rows = (n: number, off = 0) => Array.from({ length: n }, (_, i) => ({ id: off + i, sequence_no: 100000 - (off + i) }));
describe("đọc nhiều dòng song song", () => {
  it("ghép đủ các trang theo đúng thứ tự, dừng ở trang ngắn", async () => {
    const total = 2500; const calls: number[] = [];
    const r = await fetchAllPages(async (from) => { calls.push(from); return { data: from >= total ? [] : rows(Math.min(1000, total - from), from), error: null }; });
    expect(r.data).toHaveLength(total); expect(r.data[0].id).toBe(0); expect(r.data[2499].id).toBe(2499); expect(r.error).toBeNull();
    expect(new Set(calls).size).toBe(calls.length); // không đọc trùng trang
  });
  it("đúng khi tổng là bội của 1.000 (trang cuối đầy rồi trang rỗng)", async () => {
    const r = await fetchAllPages(async (from) => ({ data: from >= 2000 ? [] : rows(1000, from), error: null }));
    expect(r.data).toHaveLength(2000);
  });
  it("trả lỗi ngay khi một trang lỗi", async () => {
    const r = await fetchAllPages(async (from) => from === 1000 ? { data: null, error: { message: "x" } } : { data: rows(1000, from), error: null });
    expect(r.error?.message).toBe("x");
  });
  it("chia id thành đoạn song song và sắp theo sequence_no", async () => {
    const ids = Array.from({ length: 2026 }, (_, i) => `id${i}`); let maxInFlight = 0, inFlight = 0;
    const r = await fetchAllIn(ids, async (chunk) => { inFlight++; maxInFlight = Math.max(maxInFlight, inFlight); await new Promise(res => setTimeout(res, 2)); inFlight--; return { data: chunk.map(id => ({ id, sequence_no: Number(id.slice(2)) })), error: null }; });
    expect(r.data).toHaveLength(2026); expect(r.data[0].sequence_no).toBe(0); expect(r.data[2025].sequence_no).toBe(2025);
    expect(maxInFlight).toBeGreaterThan(1); expect(maxInFlight).toBeLessThanOrEqual(8);
  });
});
