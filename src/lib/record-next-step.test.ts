import { describe, expect, it } from "vitest";
import { suggestNextSteps } from "./record-next-step";

const base = { today: "2026-12-03" };

describe("gợi ý bước kế tiếp cho hồ sơ", () => {
  it("Điểm chưa đạt chưa có CAPA/RCA thì gợi ý tạo CAPA", () => {
    const s = suggestNextSteps({ ...base, recordType: "FINDING", workflowStatus: "CONFIRMED", hasLinkedCapa: false });
    expect(s.some((x) => x.text.includes("CAPA"))).toBe(true);
  });
  it("không gợi ý khi chưa biết có CAPA hay chưa (null)", () => {
    expect(suggestNextSteps({ ...base, recordType: "FINDING", workflowStatus: "CONFIRMED", hasLinkedCapa: null })).toEqual([]);
  });
  it("CAPA chưa RCA (đã qua nháp) thì nhắc RCA; còn nháp thì chưa nhắc", () => {
    expect(suggestNextSteps({ ...base, recordType: "CAPA", workflowStatus: "IN_PROGRESS", hasRca: false }).some((x) => x.text.includes("RCA"))).toBe(true);
    expect(suggestNextSteps({ ...base, recordType: "CAPA", workflowStatus: "DRAFT", hasRca: false })).toEqual([]);
  });
  it("hạn trong 7 ngày thì nhắc, quá hạn thì báo đỏ, xa hạn thì im", () => {
    expect(suggestNextSteps({ ...base, recordType: "CAPA", workflowStatus: "IN_PROGRESS", hasRca: true, dueDate: "2026-12-08" })[0].tone).toBe("warn");
    const late = suggestNextSteps({ ...base, recordType: "CAPA", workflowStatus: "IN_PROGRESS", hasRca: true, dueDate: "2026-11-30" });
    expect(late[0].tone).toBe("danger");
    expect(late[0].text).toContain("3 ngày");
    expect(suggestNextSteps({ ...base, recordType: "CAPA", workflowStatus: "IN_PROGRESS", hasRca: true, dueDate: "2027-02-01" })).toEqual([]);
  });
  it("hồ sơ đã đóng thì không gợi ý gì", () => {
    expect(suggestNextSteps({ ...base, recordType: "CAPA", workflowStatus: "CLOSED", hasRca: false, dueDate: "2020-01-01" })).toEqual([]);
  });
  it("chưa có người phụ trách thì nhắc gán", () => {
    expect(suggestNextSteps({ ...base, recordType: "RISK", workflowStatus: "OPEN", hasOwner: false })[0].text).toContain("người phụ trách");
  });
  it("Điểm chưa đạt đã chuyển thành CAPA (ESCALATED_TO_CAPA) thì không gợi ý tạo CAPA lần nữa", () => {
    expect(suggestNextSteps({ ...base, recordType: "FINDING", workflowStatus: "ESCALATED_TO_CAPA", hasLinkedCapa: false })).toEqual([]);
  });
  it("CAPA ở ROOT_CAUSE_ANALYSIS và EFFECTIVE có gợi ý đúng bước", () => {
    expect(suggestNextSteps({ ...base, recordType: "CAPA", workflowStatus: "ROOT_CAUSE_ANALYSIS", hasRca: false }).some((x) => x.text.includes("nguyên nhân gốc"))).toBe(true);
    expect(suggestNextSteps({ ...base, recordType: "CAPA", workflowStatus: "EFFECTIVE", hasRca: true }).some((x) => x.text.includes("đóng CAPA"))).toBe(true);
  });
});
