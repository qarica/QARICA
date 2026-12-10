import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { detectFileKind, looksLikeInsurerFlagged } from "./bhyt-file-detect";
import { parseFlaggedLines } from "./bhyt-review-engine";

describe("một đầu vào tự nhận diện loại file", () => {
  it("dòng HIS", () => expect(detectFileKind([{ sheet: "S", rows: [["MA_LK", "MA_BN", "MA_CP", "TEN_CP", "NGAY_YL"], ["L1", "B1", "24.0001.1714", "x", "20260101"]] }])).toBe("LINES"));
  it("thư viện chuyên đề", () => expect(detectFileKind([{ sheet: "S", rows: [["Mã chuyên đề", "Tên chuyên đề", "Mã chi phí"], ["XN.KC.0006", "HbA1c lặp", "24.0001.1714"]] }])).toBe("TOPICS"));
  it("không nhận ra", () => expect(detectFileKind([{ sheet: "S", rows: [["a", "b"], ["1", "2"]] }])).toBe("UNKNOWN"));
  it("giao diện chỉ còn một ô chọn file", () => {
    const ui = readFileSync("src/components/bhyt-review-client.tsx", "utf8");
    expect(ui.match(/type="file"/g)?.length).toBe(1);
    expect(readFileSync("src/components/bhyt-topics-panel.tsx", "utf8")).not.toContain('type="file"');
  });

  const lines = [["MA_LK", "MA_BN", "MA_CP", "TEN_CP"], ["L1", "B1", "24.0001.1714", "x"]];
  const withNote = [["BHXH nêu: xét nghiệm lặp"], ...lines];
  it("nhiều sheet đặt tên theo chuyên đề → file BHXH báo lỗi (suy đoán, cho đổi lại)", () => {
    expect(detectFileKind([{ sheet: "Bang 1", rows: lines }, { sheet: "Bang 2", rows: lines }, { sheet: "Bang 3", rows: lines }])).toBe("INSURER");
    expect(detectFileKind([{ sheet: "XN lặp", rows: withNote }, { sheet: "Chuyển giá", rows: withNote }])).toBe("INSURER");
  });
  it("một sheet hoặc sheet đặt tên chung → vẫn là file dòng HIS", () => {
    expect(looksLikeInsurerFlagged([{ sheet: "Sheet1", rows: lines }])).toBe(false);
    expect(looksLikeInsurerFlagged([{ sheet: "Sheet1", rows: lines }, { sheet: "Sheet2", rows: lines }])).toBe(false);
    expect(detectFileKind([{ sheet: "Dữ liệu", rows: lines }])).toBe("LINES");
  });
  it("file BHXH báo lỗi giữ mã người bệnh để dò lại trên HIS", () => {
    expect(parseFlaggedLines(withNote).lines[0].patient_code).toBe("B1");
  });
  it("giao diện: việc hôm nay, tra cứu chỉ đọc, đổi cách hiểu file", () => {
    const ui = readFileSync("src/components/bhyt-review-client.tsx", "utf8");
    expect(ui).not.toContain("Việc hôm nay"); expect(ui).toContain("BhytLookupPanel"); expect(ui).toContain('kind: "INSURER"'); expect(ui).toContain("forceKind");
    const api = readFileSync("src/app/api/bhyt-review/route.ts", "utf8");
    expect(readFileSync("src/lib/bhyt-review.ts", "utf8")).toContain('"origin"'); expect(readFileSync("src/lib/bhyt-review.ts", "utf8")).toContain("new_days"); expect(api).toContain("today");
  });
  it("route tra cứu: chỉ quyền xem, không ghi dữ liệu nghiệp vụ (chỉ nhật ký truy vết)", () => {
    const api = readFileSync("src/app/api/bhyt-review/lookup/route.ts", "utf8");
    expect(api).toContain('bhytApiContext("bhyt_review.view")');
    expect(api).not.toMatch(/\.(insert|update|upsert|delete)\(/);
    expect(api).toContain("BHYT_REVIEW_LOOKUP");
  });
});
