import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { ReviewLine } from "./bhyt-review-engine";
import { runNoticeChecks, NOTICE_RULE_LABEL } from "./bhyt-notice-rules";
import { importRouteSource } from "./bhyt-import-route-source";

const L = (case_ref: string, item_code: string, item_name: string, order_date: string | null = "2026-03-02", extra: Partial<ReviewLine> = {}): ReviewLine => ({
  case_ref, item_code, item_name, order_date, department: null, icd: null, quantity: 1, unit_price: 100000, amount: 100000, ordering_staff: null, performing_staff: null, ...extra,
});
const rules = (lines: ReviewLine[]) => runNoticeChecks(lines).map((f) => `${f.rule_code}:${f.item_code}:${f.risk_level}`);

describe("quy tắc chuyên đề giám định BHYT (nhóm tính trùng/không đồng thời)", () => {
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
  it("ICD nhóm Z", () => {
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
  describe("lọc máu chu kỳ: 12 buổi/tháng, có HDF thì HDF thay 1 buổi chạy thường", () => {
    const HD = (case_ref: string, d: string, extra: Partial<ReviewLine> = {}) => L(case_ref, "01.0175.0196", "Thận nhân tạo thường quy", d, { patient_code: "BN1", exec_date: d, ...extra });
    const HDF = (case_ref: string, d: string, extra: Partial<ReviewLine> = {}) => L(case_ref, "02.0209.0194", "Lọc máu bằng kỹ thuật thẩm tách siêu lọc dịch bù trực tiếp từ dịch lọc (Hemodiafiltration Online: HDF-Online)", d, { patient_code: "BN1", exec_date: d, ...extra });
    // Lịch 2-4-6 tháng 3/2026: 12 ngày đầu (không gồm ngày HDF)
    const days = ["02", "04", "06", "09", "11", "13", "16", "18", "20", "23", "25", "27"].map((x) => `2026-03-${x}`);
    const month = (lines: ReviewLine[]) => runNoticeChecks(lines).filter((f) => f.rule_code === "HD_HDF_MONTH_OVER_12");
    it("12 buổi chạy thường + 1 HDF khác ngày: bắt (1 cảnh báo, gắn buổi chạy thường cuối tháng, không tính tiền)", () => {
      const f = month([...days.map((d) => HD("A", d)), HDF("A", "2026-03-10")]);
      expect(f).toHaveLength(1);
      expect(f[0]).toMatchObject({ item_code: "01.0175.0196", order_date: "2026-03-27", risk_level: "HIGH", amount_at_risk: null, patient_code: "BN1" });
      expect(f[0].description).toContain("12 buổi thận nhân tạo thường quy + 1 buổi HDF Online = 13 buổi");
    });
    it("file gộp: một dòng chạy thường có cột tổng số buổi (sum(SO_LUONG)=12) + 1 HDF: đếm theo cột tổng, bắt", () => {
      // Cột SO_LUONG thường = 1 (giá một buổi), cột tổng = 12 buổi cả hồ sơ.
      expect(month([HD("A", "2026-03-27", { quantity: 1, quantity_total: 12 }), HDF("A", "2026-03-10")])).toHaveLength(1);
      expect(month([HD("A", "2026-03-27", { quantity: 1, quantity_total: 11 }), HDF("A", "2026-03-10")])).toEqual([]);
      // Không có cột tổng: vẫn theo SO_LUONG như trước.
      expect(month([HD("A", "2026-03-27", { quantity: 1 }), HDF("A", "2026-03-10")])).toEqual([]);
    });
    it("11 buổi chạy thường + 1 HDF: không bắt", () => {
      expect(month([...days.slice(1).map((d) => HD("A", d)), HDF("A", "2026-03-02")])).toEqual([]);
    });
    it("12 buổi chạy thường không có HDF: không bắt", () => {
      expect(month(days.map((d) => HD("A", d)))).toEqual([]);
    });
    it("một dòng chạy thường SO_LUONG = 12 + 1 HDF: bắt", () => {
      expect(month([HD("A", "2026-03-27", { quantity: 12 }), HDF("A", "2026-03-10")])).toHaveLength(1);
    });
    it("đếm theo hồ sơ: HDF rơi sang tháng sau trong cùng hồ sơ vẫn bắt; không gom hai hồ sơ", () => {
      expect(month([...days.map((d) => HD("A", d)), HDF("A", "2026-04-01")])).toHaveLength(1);
      expect(month([...days.map((d) => HD("A", d)), HDF("B", "2026-03-10")])).toEqual([]);
      expect(month([...days.slice(0, 6).map((d) => HD("A", d)), ...days.slice(6).map((d) => HD("B", d)), HDF("C", "2026-03-10")])).toEqual([]);
    });
    it("file gộp số buổi theo hồ sơ, không có ngày: 12 + 1 bắt, 11 + 1 không bắt", () => {
      const nd = { exec_date: null, order_date: null } as Partial<ReviewLine>;
      const f = month([HD("A", "2026-03-02", { ...nd, quantity: 12 }), HDF("A", "2026-03-02", nd)]);
      expect(f).toHaveLength(1);
      expect(f[0].description).toContain("12 buổi thận nhân tạo thường quy + 1 buổi HDF Online = 13 buổi");
      expect(month([HD("A", "2026-03-02", { ...nd, quantity: 11 }), HDF("A", "2026-03-02", nd)])).toEqual([]);
    });
    it("hồ sơ dài hơn 35 ngày thì đếm theo từng tháng", () => {
      const span = { admit_date: "2026-03-01", discharge_date: "2026-04-30" } as Partial<ReviewLine>;
      const april = ["01", "03", "06", "08", "10", "13", "15", "17", "20", "22", "24"].map((x) => `2026-04-${x}`);
      // Tháng 3: 12 buổi thường, không HDF; tháng 4: 11 + 1 HDF → không bắt
      expect(month([...days.map((d) => HD("L", d, span)), ...april.map((d) => HD("L", d, span)), HDF("L", "2026-04-27", span)])).toEqual([]);
      // HDF trong tháng 3 → tháng 3 có 12 + 1
      const f = month([...days.map((d) => HD("L", d, span)), ...april.map((d) => HD("L", d, span)), HDF("L", "2026-03-30", span)]);
      expect(f).toHaveLength(1);
      expect(f[0].description).toContain("Tháng 03/2026 của hồ sơ");
    });
    it("HDF cùng ngày với chạy thường vẫn bắt bằng quy tắc cùng ngày", () => {
      expect(runNoticeChecks([HD("A", "2026-03-02"), HDF("A", "2026-03-02")]).map((f) => f.rule_code)).toEqual(["HD_WITH_HDF_SAME_DAY"]);
    });
  });
  it("mỗi quy tắc có nhãn và được nối vào API import", () => {
    expect(Object.keys(NOTICE_RULE_LABEL)).toHaveLength(8);
    expect(importRouteSource()).toContain("runNoticeChecks(normLines, evidenceRec)");
    expect(readFileSync("src/components/bhyt-review-client.tsx", "utf8")).toContain("NOTICE_RULE_LABEL");
  });
});

describe("lọc máu: HDF cùng hồ sơ và công suất máy theo ngày (file mẫu BHXH quý 3/2026)", () => {
  const HD = (c: string, d: string, o: Partial<ReviewLine> = {}) => L(c, "01.0175.0196", "Thận nhân tạo thường quy", d, { exec_date: d, patient_code: "BN" + c, ...o });
  const HDF = (c: string, d: string) => L(c, "02.0209.0194", "Lọc máu bằng kỹ thuật thẩm tách siêu lọc dịch bù trực tiếp từ dịch lọc (Hemodiafiltration Online: HDF-Online)", d, { exec_date: d, patient_code: "BN" + c });
  const of = (code: string, lines: ReviewLine[]) => runNoticeChecks(lines).filter((f) => f.rule_code === code);
  it("11 buổi chạy thường + 1 HDF: không vượt 12 nhưng cảnh báo thấp trên dòng HDF, không tính tiền", () => {
    const f = of("HD_WITH_HDF_SAME_CASE", [HD("A", "2026-03-27", { quantity: 1, quantity_total: 11 }), HDF("A", "2026-03-10")]);
    expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({ item_code: "02.0209.0194", risk_level: "LOW", amount_at_risk: null });
  });
  it("12 + 1 HDF: chỉ quy tắc vượt 12 buổi, không báo thêm cùng hồ sơ", () => {
    const lines = [HD("A", "2026-03-27", { quantity: 1, quantity_total: 12 }), HDF("A", "2026-03-10")];
    expect(of("HD_HDF_MONTH_OVER_12", lines)).toHaveLength(1);
    expect(of("HD_WITH_HDF_SAME_CASE", lines)).toEqual([]);
  });
  it("chỉ chạy thường, không HDF: không báo cùng hồ sơ", () => {
    expect(of("HD_WITH_HDF_SAME_CASE", [HD("A", "2026-03-27", { quantity: 1, quantity_total: 12 })])).toEqual([]);
  });
  it("106 ca trong một ngày vượt 105 ca (35 máy × 3 ca): đánh dấu cả 106 dòng, không tính tiền", () => {
    const lines = Array.from({ length: 106 }, (_, i) => HD(`C${i}`, "2026-03-02"));
    const f = of("HD_DAILY_OVER_CAPACITY", lines);
    expect(f).toHaveLength(106);
    expect(f[0]).toMatchObject({ risk_level: "MEDIUM", amount_at_risk: null });
    expect(f[0].description).toContain("106 ca");
  });
  it("105 ca trong ngày: không báo", () => {
    expect(of("HD_DAILY_OVER_CAPACITY", Array.from({ length: 105 }, (_, i) => HD(`C${i}`, "2026-03-02")))).toEqual([]);
  });
  it("dòng gộp nhiều buổi (SO_LUONG hoặc cột tổng > 1) không đếm vào ngày", () => {
    expect(of("HD_DAILY_OVER_CAPACITY", Array.from({ length: 120 }, (_, i) => HD(`C${i}`, "2026-03-02", { quantity: 1, quantity_total: 12 })))).toEqual([]);
    expect(of("HD_DAILY_OVER_CAPACITY", Array.from({ length: 120 }, (_, i) => HD(`C${i}`, "2026-03-02", { quantity: 12 })))).toEqual([]);
  });
  it("công suất chạy thận: không đếm thận nhân tạo cấp cứu (105 ca thường + 4 ca cấp cứu không báo; 106 ca thường thì báo, không gắn dòng cấp cứu)", () => {
    const ER = (case_ref: string, d: string) => L(case_ref, "01.0174.0195", "Thận nhân tạo cấp cứu", d, { exec_date: d });
    const normal = Array.from({ length: 105 }, (_, i) => HD(`C${i}`, "2026-03-02"));
    expect(of("HD_DAILY_OVER_CAPACITY", [...normal, ...Array.from({ length: 4 }, (_, i) => ER(`E${i}`, "2026-03-02"))])).toEqual([]);
    const over = of("HD_DAILY_OVER_CAPACITY", [...normal, HD("C105", "2026-03-02"), ER("E0", "2026-03-02")]);
    expect(over).toHaveLength(106);
    expect(over.every((f) => f.item_code === "01.0175.0196")).toBe(true);
  });
});
