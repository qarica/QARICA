import { describe, expect, it } from "vitest";
import { isSnoozed, nextMorning, pruneSnooze } from "./notification-snooze";

describe("notification snooze", () => {
  it("bỏ mục đã hết hạn hoãn", () => {
    expect(pruneSnooze({ a: 100, b: 300, c: NaN as unknown as number }, 200)).toEqual({ b: 300 });
  });
  it("isSnoozed chỉ đúng khi còn hạn", () => {
    expect(isSnoozed({ a: 300 }, "a", 200)).toBe(true);
    expect(isSnoozed({ a: 100 }, "a", 200)).toBe(false);
    expect(isSnoozed({}, "a", 200)).toBe(false);
  });
  it("nextMorning là 8h sáng ngày hôm sau, sau thời điểm hiện tại", () => {
    const now = new Date(2026, 11, 3, 15, 30).getTime();
    const t = new Date(nextMorning(now));
    expect(t.getDate()).toBe(4);
    expect(t.getHours()).toBe(8);
    expect(t.getTime()).toBeGreaterThan(now);
  });
});
