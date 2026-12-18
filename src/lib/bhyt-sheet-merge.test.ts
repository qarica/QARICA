import { describe, expect, it } from "vitest";
import { tagSourceRows } from "./bhyt-file-read";
import { parseReviewLines } from "./bhyt-review-engine";
import { planLineSheets } from "./bhyt-sheet-merge";

const xml1 = [["MA_LK", "MA_BN", "HO_TEN", "MA_BENH_CHINH", "MA_BENH_KT", "GIOI_TINH", "NGAY_VAO", "NGAY_RA"], ["LK1", "BN1", "A", "K29", "K21;E11", "1", "202612010800", "202612031000"], ["LK2", "BN2", "B", "J18", "", "2", "202612020800", "202612041000"]];
const xml2 = [["MA_LK", "STT", "MA_THUOC", "TEN_THUOC", "SO_LUONG", "DON_GIA", "THANH_TIEN_BH", "NGAY_YL"], ["LK1", "1", "40.1", "Paracetamol", "10", "1000", "10000", "202612010900"], ["LK2", "1", "40.2", "Amoxicillin", "5", "2000", "10000", "202612020900"]];
const xml3 = [["MA_LK", "STT", "MA_DICH_VU", "MA_VAT_TU", "TEN_DICH_VU", "TEN_VAT_TU", "SO_LUONG", "DON_GIA_BV", "DON_GIA_BH", "THANH_TIEN_BH", "NGAY_YL", "NGAY_TH_YL"], ["LK1", "1", "02.0001", "", "Nội soi", "", "1", "300000", "250000", "250000", "202612011000", "202612011100"], ["LK1", "2", "", "VT01", "", "Ống thông", "1", "", "50000", "50000", "202612011000", ""]];
const tag = (sheets: { sheet: string; rows: unknown[][] }[]) => sheets.map((s, i) => ({ sheet: s.sheet, rows: tagSourceRows(s.rows, i) }));

describe("gộp file nhiều sheet theo MA_LK", () => {
  it("một sheet: giữ nguyên", () => {
    const t = tag([{ sheet: "XML3", rows: xml3 }]);
    const p = planLineSheets(t);
    expect(p.tables).toEqual([t[0].rows]);
    expect(p.merged).toEqual([]);
  });

  it("XML1 + XML2 + XML3: gộp thuốc và DVKT vào một bảng, ghép ICD/giới/ngày vào/ra từ XML1, giữ vị trí sheet/dòng gốc", () => {
    const p = planLineSheets(tag([{ sheet: "XML1", rows: xml1 }, { sheet: "XML2", rows: xml2 }, { sheet: "XML3", rows: xml3 }]));
    expect(p.merged).toEqual(["XML2", "XML3"]);
    expect(p.tables).toHaveLength(1);
    expect(p.joined).toEqual(expect.arrayContaining(["MA_BN", "MA_BENH_CHINH", "MA_BENH_KT", "GIOI_TINH", "NGAY_VAO", "NGAY_RA"]));
    const { lines } = parseReviewLines(p.tables[0]);
    expect(lines).toHaveLength(4);
    const by = (code: string) => lines.find((l) => l.item_code === code)!;
    // Vị trí gốc: sheet 1 = XML2, sheet 2 = XML3 (thứ tự trong file), dòng Excel 2, 3.
    expect(by("40.1").line_id).toMatch(/^R1\.2-/);
    expect(by("40.2").line_id).toMatch(/^R1\.3-/);
    expect(by("02.0001").line_id).toMatch(/^R2\.2-/);
    expect(by("VT01").line_id).toMatch(/^R2\.3-/);
    // Thông tin ca từ XML1 tới được dòng thuốc và dòng DVKT.
    expect(by("40.1").icd).toContain("K29");
    expect(by("40.1").icd).toContain("E11");
    expect(by("02.0001").icd).toContain("K29");
    expect(by("40.2").patient_code).toBe("BN2");
    expect(by("40.1").gender).toBeTruthy();
    // Mã DVKT vẫn nhận là cột dịch vụ, mã thuốc thì không; tên ghép đúng loại.
    expect(by("02.0001").service_code_column).toBe(true);
    expect(by("40.1").service_code_column).toBeUndefined();
    expect(by("40.1").item_name).toBe("Paracetamol");
    expect(by("VT01").item_name).toBe("Ống thông");
    // Đơn giá giữ đúng loại giá của sheet gốc: XML2 "DON_GIA" (chưa rõ), XML3 "DON_GIA_BH" (giá BHYT).
    expect(by("40.1").unit_price).toBe(1000);
    expect(by("40.1").unit_price_basis).toBe("UNKNOWN");
    expect(by("02.0001").unit_price).toBe(250000);
    expect(by("02.0001").unit_price_basis).toBe("BH");
    expect(by("40.1").amount).toBe(10000);
    expect(by("02.0001").exec_date).toBeTruthy();
  });

  it("đơn giá đọc ra giống hệt khi rà riêng từng sheet", () => {
    const t = tag([{ sheet: "XML2", rows: xml2 }, { sheet: "XML3", rows: xml3 }]);
    const merged = parseReviewLines(planLineSheets(t).tables[0]).lines;
    const alone = [...parseReviewLines(t[0].rows).lines, ...parseReviewLines(t[1].rows).lines];
    const pick = (ls: typeof merged) => ls.map((l) => [l.line_id, l.case_ref, l.item_code, l.item_name, l.quantity, l.unit_price, l.unit_price_basis, l.amount, l.amount_basis, l.order_date, l.service_code_column ?? false]).sort();
    expect(pick(merged)).toEqual(pick(alone));
  });

  it("file BHXH chia chuyên đề (cùng dòng ở hai sheet): không gộp, rà riêng và ghi chú lý do", () => {
    const p = planLineSheets(tag([{ sheet: "Chuyên đề 1", rows: xml3 }, { sheet: "Chuyên đề 2", rows: xml3 }]));
    expect(p.merged).toEqual([]);
    expect(p.tables).toHaveLength(2);
    expect(p.note?.key).toBe("sheets_not_merged");
    expect(p.note?.reason).toContain("lặp lại");
  });

  it("sheet dòng không có tiền (XML4 kết quả CLS) vẫn rà riêng, không trộn vào bảng chi phí", () => {
    const xml4 = [["MA_LK", "STT", "MA_DICH_VU", "MA_CHI_SO", "GIA_TRI"], ["LK1", "1", "02.0001", "HB", "120"]];
    const p = planLineSheets(tag([{ sheet: "XML2", rows: xml2 }, { sheet: "XML3", rows: xml3 }, { sheet: "XML4", rows: xml4 }]));
    expect(p.merged).toEqual(["XML2", "XML3"]);
    expect(p.tables).toHaveLength(2);
    expect(parseReviewLines(p.tables[1]).lines[0].line_id).toMatch(/^R2\.2-/);
  });

  it("thông tin ca mâu thuẫn trong XML1 thì bỏ, không đoán; không ghi đè ô đã có", () => {
    const x1 = [["MA_LK", "MA_BENH_CHINH"], ["LK1", "K29"], ["LK1", "K30"], ["LK2", "J18"]];
    const x3 = [["MA_LK", "MA_DICH_VU", "SO_LUONG", "MA_BENH"], ["LK1", "02.0001", "1", ""], ["LK2", "02.0002", "1", "J20"]];
    const p = planLineSheets(tag([{ sheet: "XML1", rows: x1 }, { sheet: "XML3", rows: x3 }]));
    const { lines } = parseReviewLines(p.tables[0]);
    expect(lines.find((l) => l.case_ref === "LK1")!.icd ?? null).toBeNull();
    expect(lines.find((l) => l.case_ref === "LK2")!.icd).toBe("J20");
  });
});
