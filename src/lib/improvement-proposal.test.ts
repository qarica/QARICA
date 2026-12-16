import { describe, expect, it } from "vitest";
import { PROPOSAL_SOURCES, priorityLevel, priorityTotal, proposalSourceLabel, validScore } from "./improvement-proposal";

describe("proposalSourceLabel", () => {
  it("đổi mã sang nhãn tiếng Việt", () => {
    expect(proposalSourceLabel("INCIDENT")).toBe("Sự cố y khoa");
    expect(proposalSourceLabel("staff_idea")).toBe("Ý tưởng của nhân viên");
  });
  it("giữ nguyên chữ tự do của hồ sơ cũ", () => {
    expect(proposalSourceLabel("Họp giao ban khoa")).toBe("Họp giao ban khoa");
    expect(proposalSourceLabel("  ")).toBeNull();
    expect(proposalSourceLabel(null)).toBeNull();
  });
  it("mã nguồn không trùng", () => {
    expect(new Set(PROPOSAL_SOURCES.map((s) => s.value)).size).toBe(PROPOSAL_SOURCES.length);
  });
});

describe("chấm điểm ưu tiên", () => {
  it("chỉ nhận số nguyên 1-5", () => {
    expect(validScore(1)).toBe(1);
    expect(validScore("5")).toBe(5);
    expect(validScore(0)).toBeNull();
    expect(validScore(6)).toBeNull();
    expect(validScore(2.5)).toBeNull();
    expect(validScore("")).toBeNull();
  });
  it("tổng điểm cần đủ 3 tiêu chí", () => {
    expect(priorityTotal({ priority_impact: 5, priority_feasibility: 4, priority_urgency: 3 })).toBe(12);
    expect(priorityTotal({ priority_impact: 5, priority_feasibility: 4 })).toBeNull();
    expect(priorityTotal(null)).toBeNull();
  });
  it("phân mức theo ngưỡng 12 và 8", () => {
    expect(priorityLevel(15)?.code).toBe("HIGH");
    expect(priorityLevel(12)?.code).toBe("HIGH");
    expect(priorityLevel(11)?.code).toBe("MEDIUM");
    expect(priorityLevel(8)?.code).toBe("MEDIUM");
    expect(priorityLevel(7)?.code).toBe("LOW");
    expect(priorityLevel(3)?.code).toBe("LOW");
    expect(priorityLevel(null)).toBeNull();
  });
});
