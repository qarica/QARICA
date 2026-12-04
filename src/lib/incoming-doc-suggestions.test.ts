import { describe, expect, it } from "vitest";
import { docReminderMilestone, suggestForDocument } from "./incoming-doc-suggestions";

describe("incoming doc suggestions", () => {
  it("matches keywords", () => {
    expect(suggestForDocument("Tập huấn và báo cáo kết quả").map((x) => x.key)).toEqual(["training", "report"]);
    expect(suggestForDocument("Thông báo nghỉ lễ")).toEqual([]);
  });
  it("milestones", () => {
    expect(docReminderMilestone(7)).toBe(7);
    expect(docReminderMilestone(5)).toBeNull();
  });
});
