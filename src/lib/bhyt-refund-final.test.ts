import { describe, expect, it } from "vitest";
import { cleanFinalLines, matchFinalFile, refundByOwner } from "./bhyt-refund-final";

const row = (id: string, line: string, case_ref: string, item_code: string, review_date: string, extra: Record<string, unknown> = {}) => ({ id, batch_id: "B", line_id: line, case_ref, item_code, review_date, ...extra });

describe("khớp file chốt BHXH với dòng của lô", () => {
  it("khớp theo mã ca + mã mục, không phân biệt hoa thường; mỗi dòng file khớp một dòng lô", () => {
    const rows = [row("1", "R0.3-a", "LK1", "A", "2026-09-01"), row("2", "R0.3-a", "LK1", "A", "2026-09-01"), row("3", "R0.4-b", "LK2", "B", "2026-09-01")];
    const m = matchFinalFile(rows, [{ case_ref: "lk1", item_code: "a", dates: [], refused_amount: 7 }, { case_ref: "LK1", item_code: "A", dates: [], refused_amount: 9 }]);
    expect(m.agree.map((g) => [g.rows.map((r) => r.id), g.amount])).toEqual([[["1", "2"], 7]]);
    expect(m.disagree.map((g) => g.rows[0].id)).toEqual(["3"]);
    expect(m.unmatched).toHaveLength(1); // dòng file trùng lần hai không có dòng lô nào để khớp
  });
  it("cùng mã ca + mã mục nhiều dòng: phân biệt bằng ngày; không ngày nào trùng thì không đoán", () => {
    const rows = [row("1", "R0.3-a", "LK1", "A", "2026-09-01"), row("2", "R0.4-b", "LK1", "A", "2026-09-02")];
    let m = matchFinalFile(rows, [{ case_ref: "LK1", item_code: "A", dates: ["2026-09-02"], refused_amount: null }]);
    expect(m.agree.map((g) => g.rows[0].id)).toEqual(["2"]);
    m = matchFinalFile(rows, [{ case_ref: "LK1", item_code: "A", dates: ["2026-09-05"], refused_amount: null }]);
    expect(m.agree).toHaveLength(0);
    expect(m.unmatched).toHaveLength(1);
    // Sau khi một dòng đã khớp, dòng còn lại là ứng viên duy nhất.
    m = matchFinalFile(rows, [{ case_ref: "LK1", item_code: "A", dates: ["2026-09-01"], refused_amount: null }, { case_ref: "LK1", item_code: "A", dates: [], refused_amount: null }]);
    expect(m.agree.map((g) => g.rows[0].id)).toEqual(["1", "2"]);
  });
  it("làm sạch dữ liệu gửi lên", () => {
    expect(cleanFinalLines([{ case_ref: " LK1 ", item_code: "A", dates: ["2026-09-01T07:00", "x"], refused_amount: -5 }, { case_ref: "", item_code: "B" }, "rác", null])).toEqual([{ case_ref: "LK1", item_code: "A", dates: ["2026-09-01"], refused_amount: null }]);
    expect(cleanFinalLines("không phải mảng")).toEqual([]);
  });
});

describe("quy tiền xuất toán theo đối tượng", () => {
  const rows = [
    row("1", "R0.3-a", "LK1", "A", "d", { refund_decision: "AGREE", line_amount: 100, department_id: "K1", ordering_staff_code: "BS01" }),
    row("2", "R0.3-a", "LK1", "A", "d", { refund_decision: "AGREE", line_amount: 100, department_id: "K1", ordering_staff_code: "bs01" }),
    row("3", "R0.4-b", "LK2", "B", "d", { refund_decision: "AGREE", line_amount: 300, department_id: null, ordering_staff_code: "BS01" }),
    row("4", "R0.5-c", "LK3", "C", "d", { refund_decision: "DISAGREE", line_amount: 999, department_id: "K1", ordering_staff_code: "BS01" }),
    row("5", "R0.6-d", "LK4", "D", "d", { refund_decision: "AGREE", line_amount: null, amount_at_risk: null, department_id: "K2", ordering_staff_code: "BS02" }),
  ];
  it("chỉ tính dòng Đồng ý, mỗi dòng file một lần; dòng không rõ đối tượng ở cuối", () => {
    expect(refundByOwner(rows, "department").map((o) => [o.key, o.lines, o.amount, o.no_amount_lines])).toEqual([["K1", 1, 100, 0], ["K2", 1, 0, 1], [null, 1, 300, 0]]);
    expect(refundByOwner(rows, "ordering").map((o) => [o.key, o.code, o.lines, o.amount])).toEqual([["bs01", "BS01", 2, 400], ["bs02", "BS02", 1, 0]]);
    expect(refundByOwner(rows, "performing").map((o) => [o.key, o.lines, o.amount])).toEqual([[null, 3, 400]]);
  });
});
