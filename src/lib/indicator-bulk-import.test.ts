import { describe, expect, it } from "vitest";
import { parseIndicatorRows, parseNumberCell } from "./indicator-bulk-import";

const editable = new Map([["kd-1", { recordId: "r1", code: "KD-1" }], ["kd-2", { recordId: "r2", code: "KD-2" }]]);
const H = ["Mã kỳ đo *", "Chỉ số / khoa", "Kỳ đo", "Tử số", "Mẫu số", "Giá trị đo", "Ghi chú"];

describe("parseIndicatorRows", () => {
  it("nhận dòng hợp lệ (tử/mẫu hoặc giá trị đo) và đọc số kiểu Việt", () => {
    const r = parseIndicatorRows([["Mẫu nhập"], H, ["KD-1", "", "", 5, 100, null, "ok"], ["kd-2", "", "", "", "", "12,5", ""]], editable);
    expect(r.results.map((x) => x.errors)).toEqual([[], []]);
    expect(r.results[0].value).toMatchObject({ recordId: "r1", numerator: 5, denominator: 100, comment: "ok" });
    expect(r.results[1].value).toMatchObject({ recordId: "r2", raw: 12.5 });
  });
  it("báo lỗi từng dòng: mã lạ, lặp, số âm, mẫu số 0, thiếu cặp, rỗng", () => {
    const r = parseIndicatorRows([H, ["XX", "", "", 1, 1, "", ""], ["KD-1", "", "", 1, 0, "", ""], ["KD-1", "", "", 1, 2, "", ""], ["KD-2", "", "", -1, 5, "", ""], ["KD-2", "", "", 3, "", "", ""], ["KD-2", "", "", "", "", "", ""]], editable);
    const e = r.results.map((x) => x.errors.join("|"));
    expect(e[0]).toContain("không có trong danh sách");
    expect(e[1]).toContain("Mẫu số phải lớn hơn 0");
    expect(e[2]).toContain("bị lặp");
    expect(e[3]).toContain("Tử số không được âm");
    expect(e[4]).toContain("cùng nhau");
    expect(e[5]).toContain("Chưa có số liệu");
    expect(r.results.every((x) => x.value === null)).toBe(true);
  });
  it("thiếu cột mã kỳ đo thì báo thiếu tiêu đề", () => {
    expect(parseIndicatorRows([["a", "b"]], editable).missing).toEqual(["Mã kỳ đo"]);
  });
  it("parseNumberCell", () => {
    expect(parseNumberCell("98%")).toEqual({ ok: true, value: 98 });
    expect(parseNumberCell("abc").ok).toBe(false);
    expect(parseNumberCell("").value).toBeNull();
  });
});
