import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { detectFileKind } from "./bhyt-file-detect";
import { parseFlaggedLines } from "./bhyt-review-engine";

describe("một đầu vào tự nhận diện loại file", () => {
  it("dòng HIS", () => expect(detectFileKind([{ sheet: "S", rows: [["MA_LK", "MA_BN", "MA_CP", "TEN_CP", "NGAY_YL"], ["L1", "B1", "24.0001.1714", "x", "20260101"]] }])).toBe("LINES"));
  it("thư viện chuyên đề", () => expect(detectFileKind([{ sheet: "S", rows: [["Mã chuyên đề", "Tên chuyên đề", "Mã chi phí"], ["XN.KC.0006", "HbA1c lặp", "24.0001.1714"]] }])).toBe("TOPICS"));
  it("không nhận ra", () => expect(detectFileKind([{ sheet: "S", rows: [["a", "b"], ["1", "2"]] }])).toBe("UNKNOWN"));
  it("giao diện chỉ còn một ô chọn file", () => {
    const ui = readFileSync("src/components/bhyt-review-client.tsx", "utf8");
    // Một ô nhập file duy nhất; hai ô còn lại nằm trong thanh xuất toán của lô: chọn lại file BHXH khi tải file giải trình
    // (không nhập gì vào sổ) và nạp file chốt BHXH (chỉ đổi lựa chọn xuất toán của dòng đã có, không thêm dòng).
    expect(ui.match(/type="file"/g)?.length).toBe(3);
    expect(ui.match(/ref=\{explainRef\} type="file"/g)?.length).toBe(1);
    expect(ui.match(/ref=\{finalRef\} type="file"/g)?.length).toBe(1);
  });

  const lines = [["MA_LK", "MA_BN", "MA_CP", "TEN_CP"], ["L1", "B1", "24.0001.1714", "x"]];
  const withNote = [["BHXH nêu: xét nghiệm lặp"], ...lines];
  it("mọi file dòng dịch vụ đều là LINES (chạy thẳng bộ quy tắc), bất kể tên sheet, số sheet, ghi chú hay cột lý do", () => {
    expect(detectFileKind([{ sheet: "XN lặp", rows: withNote }, { sheet: "Chuyển giá", rows: withNote }])).toBe("LINES");
    const withReason = [["MA_LK", "MA_BN", "MA_CP", "TEN_CP", "LY_DO_XUAT_TOAN"], ["L1", "B1", "24.0001.1714", "x", "Trùng chỉ định"]];
    expect(detectFileKind([{ sheet: "Sheet1", rows: withReason }])).toBe("LINES");
    expect(detectFileKind([{ sheet: "Sheet1", rows: lines }])).toBe("LINES");
    expect(detectFileKind([{ sheet: "Bang 1", rows: lines }, { sheet: "Bang 2", rows: lines }, { sheet: "Bang 3", rows: lines }])).toBe("LINES");
  });
  it("giao diện không còn nhánh BHXH báo lỗi, cảnh báo hỏi lại hay nút đổi cách hiểu", () => {
    const ui = readFileSync("src/components/bhyt-review-client.tsx", "utf8");
    for (const t of ["handleInsurer", "forceKind", "noReason", "Không đúng? Hiểu là", "File này không có cột lý do BHXH", 'kind: "INSURER"']) expect(ui).not.toContain(t);
  });
  it("file BHXH báo lỗi giữ mã người bệnh để dò lại trên HIS", () => {
    expect(parseFlaggedLines(withNote).lines[0].patient_code).toBe("B1");
  });
  it("giao diện: việc hôm nay, tra cứu chỉ đọc, đổi cách hiểu file", () => {
    const ui = readFileSync("src/components/bhyt-review-client.tsx", "utf8");
    expect(ui).not.toContain("Việc hôm nay"); expect(ui).toContain("<BhytCheckCasePanel departments={departments} initialTech={initialTech} />"); 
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
