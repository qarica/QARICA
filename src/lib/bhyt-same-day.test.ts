import { describe, expect, it } from "vitest";
import type { ReviewLine } from "./bhyt-review-engine";
import { doneDay, sameDoneDay, sameDoneDayOrUnknown } from "./bhyt-same-day";
import { runNoticeChecks } from "./bhyt-notice-rules";

const L = (order_date: string | null, exec_date: string | null = null, item_name = "x"): ReviewLine => ({
  case_ref: "A", item_code: item_name, item_name, order_date, exec_date, department: null, icd: null, quantity: 1, unit_price: 1, amount: 1,
});

describe("cùng ngày theo ngày thực hiện (NGAY_TH_YL)", () => {
  it("cả hai có ngày thực hiện: so ngày thực hiện, bỏ qua ngày y lệnh", () => {
    expect(sameDoneDay(L("2026-06-04", "2026-06-05"), L("2026-06-05", "2026-06-05"))).toBe(true);
    expect(sameDoneDay(L("2026-06-04", "2026-06-04"), L("2026-06-04", "2026-06-05"))).toBe(false);
  });
  it("thiếu ngày thực hiện ở một dòng: so ngày y lệnh của cả hai", () => {
    expect(sameDoneDay(L("2026-06-04", "2026-06-05"), L("2026-06-04"))).toBe(true);
    expect(sameDoneDay(L("2026-06-04"), L(null))).toBe(false);
    expect(sameDoneDayOrUnknown(L("2026-06-04"), L(null))).toBe(true);
    expect(sameDoneDayOrUnknown(L("2026-06-04", "2026-06-04"), L("2026-06-04", "2026-06-05"))).toBe(false);
  });
  it("ngày dùng để gom: ngày thực hiện, không có thì ngày y lệnh", () => {
    expect(doneDay(L("2026-06-04", "2026-06-05"))).toBe("2026-06-05");
    expect(doneDay(L("2026-06-04"))).toBe("2026-06-04");
    expect(doneDay(L(null))).toBeNull();
  });
  it("quy tắc siêu âm tuyến giáp + hạch cổ theo ngày thực hiện", () => {
    const r = (a: ReviewLine, b: ReviewLine) => runNoticeChecks([a, b]).map((f) => f.rule_code);
    expect(r(L("2026-03-01", "2026-03-02", "Siêu âm tuyến giáp"), L("2026-03-02", "2026-03-02", "Siêu âm hạch vùng cổ"))).toEqual(["THYROID_US_WITH_NECK_US"]);
    expect(r(L("2026-03-02", "2026-03-02", "Siêu âm tuyến giáp"), L("2026-03-02", "2026-03-03", "Siêu âm hạch vùng cổ"))).toEqual([]);
  });
});
