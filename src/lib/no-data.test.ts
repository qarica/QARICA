import { describe, expect, it } from "vitest";
import { NO_DATA_TEXT, percentOrNull, percentText } from "./no-data";

describe("no-data percent helpers", () => {
  it("returns null / dash when the denominator is zero", () => {
    expect(percentOrNull(0, 0)).toBeNull();
    expect(percentText(0, 0)).toBe(NO_DATA_TEXT);
  });
  it("still shows a real 0% when there is data", () => {
    expect(percentOrNull(0, 5)).toBe(0);
    expect(percentText(0, 5)).toBe("0%");
  });
  it("rounds normal percentages", () => {
    expect(percentText(2, 3)).toBe("67%");
  });
});
