import { describe, expect, it } from "vitest";
import { FEEDBACK_CHANNELS, FEEDBACK_TYPES, feedbackChannelLabel, feedbackTypeLabel } from "./feedback-taxonomy";
import { getDomainCreateSpec } from "./domain-create-spec";

describe("danh mục phản ánh", () => {
  it("nhãn tiếng Việt; giá trị cũ/rỗng không gây lỗi", () => {
    expect(feedbackTypeLabel("COMPLAINT")).toBe("Khiếu nại / Phản ánh tiêu cực");
    expect(feedbackTypeLabel(null)).toBe("Chưa phân loại");
    expect(feedbackTypeLabel("GIA_TRI_CU")).toBe("GIA_TRI_CU");
    expect(feedbackChannelLabel(undefined)).toBe("-");
    expect(FEEDBACK_TYPES.length).toBeGreaterThan(2);
    expect(FEEDBACK_CHANNELS.length).toBeGreaterThan(3);
  });
  it("form ghi nhận phản ánh dùng danh sách chọn, không nhập chữ tự do", () => {
    const f = getDomainCreateSpec("FEEDBACK")!.fields;
    expect(f.find((x) => x.key === "feedback_type")?.type).toBe("select");
    expect(f.find((x) => x.key === "source_channel")?.type).toBe("select");
  });
});
