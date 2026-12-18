import { describe, expect, it } from "vitest";
import { approveBlocker, batchHasRefund, decideBlocker, isDataWarning, lineDecision, lineRefundAmount, refundRows, refundSummary, type RefundRow } from "./bhyt-refund";

const B = "11111111-1111-1111-1111-111111111111";
const row = (id: string, line: string, extra: Partial<RefundRow> = {}): RefundRow => ({ id, batch_id: B, line_id: line, ...extra });

describe("lựa chọn xuất toán theo dòng", () => {
  it("cả dòng cùng một lựa chọn mới tính; lệch nhau hoặc chưa chọn là chưa chọn", () => {
    expect(lineDecision([row("a", "R0.3-x", { refund_decision: "AGREE" }), row("b", "R0.3-x", { refund_decision: "AGREE" })])).toBe("AGREE");
    expect(lineDecision([row("a", "R0.3-x", { refund_decision: "AGREE" }), row("b", "R0.3-x", { refund_decision: "DISAGREE" })])).toBeNull();
    expect(lineDecision([row("a", "R0.3-x", { refund_decision: "AGREE" }), row("b", "R0.3-x")])).toBeNull();
    expect(lineDecision([row("a", "R0.3-x", { refund_decision: "KHAC" })])).toBeNull();
  });
  it("tiền dòng lấy từ tiền của dòng file, không cộng theo số quy tắc bắt", () => {
    expect(lineRefundAmount([row("a", "R0.3-x", { line_amount: 150000, amount_at_risk: 150000 }), row("b", "R0.3-x", { line_amount: 150000, amount_at_risk: 20000 })])).toBe(150000);
    // Dòng nhập trước khi có tiền dòng: lấy tiền nguy cơ lớn nhất.
    expect(lineRefundAmount([row("a", "R0.3-x", { amount_at_risk: 20000 }), row("b", "R0.3-x", { amount_at_risk: 50000 })])).toBe(50000);
    expect(lineRefundAmount([row("a", "R0.3-x")])).toBeNull();
  });
  it("tổng hợp lô: mỗi dòng file tính một lần", () => {
    const s = refundSummary([
      row("a", "R0.3-x", { refund_decision: "AGREE", line_amount: 150000 }),
      row("b", "R0.3-x", { refund_decision: "AGREE", line_amount: 150000 }),
      row("c", "R0.4-y", { refund_decision: "AGREE" }),
      row("d", "R0.5-z", { refund_decision: "DISAGREE", line_amount: 80000 }),
      row("e", "R0.6-w", { line_amount: 50000 }),
    ]);
    expect(s).toEqual({ lines: 4, agree_lines: 2, agree_amount: 150000, agree_no_amount_lines: 1, disagree_lines: 1, undecided_lines: 1 });
  });
});

describe("duyệt cả lô", () => {
  const done = { lines: 2, agree_lines: 1, agree_amount: 1000, agree_no_amount_lines: 0, disagree_lines: 1, undecided_lines: 0 };
  it("chỉ lô BHXH gửi chính thức có xuất toán", () => {
    expect(batchHasRefund("QUARTERLY")).toBe(true);
    expect(batchHasRefund("TOPIC")).toBe(true);
    expect(batchHasRefund("INSPECTION")).toBe(true);
    expect(batchHasRefund("SELF_CHECK")).toBe(false);
    expect(batchHasRefund("PRE_NOTICE")).toBe(false);
  });
  it("duyệt được khi mọi dòng đã chọn; còn dòng chưa chọn, đã duyệt hoặc lô xem lỗi thì không", () => {
    expect(approveBlocker("QUARTERLY", null, done)).toBeNull();
    expect(approveBlocker("QUARTERLY", null, { ...done, undecided_lines: 3 })).toMatch(/Còn 3 dòng chưa chọn/);
    expect(approveBlocker("QUARTERLY", "2026-12-18T10:00:00Z", done)).toMatch(/đã duyệt/);
    expect(approveBlocker("PRE_NOTICE", null, done)).toMatch(/chỉ để xem lỗi/);
    expect(approveBlocker("QUARTERLY", null, { ...done, lines: 0, agree_lines: 0, disagree_lines: 0 })).toMatch(/không có dòng/);
  });
  it("lô đã duyệt bị khóa, không đổi lựa chọn", () => {
    expect(decideBlocker("QUARTERLY", null)).toBeNull();
    expect(decideBlocker("QUARTERLY", "2026-12-18T10:00:00Z")).toMatch(/Mở lại lô/);
    expect(decideBlocker("SELF_CHECK", null)).toMatch(/chỉ để xem lỗi/);
  });
});

describe("cảnh báo dữ liệu (DQ_*) tách khỏi xuất toán", () => {
  it("dòng chỉ có cảnh báo dữ liệu không tính vào số dòng, dòng chưa chọn hay tiền", () => {
    expect(isDataWarning("DQ_TREAT_DAYS_MISMATCH")).toBe(true);
    expect(isDataWarning("HD_WITH_HDF_SAME_DAY")).toBe(false);
    expect(isDataWarning(null)).toBe(false);
    const rows = [
      row("a", "R0.3-x", { rule_code: "DQ_TREAT_DAYS_MISMATCH" }),
      row("b", "R0.4-y", { rule_code: "HD_WITH_HDF_SAME_DAY", refund_decision: "AGREE", line_amount: 588500 }),
      row("c", "R0.4-y", { rule_code: "DQ_TREAT_DAYS_MISMATCH" }),
    ];
    expect(refundSummary(rows)).toMatchObject({ lines: 1, agree_lines: 1, agree_amount: 588500, undecided_lines: 0 });
    expect(refundRows(rows).map((r) => r.id)).toEqual(["b"]);
    expect(approveBlocker("QUARTERLY", null, refundSummary(rows))).toBeNull();
  });
});
