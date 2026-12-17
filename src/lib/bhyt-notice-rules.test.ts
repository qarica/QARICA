import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { ReviewLine } from "./bhyt-review-engine";
import { runNoticeChecks, NOTICE_RULE_LABEL } from "./bhyt-notice-rules";

const L = (case_ref: string, item_code: string, item_name: string, order_date: string | null = "2026-03-02", extra: Partial<ReviewLine> = {}): ReviewLine => ({
  case_ref, item_code, item_name, order_date, department: null, icd: null, quantity: 1, unit_price: 100000, amount: 100000, ordering_staff: null, performing_staff: null, ...extra,
});
const rules = (lines: ReviewLine[]) => runNoticeChecks(lines).map((f) => `${f.rule_code}:${f.item_code}:${f.risk_level}`);

describe("quy tắc chuyên đề giám định BHYT (nhóm tính trùng/không đồng thời)", () => {
  it("nội soi chẩn đoán đại/trực tràng khi đã cắt polyp: cùng ngày MEDIUM, khác ngày không báo; tên có ngoặc của dòng can thiệp không bị nhầm là chẩn đoán", () => {
    const polyp = "Nội soi cắt polyp ông tiêu hóa (thực quản, dạ dày, tá tràng, đại trực tràng)";
    expect(rules([L("A", "20.0081.0137", "Nội soi đại tràng sigma"), L("A", "03.1067.0498", polyp)])).toEqual(["ENDOSCOPY_DIAG_WITH_INTERVENTION:20.0081.0137:MEDIUM"]);
    expect(rules([L("B", "02.0259.0137", "Nội soi đại trực tràng toàn bộ ống mềm không sinh thiết", "2026-06-04"), L("B", "03.1067.0498", polyp, "2026-06-05")])).toEqual([]); // V2: khác ngày không ghép (có thể là lần nội soi độc lập)
    // Theo ngày THỰC HIỆN (NGAY_TH_YL): chỉ định hôm trước nhưng thực hiện cùng ngày thì vẫn báo; chỉ định cùng ngày nhưng thực hiện khác ngày thì không.
    expect(rules([L("H", "02.0259.0137", "Nội soi đại trực tràng toàn bộ ống mềm không sinh thiết", "2026-06-04", { exec_date: "2026-06-05" }), L("H", "03.1067.0498", polyp, "2026-06-05", { exec_date: "2026-06-05" })])).toEqual(["ENDOSCOPY_DIAG_WITH_INTERVENTION:02.0259.0137:MEDIUM"]);
    expect(rules([L("I", "02.0259.0137", "Nội soi đại trực tràng toàn bộ ống mềm không sinh thiết", "2026-06-04", { exec_date: "2026-06-04" }), L("I", "03.1067.0498", polyp, "2026-06-04", { exec_date: "2026-06-05" })])).toEqual([]);
    expect(rules([L("C", "03.1067.0498", polyp)])).toEqual([]); // chỉ có can thiệp: không báo
    expect(rules([L("D", "02.0259.0137", "Nội soi đại trực tràng toàn bộ ống mềm không sinh thiết")])).toEqual([]); // chỉ có chẩn đoán: không báo
  });
  it("PTNS mở xoang hàm + cắt polyp mũi", () => {
    expect(rules([L("A", "15.0078.0978", "Phẫu thuật nội soi mở xoang hàm"), L("A", "15.0081.0918", "Phẫu thuật nội soi cắt polyp mũi [gây mê]")])).toEqual(["SINUS_SURGERY_WITH_NASAL_POLYP:15.0081.0918:MEDIUM"]);
  });
  it("nội soi TMH + lấy nút biểu bì ống tai", () => {
    expect(rules([L("A", "15.1", "Nội soi tai mũi họng"), L("A", "15.2", "Lấy nút biểu bì ống tai ngoài")])).toEqual(["ENT_ENDOSCOPY_WITH_EAR_WAX:15.1:MEDIUM"]);
  });
  it("siêu âm tuyến giáp + siêu âm hạch cổ cùng ngày (khác ngày thì không)", () => {
    expect(rules([L("A", "18.1", "Siêu âm tuyến giáp"), L("A", "18.2", "Siêu âm hạch vùng cổ")])).toEqual(["THYROID_US_WITH_NECK_US:18.2:MEDIUM"]);
    expect(rules([L("A", "18.1", "Siêu âm tuyến giáp", "2026-03-01"), L("A", "18.2", "Siêu âm hạch vùng cổ", "2026-03-02")])).toEqual([]);
  });
  it("thận nhân tạo + HDF: cùng ngày HIGH, cùng tháng LOW, tên HDF nằm trong ngoặc vẫn nhận", () => {
    const hdf = "Lọc máu bằng kỹ thuật thẩm tách siêu lọc dịch bù trực tiếp từ dịch lọc (Hemodiafiltration Online: HDF-Online)";
    expect(rules([L("A", "01.0175.0196", "Thận nhân tạo thường quy"), L("A", "02.0209.0194", hdf)])).toEqual(["HD_WITH_HDF_SAME_DAY:01.0175.0196:HIGH"]);
    expect(rules([L("B", "01.0175.0196", "Thận nhân tạo thường quy", "2026-01-07"), L("B", "02.0209.0194", hdf, "2026-01-05")])).toEqual(["HD_AND_HDF_SAME_MONTH:02.0209.0194:LOW"]);
    expect(rules([L("C", "01.0175.0196", "Thận nhân tạo thường quy", "2026-01-07"), L("C", "02.0209.0194", hdf, "2026-02-05")])).toEqual([]);
  });
  it("Dengue NS1 + IgM/IgG cùng ca; thuốc co hồi tử cung + đỡ đẻ thường; ICD nhóm Z", () => {
    expect(rules([L("A", "24.0184.1", "Dengue virus NS1Ag test nhanh"), L("A", "24.0187.1", "Dengue virus IgM/IgG test nhanh")])).toEqual(["DENGUE_NS1_AND_ANTIBODY:24.0187.1:LOW"]);
    expect(rules([L("B", "13.0033.1", "Đỡ đẻ thường ngôi chỏm"), L("B", "T1", "Methylergometrine maleate 0,2 mg/1 ml")])).toEqual(["UTEROTONIC_WITH_NORMAL_DELIVERY:T1:MEDIUM"]);
    expect(rules([L("C", "X1", "Khám bệnh", "2026-03-02", { icd: "Z00.1;J00" })])).toEqual(["ICD_Z_PAID_BY_BHYT:X1:MEDIUM"]);
    expect(rules([L("D", "X1", "Khám bệnh", "2026-03-02", { icd: "Z51.1;J00" })])).toEqual([]); // Z51 (hóa/xạ trị) không thuộc nhóm bị loại
  });
  it("ICD nhóm Z: từ 01/7/2026 khám sàng lọc Z00/Z11–Z13 chỉ cảnh báo, không gắn tiền (Luật Phòng bệnh 114/2025 Đ44); Z02 và ngày trước mốc vẫn gắn tiền", () => {
    const amt = (icd: string, d: string | null) => runNoticeChecks([L("Z", "X1", "Khám bệnh", d, { icd })]).find((f) => f.rule_code === "ICD_Z_PAID_BY_BHYT")?.amount_at_risk;
    expect(amt("Z00.0", "2026-03-02")).toBe(100000);
    expect(amt("Z00.0", "2026-07-01")).toBeNull();
    expect(amt("Z12.3", "2026-08-10")).toBeNull();
    expect(amt("Z02.7", "2026-08-10")).toBe(100000);
  });
  it("mỗi quy tắc có nhãn và được nối vào API import", () => {
    expect(Object.keys(NOTICE_RULE_LABEL)).toHaveLength(9);
    expect(readFileSync("src/app/api/bhyt-review/import/route.ts", "utf8")).toContain("runNoticeChecks(normLines, evidenceRec)");
    expect(readFileSync("src/components/bhyt-review-client.tsx", "utf8")).toContain("NOTICE_RULE_LABEL");
  });
});
