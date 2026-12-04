import { describe, expect, it } from "vitest";
import { digestSummary, healthSummary } from "./digest-text";

describe("digest text", () => {
  it("healthSummary returns null when clean", () => {
    expect(healthSummary({ usersNoDepartment: 0, departmentsNoStaff: 0, docsOverdue: 0 })).toBeNull();
    expect(healthSummary({ usersNoDepartment: 2, departmentsNoStaff: 0, docsOverdue: 1 })).toBe("2 tài khoản chưa gán khoa/đơn vị; 1 công văn quá hạn chưa hoàn thành");
  });
  it("digestSummary lists hot spots", () => {
    expect(digestSummary({ openSerious: 1, capaOverdue: 0, docsOverdue: 0, emrGateOpen: 3 })).toContain("1 sự cố nghiêm trọng");
    expect(digestSummary({ openSerious: 0, capaOverdue: 0, docsOverdue: 0, emrGateOpen: 0 })).toContain("Không có");
  });
});
