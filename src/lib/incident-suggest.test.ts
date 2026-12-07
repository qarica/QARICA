import { describe, expect, it } from "vitest";
import { suggestIncidentClassification as s } from "./incident-suggest";

describe("suggestIncidentClassification", () => {
  it("không gợi ý mức khi mô tả không có dấu hiệu", () => {
    expect(s("Người bệnh quên mang theo giấy tờ").harm).toBeNull();
  });
  it("gợi ý Nặng khi có dấu hiệu nghiêm trọng, đọc được tiếng Việt có dấu", () => {
    const r = s("Người bệnh ngừng tim sau khi tiêm thuốc, phải hồi sức");
    expect(r.harm).toBe("SEVERE");
    expect(r.harmReason).toContain("ngung tim");
  });
  it("gợi ý Trung bình và nhận chủ đề", () => {
    const r = s("Điều dưỡng bị kim đâm vào tay khi thu gom vật sắc nhọn");
    expect(r.harm).toBe("MODERATE");
    expect(r.topics).toContain("Phơi nhiễm nghề nghiệp / kim đâm");
  });
  it("nhận chủ đề thuốc và ngã", () => {
    expect(s("Phát nhầm thuốc cho giường 12").topics).toContain("Thuốc / dùng thuốc");
    expect(s("Người bệnh ngã khỏi giường lúc 2h").topics).toContain("Ngã người bệnh");
  });
  it("không nhầm từ chứa 'nga' trong từ khác", () => {
    expect(s("Người bệnh đang ngắm cảnh ở sảnh").topics).not.toContain("Ngã người bệnh");
  });
});
