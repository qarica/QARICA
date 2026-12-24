import { describe, expect, it } from "vitest";
import { parseXmlExtras, runXmlStandardChecks } from "./bhyt-xml-standard";

const run = (hdr: string[], rows: string[][], o: Parameters<typeof runXmlStandardChecks>[1] = { standard: "3556" }) =>
  runXmlStandardChecks(parseXmlExtras([hdr, ...rows], 0), o);
const codes = (f: { rule_code: string }[]) => f.map((x) => x.rule_code);

describe("g5 — MA_DOITUONG_KCB nhiều mã (QĐ 3556: tối đa 50 ký tự, phân cách ';')", () => {
  const H = ["MA_LK", "MA_DICH_VU", "MA_DOITUONG_KCB", "GIAY_CHUYEN_TUYEN", "MA_NOI_DI"];
  it("danh sách mã hợp lệ cách ';' không bị báo sai mã", () => {
    expect(codes(run(H, [["A", "X", "1.1;1.3", "GCT1", "01001"]]))).not.toContain("XML_DOITUONG_KCB_INVALID");
    expect(codes(run(H, [["A", "X", "1.1;1.3", "GCT1", "01001"]]))).not.toContain("XML_TRANSFER_IN_INCOMPLETE");
  });
  it("mã lạ trong danh sách vẫn bị báo, chỉ nêu mã lạ", () => {
    const f = run(H, [["A", "X", "1.1;99.9", "", ""]]).filter((x) => x.rule_code === "XML_DOITUONG_KCB_INVALID");
    expect(f).toHaveLength(1);
    expect(f[0].description).toContain('"99.9"');
  });
  it("1.3 trong danh sách mà thiếu phiếu chuyển/nơi đi thì báo", () => {
    expect(codes(run(H, [["A", "X", "1.1;1.3", "", ""]]))).toContain("XML_TRANSFER_IN_INCOMPLETE");
  });
  it("mã giảm quyền lợi trong danh sách được nhận diện", () => {
    expect(codes(run(H, [["A", "X", "1.1;1.14", "", ""]]))).toContain("XML_DOITUONG_KCB_REDUCED_BENEFIT");
  });
});

describe("g5 — XML_TOTAL_BALANCE khi có T_NGUONKHAC", () => {
  const H = ["MA_LK", "MA_DICH_VU", "T_TONGCHI_BV", "T_TONGCHI_BH", "T_BNTT", "T_NGUONKHAC"];
  it("lệch cân đối, không có nguồn khác -> báo", () => {
    expect(codes(run(H, [["A", "X", "1000", "700", "100", "0"]]))).toContain("XML_TOTAL_BALANCE");
  });
  it("cân đối đúng -> không báo", () => {
    expect(codes(run(H, [["A", "X", "1000", "700", "300", "0"]]))).not.toContain("XML_TOTAL_BALANCE");
  });
  it("có nguồn khác > 0 -> không kết luận lệch (công thức đổi theo T_NGUONKHAC)", () => {
    expect(codes(run(H, [["A", "X", "1000", "700", "100", "200"]]))).not.toContain("XML_TOTAL_BALANCE");
  });
});

describe("g5 — XML_COPAY_OVER_6TLCS", () => {
  const H = ["MA_LK", "MA_DICH_VU", "T_BNCCT", "T_BNCCT_LK"];
  it("vượt trần: báo mức TRUNG BÌNH, nêu điều kiện 5 năm chưa kiểm được", () => {
    const f = run(H, [["A", "X", "5000000", "10000000"]], { standard: "3556", basicSalary: 2_000_000 }).find((x) => x.rule_code === "XML_COPAY_OVER_6TLCS");
    expect(f?.risk_level).toBe("MEDIUM");
    expect(f?.amount_at_risk).toBeNull();
    expect(f?.description).toContain("3.000.000");
    expect(f?.description).toContain("5 năm");
  });
  it("đúng bằng trần (biên) -> không báo; thiếu lương cơ sở -> không báo", () => {
    expect(codes(run(H, [["A", "X", "2000000", "10000000"]], { standard: "3556", basicSalary: 2_000_000 }))).not.toContain("XML_COPAY_OVER_6TLCS");
    expect(codes(run(H, [["A", "X", "5000000", "10000000"]]))).not.toContain("XML_COPAY_OVER_6TLCS");
  });
});

describe("g5 — mã bệnh: một mã chính, tối đa 12 mã kèm theo, dấu phân cách, độ dài", () => {
  const H = ["MA_LK", "MA_DICH_VU", "MA_BENH_CHINH", "MA_BENH_KT", "MA_BENH_KHAC"];
  const sec = (n: number) => Array.from({ length: n }, (_, i) => `A${String(i).padStart(2, "0")}`).join(";");
  it("một mã chính hợp lệ; hai mã chính bị báo", () => {
    expect(codes(run(H, [["A", "X", "I10", "", ""]]))).not.toContain("XML_ICD_MAIN_MULTIPLE");
    expect(codes(run(H, [["A", "X", "I10;E11", "", ""]]))).toContain("XML_ICD_MAIN_MULTIPLE");
  });
  it("biên 12 / 13 mã kèm theo", () => {
    expect(codes(run(H, [["A", "X", "I10", sec(12), ""]]))).not.toContain("XML_ICD_SECONDARY_OVER_12");
    expect(codes(run(H, [["A", "X", "I10", sec(13), ""]]))).toContain("XML_ICD_SECONDARY_OVER_12");
  });
  it("dấu phân cách: ';' (kể cả có khoảng trắng quanh) hợp lệ; ',', '|' hoặc khoảng trắng đơn thuần sai", () => {
    for (const ok of ["E11;I10", "E11; I10", "E11 ; I10"]) expect(codes(run(H, [["A", "X", "J00", ok, ""]]))).not.toContain("XML_ICD_SEPARATOR");
    for (const bad of ["E11,I10", "E11|I10", "E11 I10"]) expect(codes(run(H, [["A", "X", "J00", bad, ""]]))).toContain("XML_ICD_SEPARATOR");
    expect(codes(run(H, [["A", "X", "J00", "", "R50,R51"]]))).toContain("XML_ICD_SEPARATOR");
  });
  it("độ dài: MA_BENH_CHINH > 7 ký tự, MA_BENH_KT > 100 ký tự", () => {
    expect(codes(run(H, [["A", "X", "I10.1234", "", ""]]))).toContain("XML_FIELD_TOO_LONG");
    expect(codes(run(H, [["A", "X", "I10.123", "", ""]]))).not.toContain("XML_FIELD_TOO_LONG");
    expect(codes(run(H, [["A", "X", "I10", sec(26), ""]]))).toContain("XML_FIELD_TOO_LONG");
  });
  it("MA_BENH_KHAC trùng mã đã xác định bị báo; không trùng thì không", () => {
    expect(codes(run(H, [["A", "X", "I10", "E11", "E11"]]))).toContain("XML_ICD_OTHER_OVERLAP");
    expect(codes(run(H, [["A", "X", "I10", "E11", "R50"]]))).not.toContain("XML_ICD_OTHER_OVERLAP");
  });
  it("thiếu cột mã bệnh thì không kết luận", () => {
    expect(run(["MA_LK", "MA_DICH_VU"], [["A", "X"]])).toEqual([]);
  });
});

describe("g5 — MA_GIUONG và MAHUYEN_CU_TRU theo QĐ 3556", () => {
  it("mã giường đúng/sai; chuẩn cũ vẫn chạy theo tham số", () => {
    const H = ["MA_LK", "MA_DICH_VU", "MA_GIUONG"];
    expect(codes(run(H, [["A", "X", "H.4.020.K03"]]))).not.toContain("XML_BED_CODE_FORMAT");
    expect(codes(run(H, [["A", "X", "H.5.020"]]))).toContain("XML_BED_CODE_FORMAT");
    expect(codes(run(H, [["A", "X", "K001"]], { standard: "3176" }))).not.toContain("XML_BED_CODE_FORMAT");
  });
  it("MAHUYEN_CU_TRU phải null: có giá trị thì báo, trống thì không, chuẩn cũ thì không báo", () => {
    const H = ["MA_LK", "MA_DICH_VU", "MAHUYEN_CU_TRU"];
    expect(codes(run(H, [["A", "X", "001"]]))).toContain("XML_HUYEN_NOT_NULL");
    expect(codes(run(H, [["A", "X", ""]]))).not.toContain("XML_HUYEN_NOT_NULL");
    expect(codes(run(H, [["A", "X", "001"]], { standard: "3176" }))).not.toContain("XML_HUYEN_NOT_NULL");
  });
});

describe("g5 — XML_TRANSFER_OUT_MISMATCH: MA_LOAI_RV 2 và 5 đều là chuyển tuyến", () => {
  const H = ["MA_LK", "MA_DICH_VU", "MA_LOAI_RV", "MA_NOI_DEN"];
  it("mã 5 (theo yêu cầu người bệnh) có MA_NOI_DEN không bị báo", () => {
    expect(codes(run(H, [["A", "X", "5", "01001"]]))).not.toContain("XML_TRANSFER_OUT_MISMATCH");
    expect(codes(run(H, [["A", "X", "2", "01001"]]))).not.toContain("XML_TRANSFER_OUT_MISMATCH");
  });
  it("chuyển tuyến (2 hoặc 5) mà thiếu nơi đến thì báo; ra viện thường có nơi đến thì báo", () => {
    expect(codes(run(H, [["A", "X", "2", ""]]))).toContain("XML_TRANSFER_OUT_MISMATCH");
    expect(codes(run(H, [["A", "X", "5", ""]]))).toContain("XML_TRANSFER_OUT_MISMATCH");
    expect(codes(run(H, [["A", "X", "1", "01001"]]))).toContain("XML_TRANSFER_OUT_MISMATCH");
    expect(codes(run(H, [["A", "X", "1", ""]]))).not.toContain("XML_TRANSFER_OUT_MISMATCH");
  });
});

describe("ca đúng không bị báo (rà 17 quy tắc chuẩn XML, 24/12)", () => {
  const X = (p: Record<string, unknown>) => ({ case_ref: "C1", item_code: "XML", department: null, order_date: null, bed_code: null, icd_main: "K52", icd_secondary: null, icd_other: null, loai_kcb: "03", huyen_cu_tru: null, t_bncct: null, t_bncct_lk: null, t_bhtt: 1, doituong_kcb: "1.1", ...p }) as never;
  const rc = (p: Record<string, unknown>, standard: "3176" | "3556" = "3176") => runXmlStandardChecks([X(p)], { standard }).map((f) => f.rule_code);
  it("mã giường có khoảng trắng quanh dấu ;", () => {
    expect(rc({ bed_code: "H001; H002" })).toEqual([]);
    expect(rc({ bed_code: "H001;G002" })).toEqual(["XML_BED_CODE_FORMAT"]);
  });
  it("mã đối tượng cũ ở hồ sơ trước 01/7/2025", () => {
    expect(rc({ doituong_kcb: "1.10", ngay_vao: "2025-03-01" })).toEqual([]);
    expect(rc({ doituong_kcb: "1.10", ngay_vao: "2025-08-01" })).toEqual(["XML_DOITUONG_KCB_INVALID"]);
    expect(rc({ doituong_kcb: "1.10" })).toEqual(["XML_DOITUONG_KCB_INVALID"]);
  });
  it("QĐ 3556: số phiếu hẹn ở GIAY_CHUYEN_TUYEN, MA_NOI_DI khi tái khám không bị báo; chuẩn cũ vẫn nhắc", () => {
    expect(rc({ doituong_kcb: "1.1", giay_chuyen_tuyen: "HEN-12", ma_noi_di: null }, "3556")).toEqual([]);
    expect(rc({ doituong_kcb: "1.1", giay_chuyen_tuyen: null, ma_noi_di: "79001" }, "3556")).toEqual([]);
    expect(rc({ doituong_kcb: "1.1", giay_chuyen_tuyen: "HEN-12", ma_noi_di: null })).toEqual(["XML_TRANSFER_IN_INCOMPLETE"]);
    expect(rc({ doituong_kcb: "1.3", giay_chuyen_tuyen: null, ma_noi_di: null }, "3556")).toEqual(["XML_TRANSFER_IN_INCOMPLETE"]);
  });
});
