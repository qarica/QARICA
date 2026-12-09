import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { detectFileKind } from "./bhyt-file-detect";

describe("một đầu vào tự nhận diện loại file", () => {
  it("dòng HIS", () => expect(detectFileKind([{ sheet: "S", rows: [["MA_LK", "MA_BN", "MA_CP", "TEN_CP", "NGAY_YL"], ["L1", "B1", "24.0001.1714", "x", "20260101"]] }])).toBe("LINES"));
  it("thư viện chuyên đề", () => expect(detectFileKind([{ sheet: "S", rows: [["Mã chuyên đề", "Tên chuyên đề", "Mã chi phí"], ["XN.KC.0006", "HbA1c lặp", "24.0001.1714"]] }])).toBe("TOPICS"));
  it("không nhận ra", () => expect(detectFileKind([{ sheet: "S", rows: [["a", "b"], ["1", "2"]] }])).toBe("UNKNOWN"));
  it("giao diện chỉ còn một ô chọn file", () => {
    const ui = readFileSync("src/components/bhyt-review-client.tsx", "utf8");
    expect(ui.match(/type="file"/g)?.length).toBe(1);
    expect(readFileSync("src/components/bhyt-topics-panel.tsx", "utf8")).not.toContain('type="file"');
  });
});
