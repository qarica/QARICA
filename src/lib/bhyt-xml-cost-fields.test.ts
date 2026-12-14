import { describe, expect, it } from "vitest";
import { pruneUnusedColumns, redactIdentifiers, tagSourceRows } from "./bhyt-file-read";
import { parseReviewLines } from "./bhyt-review-engine";

function read(fields: Record<string, unknown>, code = "MA_DICH_VU") {
  const rows = [["MA_LK", code, ...Object.keys(fields)], ["SYN", "DV1", ...Object.values(fields)]];
  const result = parseReviewLines(pruneUnusedColumns(redactIdentifiers(tagSourceRows(rows))));
  expect(result.missing).toEqual([]);
  expect(result.lines).toHaveLength(1);
  return result.lines[0];
}

describe("XML2 và XML3 qua bước lọc cột HIS", () => {
  it("giữ mã thuốc dạng chữ, số 0 đầu và thông tin sử dụng riêng biệt", () => {
    expect(read({ MA_PP_CHEBIEN: "01", MA_CSKCB_THUOC: "00123", LIEU_DUNG: "Mẫu A",
      CACH_DUNG: "Mẫu B", SO_DANG_KY: "0007", PHAM_VI: "0", NGUON_CTRA: "2",
      VET_THUONG_TP: 0 }, "MA_THUOC")).toMatchObject({ preparation_code: "01",
      drug_facility_code: "00123", dose_text: "Mẫu A", usage_text: "Mẫu B",
      registration_number: "0007", scope_code: 0, payment_source_code: 2, wound_code: 0 });
  });
  it("tách thông tin vật tư, kỹ thuật và mã dịch vụ", () => {
    expect(read({ GOI_VTYT: "007", MA_XANG_DAU: "0005", MA_HIEU_SP: "A-01",
      PP_VO_CAM: "1", VI_TRI_TH_DVKT: "123", PHAM_VI: 2, VET_THUONG_TP: "1" }))
      .toMatchObject({ item_code: "DV1", supply_package: "007", fuel_code: "0005",
        product_model: "A-01", anesthesia_code: 1, service_location_code: 123, scope_code: 2, wound_code: 1 });
  });
  it("không xem mã YHCT là ICD khi thiếu cột chẩn đoán chính", () => {
    const line = read({ MA_BENH_YHCT: "YHCT01" });
    expect(line.traditional_diagnosis).toBe("YHCT01");
    expect(line.icd).toBeFalsy();
  });
  it("đọc độc lập mã ICD và mã YHCT dù đảo thứ tự", () => {
    for (const row of [{ MA_BENH_YHCT: "YHCT01", MA_BENH: "J18" }, { MA_BENH: "J18", MA_BENH_YHCT: "YHCT01" }])
      expect(read(row)).toMatchObject({ icd: "J18", traditional_diagnosis: "YHCT01" });
  });
  it("giữ null khi ô trống và bỏ qua tên cột chỉ khớp một phần", () => {
    expect(read({ SO_DANG_KY_CU: "123", VI_TRI_TH_DVKT: "", PHAM_VI: " ", LIEU_DUNG: "" }))
      .toMatchObject({ registration_number: null, service_location_code: null, scope_code: null, dose_text: null });
  });
});
