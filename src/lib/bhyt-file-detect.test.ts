import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { detectFileKind, hasInsurerEvidence, hasReasonColumn, looksLikeInsurerFlagged } from "./bhyt-file-detect";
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
  it("nhiều sheet đặt tên theo chuyên đề CÓ ghi chú BHXH phía trên tiêu đề → file BHXH báo lỗi", () => {
    expect(detectFileKind([{ sheet: "XN lặp", rows: withNote }, { sheet: "Chuyển giá", rows: withNote }])).toBe("INSURER");
  });
  it("có cột lý do BHXH (có nội dung) → file BHXH báo lỗi, kể cả một sheet tên Sheet1", () => {
    const withReason = [["MA_LK", "MA_BN", "MA_CP", "TEN_CP", "LY_DO_XUAT_TOAN"], ["L1", "B1", "24.0001.1714", "x", "Trùng chỉ định"]];
    expect(hasReasonColumn(withReason)).toBe(true);
    expect(detectFileKind([{ sheet: "Sheet1", rows: withReason }])).toBe("INSURER");
  });
  it("nhiều sheet nhưng không có cột lý do/ghi chú → vẫn là file HIS (không đoán theo số sheet); cột GHI_CHU trống không tính", () => {
    expect(detectFileKind([{ sheet: "Bang 1", rows: lines }, { sheet: "Bang 2", rows: lines }, { sheet: "Bang 3", rows: lines }])).toBe("LINES");
    const emptyNote = [["MA_LK", "MA_BN", "MA_CP", "TEN_CP", "GHI_CHU"], ["L1", "B1", "24.0001.1714", "x", ""]];
    expect(hasReasonColumn(emptyNote)).toBe(false);
    expect(detectFileKind([{ sheet: "Sheet1", rows: emptyNote }])).toBe("LINES");
    const emptyReason = [["MA_LK", "MA_BN", "MA_CP", "TEN_CP", "LY_DO"], ["L1", "B1", "24.0001.1714", "x", ""]];
    expect(hasReasonColumn(emptyReason)).toBe(false);
  });
  it("một sheet hoặc sheet đặt tên chung → vẫn là file dòng HIS", () => {
    expect(looksLikeInsurerFlagged([{ sheet: "Sheet1", rows: lines }])).toBe(false);
    expect(looksLikeInsurerFlagged([{ sheet: "Sheet1", rows: lines }, { sheet: "Sheet2", rows: lines }])).toBe(false);
    expect(detectFileKind([{ sheet: "Dữ liệu", rows: lines }])).toBe("LINES");
  });
  it("cảnh báo khi chế độ BHXH báo lỗi không có cột lý do, kèm nút chạy bộ quy tắc HIS ngay", () => {
    expect(hasInsurerEvidence([{ sheet: "Sheet1", rows: lines }])).toBe(false);
    const ui = readFileSync("src/components/bhyt-review-client.tsx", "utf8");
    expect(ui).toContain("File này không có cột lý do BHXH, có thể là bảng chi phí HIS.");
    expect(ui).toContain("Bạn có muốn chạy bộ quy tắc không?");
    expect(ui).toContain('runImport("preview", "LINES")');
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
