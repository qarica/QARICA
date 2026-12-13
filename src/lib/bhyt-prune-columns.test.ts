import { describe, expect, it } from "vitest";
import { pruneUnusedColumns } from "./bhyt-file-read";
import { findLinesHeader, parseReviewLines } from "./bhyt-review-engine";
import { parseXmlExtras } from "./bhyt-xml-standard";

describe("bỏ cột không dùng trước khi gửi (file XML3 nhiều cột)", () => {
  const header = ["MA_LK", "STT", "GHI_CHU_LA", "MA_DICH_VU", "MA_VAT_TU", "MA_CP", "TEN_DICH_VU", "SO_LUONG", "DON_GIA", "THANH_TIEN", "NGAY_YL", "MA_BENH", "MA_KHOA", "NGAY_SINH", "CT_LA_1", "T_TONGCHI", "GIAY_CHUYEN_TUYEN", "MA_DOITUONG_KCB"];
  const rows: unknown[][] = [header, ["C1", 1, "x", "", "", "DV1", "Dịch vụ 1", 2, 100, 200, "202610010900", "J45", "K1", "1960-01-01", "y", 500, "G1", "1.3"], ["C2", 2, "x", "", "", "DV2", "Dịch vụ 2", 1, 50, 50, "202610020900", "I10", "K1", "1980-01-01", "y", 300, "", "1.1"]];
  it("bỏ cột lạ, giữ mọi cột nghiệp vụ; kết quả đọc dòng và cột chuẩn XML không đổi", () => {
    const out = pruneUnusedColumns(rows);
    expect(out[0].length).toBeLessThan(header.length);
    expect(out[0]).not.toContain("GHI_CHU_LA"); expect(out[0]).not.toContain("CT_LA_1");
    expect(parseReviewLines(out as any)).toEqual(parseReviewLines(rows as any));
    expect(parseXmlExtras(out as any, findLinesHeader(out as any))).toEqual(parseXmlExtras(rows as any, findLinesHeader(rows as any)));
    expect(parseReviewLines(out as any).lines.map((l) => l.item_code)).toEqual(["DV1", "DV2"]);
    expect(parseReviewLines(out as any).lines[0].birth_date).toBe("1960-01-01");
  });
  it("không có cột nào để bỏ thì giữ nguyên", () => {
    const small = [["MA_LK", "MA_DICH_VU"], ["C1", "D1"]];
    expect(pruneUnusedColumns(small)).toBe(small);
  });
});
