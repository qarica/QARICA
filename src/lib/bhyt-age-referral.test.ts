import { describe, expect, it } from "vitest";
import { addComputedAge, redactIdentifiers } from "./bhyt-file-read";
import { countAgeUnassessable, lineAge, runLabDrugChecks } from "./bhyt-lab-drug-rules";
import { parseReviewLines, type ReviewLine } from "./bhyt-review-engine";
import { matchReferralOneYear, oneYearExpiry, isOneYearPaper, REFERRAL_ONE_YEAR_APPENDIX_II, REFERRAL_ONE_YEAR_ICD } from "./bhyt-referral-one-year";
import { runXmlStandardChecks, type XmlExtras } from "./bhyt-xml-standard";

const base = { case_ref: "C1", department: "K", icd: "M15", quantity: 1, unit_price: 1, amount: 1, order_date: "2026-10-10", admit_date: "2026-10-10", item_code: "T1", item_name: "Diacerein 50mg", group_code: "3" } as ReviewLine;
const rules = (o: Partial<ReviewLine>) => runLabDrugChecks([{ ...base, ...o }]).map((d) => d.rule_code);

describe("quy tắc theo tuổi: ngày sinh ưu tiên, tuổi tính sẵn dự phòng, thiếu cả hai thì đếm vào tổng kết", () => {
  it("tính từ ngày sinh; không có thì dùng tuổi tính sẵn; ngày sinh thắng tuổi tính sẵn", () => {
    expect(rules({ birth_date: "1960-01-01" })).toEqual(["DRUG_AGE_MAX_DIACEREIN"]);
    expect(rules({ birth_date: "1962-01-01" })).toEqual([]);
    expect(rules({ age_years: 66 })).toEqual(["DRUG_AGE_MAX_DIACEREIN"]);
    expect(rules({ age_years: 64 })).toEqual([]);
    expect(rules({ birth_date: "1962-01-01", age_years: 99 })).toEqual([]); // ngày sinh thắng
    expect(lineAge({ ...base, birth_date: null, age_years: null })).toBeNull();
  });
  it("tuổi nhỏ: thuốc chống chỉ định dưới 2 tuổi (alimemazin) báo khi tuổi tính sẵn là 1 tuổi", () => {
    expect(rules({ item_name: "Alimemazin 5mg", age_years: 1 })).toContain("DRUG_SAFETY_AGE");
  });
  it("đếm dòng thuốc thuộc nhóm có quy tắc tuổi mà không tính được tuổi; thuốc khác và dòng đủ dữ liệu không đếm", () => {
    const lines: ReviewLine[] = [
      { ...base }, { ...base, birth_date: "1960-01-01" }, { ...base, age_years: 70 },
      { ...base, item_name: "Paracetamol 500mg" }, { ...base, birth_date: "1960-01-01", order_date: null, admit_date: null },
    ];
    expect(countAgeUnassessable(lines)).toBe(2); // dòng 1 (không có gì) + dòng 5 (có ngày sinh nhưng thiếu mốc ngày)
  });
  it("đọc cột TUOI từ file; tuổi ngoài 0–130 bị bỏ", () => {
    const r = parseReviewLines([["MA_LK", "MA_DICH_VU", "TEN_DICH_VU", "SO_LUONG", "DON_GIA", "NGAY_YL", "TUOI"], ["C1", "T1", "Diacerein", "1", "10", "2026-10-10", "66.00"], ["C2", "T1", "Diacerein", "1", "10", "2026-10-10", "250"]]);
    expect(r.lines.map((l) => l.age_years)).toEqual([66, null]);
  });
});

describe("trình duyệt: tính tuổi rồi xóa ngày sinh (không gửi ngày sinh lên máy chủ)", () => {
  const rows = [["MA_LK", "HO_TEN", "NGAY_SINH", "MA_DICH_VU", "TEN_DICH_VU", "NGAY_YL"], ["C1", "NGUYEN VAN A", "1960-10-10", "T1", "Diacerein", "2026-10-10"], ["C2", "TRAN B", "1960-10-11", "T1", "Diacerein", "2026-10-10"]];
  it("thêm cột TUOI (làm tròn xuống tháng) và sau redact không còn ngày sinh/họ tên", () => {
    const out = redactIdentifiers(addComputedAge(rows));
    expect(out[0]).toContain("TUOI");
    const ti = (out[0] as string[]).indexOf("TUOI");
    expect(out[1][ti]).toBe("66.00"); // đủ 66 tuổi đúng ngày sinh nhật
    expect(out[2][ti]).toBe("65.92"); // chưa đến sinh nhật 1 ngày: 65 tuổi 11 tháng
    const json = JSON.stringify(out);
    expect(json).not.toContain("1960"); expect(json).not.toContain("NGUYEN");
  });
  it("tên cột 'ngày tháng năm sinh' cũng bị xóa; file đã có cột tuổi hoặc không có ngày sinh thì giữ nguyên", () => {
    const alt = [["MA_LK", "Ngày tháng năm sinh", "NGAY_YL"], ["C1", "1960-10-10", "2026-10-10"]];
    expect(JSON.stringify(redactIdentifiers(addComputedAge(alt)))).not.toContain("1960");
    const hasAge = [["MA_LK", "NGAY_SINH", "TUOI", "NGAY_YL"], ["C1", "1960-10-10", "66", "2026-10-10"]];
    expect(addComputedAge(hasAge)).toBe(hasAge);
    const noBirth = [["MA_LK", "NGAY_YL"], ["C1", "2026-10-10"]];
    expect(addComputedAge(noBirth)).toBe(noBirth);
  });
  it("nối vào API và giao diện: tổng kết nằm trong kết quả xem trước", async () => {
    const { readFileSync } = await import("node:fs");
    const api = readFileSync("src/app/api/bhyt-review/import/route.ts", "utf8");
    expect(api).toContain("age_unassessable_lines: countAgeUnassessable(normLines)");
    const ui = readFileSync("src/components/bhyt-review-client.tsx", "utf8");
    expect(ui).toContain("agg.age_unassessable_lines += j.age_unassessable_lines");
    expect(ui).toContain("Quy tắc theo tuổi chưa đánh giá được");
    // Lớp scope-note bị ẩn toàn ứng dụng (umc-theme.css): thông báo này phải dùng lớp alert để người dùng thấy.
    expect(ui).toContain('<div className="alert warning" role="status"><strong>Quy tắc theo tuổi chưa đánh giá được:');
    expect(readFileSync("src/app/globals.css", "utf8")).toContain(".alert.warning{");
  });
});

describe("danh mục bệnh phiếu chuyển 1 năm (Phụ lục III + Phụ lục II TT 01/2025/TT-BYT)", () => {
  it("đủ số mục: 36 mục Phụ lục III + 105 mục Phụ lục II", () => {
    expect(REFERRAL_ONE_YEAR_ICD).toHaveLength(36);
    expect(REFERRAL_ONE_YEAR_APPENDIX_II).toHaveLength(105);
  });
  it("mã 3 ký tự bao trùm mã chi tiết; mã 4–5 ký tự khớp đúng; khoảng mã; có dấu chấm/† vẫn khớp", () => {
    expect(matchReferralOneYear("B43.2")?.stt).toBe(1);
    expect(matchReferralOneYear("D76.2")?.name).toMatch(/thực bào/);
    expect(matchReferralOneYear("D62")?.stt).toBe(3);
    expect(matchReferralOneYear("D65")?.stt).toBe(4);
    expect(matchReferralOneYear("M05.3†")?.stt).toBe(22);
    expect(matchReferralOneYear("Q87.11")?.stt).toBe(36);
    expect(matchReferralOneYear("C34.1")?.name).toMatch(/u ác tính/); // C00–C97
    expect(matchReferralOneYear("A18.0")?.name).toBe("Bệnh lao");
  });
  it("mã loại trừ không khớp: A15, E03.5, E12.0, F07.2, I10 (Phụ lục II), I49.9; mã liệt kê rõ vẫn khớp: I20.0, I34.1", () => {
    const only2 = REFERRAL_ONE_YEAR_APPENDIX_II;
    expect(matchReferralOneYear("A15.0", only2)).toBeNull();
    expect(matchReferralOneYear("E03.5", only2)).toBeNull();
    expect(matchReferralOneYear("E03.9", only2)?.stt).toBe(26);
    expect(matchReferralOneYear("E12.0", only2)).toBeNull();
    expect(matchReferralOneYear("E12.9", only2)?.stt).toBe(29);
    expect(matchReferralOneYear("F07.2", only2)).toBeNull();
    expect(matchReferralOneYear("F20", only2)?.stt).toBe(39);
    expect(matchReferralOneYear("I10", only2)).toBeNull();
    expect(matchReferralOneYear("I49.9", only2)).toBeNull();
    expect(matchReferralOneYear("I20.0", only2)?.stt).toBe(50);
    expect(matchReferralOneYear("I20.1", only2)?.stt).toBe(50);
    expect(matchReferralOneYear("I34.1", only2)?.stt).toBe(50);
    expect(matchReferralOneYear("I25.1", only2)?.stt).toBe(50);
    expect(matchReferralOneYear("I10")?.stt).toBe(13); // nhưng I10 thuộc Phụ lục III (có điều kiện)
  });
  it("mã không thuộc danh mục thì null; nhận dạng phiếu 1 năm và hạn 12 tháng", () => {
    expect(matchReferralOneYear("J00")).toBeNull();
    expect(matchReferralOneYear(null)).toBeNull();
    expect(isOneYearPaper("Phiếu 1 năm")).toBe(true);
    expect(isOneYearPaper("12 tháng")).toBe(true);
    expect(isOneYearPaper("Phiếu thường")).toBe(false);
    expect(isOneYearPaper("")).toBeNull();
    expect(oneYearExpiry("2026-03-15")).toBe("2027-03-15");
    expect(oneYearExpiry("abc")).toBeNull();
  });
});

describe("REFERRAL_ONE_YEAR_CONDITION_CHECK trên dữ liệu XML", () => {
  const ex = (o: Partial<XmlExtras>): XmlExtras => ({ case_ref: "C1", item_code: "XML1", department: null, order_date: null, bed_code: null, icd_main: "J45", icd_secondary: null, icd_other: null, loai_kcb: null, huyen_cu_tru: null, t_bncct: null, t_bncct_lk: null, t_bhtt: null, doituong_kcb: "1.3", giay_chuyen_tuyen: "GCT1", ma_noi_di: "79001", ngay_cap_phieu_chuyen: "2026-03-01", loai_phieu_chuyen: "Phiếu 1 năm", ngay_vao: "2026-10-10", ...o });
  const run = (o: Partial<XmlExtras>) => runXmlStandardChecks([ex(o)]).filter((d) => d.rule_code === "REFERRAL_ONE_YEAR_CONDITION_CHECK");
  it("bệnh đúng danh mục, trong hạn, không điều kiện: không báo", () => { expect(run({})).toEqual([]); });
  it("mức Thấp; mã bệnh ngoài danh mục thì báo và nêu cần đối chiếu hồ sơ", () => {
    const d = run({ icd_main: "J00" });
    expect(d).toHaveLength(1); expect(d[0].risk_level).toBe("LOW"); expect(d[0].description).toMatch(/không thuộc danh mục/);
  });
  it("bệnh có điều kiện (I10): cảnh báo rà soát hồ sơ, nêu điều kiện", () => {
    const d = run({ icd_main: "I10" });
    expect(d).toHaveLength(1); expect(d[0].description).toMatch(/Có chỉ định phẫu thuật/);
  });
  it("quá 1 năm kể từ ngày cấp, hoặc ngày vào sớm hơn ngày cấp: báo", () => {
    expect(run({ ngay_vao: "2027-03-01" })[0]?.description).toMatch(/quá 1 năm/);
    expect(run({ ngay_vao: "2027-02-28" })).toEqual([]);
    expect(run({ ngay_vao: "2026-02-01" })[0]?.description).toMatch(/sớm hơn ngày cấp/);
  });
  it("thiếu ngày cấp: chỉ ghi nhận thiếu dữ liệu, không kết luận sai bệnh", () => {
    const d = run({ ngay_cap_phieu_chuyen: null, icd_main: "J00" });
    expect(d).toHaveLength(1); expect(d[0].description).toMatch(/thiếu ngày cấp phiếu/);
  });
  it("phiếu thường (cột loại phiếu có nhưng ô trống/ghi thường) và file không có cột liên quan: không báo", () => {
    expect(run({ loai_phieu_chuyen: null, icd_main: "J00" })).toEqual([]);
    expect(run({ loai_phieu_chuyen: "Phiếu thường", icd_main: "J00" })).toEqual([]);
    expect(run({ ngay_cap_phieu_chuyen: undefined, loai_phieu_chuyen: undefined, icd_main: "J00" })).toEqual([]);
    expect(run({ giay_chuyen_tuyen: null, icd_main: "J00" })).toEqual([]);
  });
});
