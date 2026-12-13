import { describe, expect, it } from "vitest";
import { mapLimit } from "./bhyt-async";

describe("mapLimit", () => {
  it("giữ đúng thứ tự kết quả dù tác vụ xong lệch nhau", async () => {
    const out = await mapLimit([30, 5, 20, 1], 4, async (ms, i) => { await new Promise((r) => setTimeout(r, ms)); return i; });
    expect(out).toEqual([0, 1, 2, 3]);
  });
  it("không vượt quá giới hạn số tác vụ cùng lúc", async () => {
    let running = 0, peak = 0;
    await mapLimit(Array.from({ length: 12 }, (_, i) => i), 3, async () => { running++; peak = Math.max(peak, running); await new Promise((r) => setTimeout(r, 5)); running--; });
    expect(peak).toBeLessThanOrEqual(3); expect(peak).toBeGreaterThan(1);
  });
  it("danh sách rỗng trả mảng rỗng; lỗi được ném ra", async () => {
    expect(await mapLimit([], 4, async () => 1)).toEqual([]);
    await expect(mapLimit([1, 2], 2, async (x) => { if (x === 2) throw new Error("hỏng"); return x; })).rejects.toThrow("hỏng");
  });
});
