import { describe, expect, it } from "vitest";
import { parseXmlExtras, runXmlStandardChecks } from "./bhyt-xml-standard";
import { pruneUnusedColumns, redactIdentifiers } from "./bhyt-file-read";

describe("XML1 – trường chi phí và mã nghiệp vụ", () => {
  it("giữ riêng các khoản, số 0 và mã có số 0 ở đầu sau khi lọc cột", () => {
    const fields = { T_THUOC: "120", T_VTYT: 0, T_NGUONKHAC: "15", T_BHTT_GDV: 88,
      T_BHTT: 90, NAM_QT: 2026, THANG_QT: "03", MA_TAI_NAN: 0, SO_NGAY_DTRI: "2",
      MA_BENH_YHCT: "Y01", MA_PTTT_QT: "001", MA_DKBD: "00123", MA_CSKCB: "00012",
      MA_KHOA: "K01", MA_KHUVUC: "01", MA_LY_DO_VNT: "00002", MA_TTDV: "007" };
    const rows = [["MA_LK", ...Object.keys(fields)], ["SYN", ...Object.values(fields)]];
    const [x] = parseXmlExtras(pruneUnusedColumns(redactIdentifiers(rows)), 0);
    expect(x).toMatchObject({ t_thuoc: 120, t_vtyt: 0, t_nguonkhac: 15, t_bhtt_gdv: 88, t_bhtt: 90,
      nam_qt: 2026, thang_qt: 3, ma_tai_nan: 0, so_ngay_dtri: 2, ma_benh_yhct: "Y01",
      ma_pttt_qt: "001", ma_dkbd: "00123", ma_cskcb: "00012", ma_khoa: "K01",
      ma_khuvuc: "01", ma_ly_do_vnt: "00002", ma_ttdv: "007", icd_main: null });
  });
  it("phân biệt thiếu cột, ô rỗng và giá trị 0", () => {
    const [x] = parseXmlExtras([["MA_LK", "T_THUOC", "T_BHTT_GDV"], ["A", "", 0]], 0);
    expect(x.t_thuoc).toBeNull();
    expect(x.t_vtyt).toBeUndefined();
    expect(x.t_bhtt_gdv).toBe(0);
    expect(x.t_bhtt).toBeNull();
  });
  it("không dùng ngày vào nội trú làm ngày vào khám", () => {
    const [x] = parseXmlExtras([["MA_LK", "NGAY_VAO_NOI_TRU", "NGAY_RA", "NGAY_TTOAN"],
      ["A", "202601020800", "202601030900", "202601041200"]], 0);
    expect(x.ngay_vao).toBeUndefined();
    expect(x).toMatchObject({ ngay_vao_noi_tru: "2026-01-02", ngay_ra: "2026-01-03", ngay_ttoan: "2026-01-04" });
  });
});

describe("XML_TOTAL_BALANCE – kiểm tra theo cùng dòng", () => {
  const check = (rows: unknown[][]) => runXmlStandardChecks(parseXmlExtras([
    ["MA_LK", "T_TONGCHI", "T_TONGCHI_BH", "T_BNTT"], ...rows,
  ], 0)).filter(f => f.rule_code === "XML_TOTAL_BALANCE");
  it("không ghép các dòng thiếu thành một bộ số tiền", () => {
    expect(check([["A", 1000, "", ""], ["A", "", 200, ""], ["A", "", "", 100]])).toHaveLength(0);
  });
  it("không chọn tùy ý khi mâu thuẫn, kể cả khi đảo thứ tự", () => {
    const rows = [["A", 1000, 200, 100], ["A", 300, 200, 100]];
    expect(check(rows)).toHaveLength(0);
    expect(check([...rows].reverse())).toHaveLength(0);
  });
  it("vẫn phát hiện sai lệch trên bộ số liệu đầy đủ và không đếm trùng", () => {
    const row = ["A", 1000, 200, 100];
    expect(check([row, row])).toHaveLength(1);
    expect(check([["A", 300, 200, 100]])).toHaveLength(0);
  });
});
