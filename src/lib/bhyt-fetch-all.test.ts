import { describe, expect, it } from "vitest";
import { fetchAllRows } from "./bhyt-async";

const table = (n: number) => Array.from({ length: n }, (_, i) => ({ id: i }));
const source = (rows: { id: number }[], failAt = -1) => {
  let calls = 0;
  return { calls: () => calls, build: async (from: number, to: number) => { calls++; if (calls - 1 === failAt) return { data: null, error: { message: "x" } }; return { data: rows.slice(from, to + 1), error: null }; } };
};

describe("fetchAllRows – không cắt im lặng", () => {
  it("tải đủ 2.500 dòng qua 3 trang, đúng thứ tự", async () => {
    const s = source(table(2500));
    const out = await fetchAllRows("x", s.build, 1000);
    expect(out).toHaveLength(2500); expect(out[2499].id).toBe(2499); expect(s.calls()).toBe(3);
  });
  it("đúng bội số kích thước trang vẫn kiểm trang kế tiếp", async () => {
    const s = source(table(2000));
    expect(await fetchAllRows("x", s.build, 1000)).toHaveLength(2000); expect(s.calls()).toBe(3);
  });
  it("bảng rỗng → mảng rỗng", async () => { expect(await fetchAllRows("x", source([]).build)).toEqual([]); });
  it("một trang lỗi → ném lỗi rõ, không trả kết quả thiếu", async () => {
    await expect(fetchAllRows("danh mục giá", source(table(2500), 1).build, 1000)).rejects.toThrow("Không tải được danh mục giá.");
  });
});
