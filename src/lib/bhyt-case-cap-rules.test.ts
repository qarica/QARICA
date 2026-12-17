import { describe, expect, it } from "vitest";
import { EvidenceRecorder } from "./bhyt-rule-evidence";
import { runDvktChecks, CASE_CAP_RULES } from "./bhyt-dvkt-rules";
import type { ReviewLine } from "./bhyt-review-engine";

let n = 0;
const L = (name: string, o: Partial<ReviewLine> = {}): ReviewLine => ({ case_ref: "LK1", patient_code: "BN1", department: "K", icd: null, item_code: `C${++n}`, item_name: name, quantity: 1, unit_price: 100000, amount: 100000, order_date: "2026-03-01", age_years: 30, ...o } as ReviewLine);
const run = (lines: ReviewLine[]) => { const R = new EvidenceRecorder(); const f = runDvktChecks(lines, R); return { f, ev: R.finalize(f as never) }; };
const CASES: [string, string, number][] = [["DVKT_ORTHOSIS_PER_COURSE_OVER_CAP", "Kỹ thuật sử dụng áo nẹp chỉnh hình cột sống thắt lưng LSO (điều trị cong vẹo cột sống)", 1], ["DVKT_ADL_TRAINING_OVER_CAP", "Tập các chức năng sinh hoạt hằng ngày ADL với các dụng cụ trợ giúp thích nghi", 10], ["DVKT_COGNITIVE_TRAINING_OVER_CAP", "Tập tri giác và nhận thức", 10], ["DVKT_BURN_BATH_OVER_CASE_CAP", "Tắm điều trị bệnh nhân bỏng", 1], ["DVKT_WHIRLPOOL_OVER_CASE_CAP", "Điều trị bằng bồn xoáy hoặc bể sục", 5], ["DVKT_WHEELCHAIR_TRAINING_OVER_CAP", "Kỹ thuật tập sử dụng và điều khiển xe lăn", 3], ["DVKT_ORTHOSIS_MULTI_JOINT_OVER_CAP", "Kỹ thuật sử dụng nẹp trên gối có khớp háng HKAFO", 3], ["DVKT_ORTHOSIS_MULTI_JOINT_OVER_CAP", "Kỹ thuật sử dụng nẹp gối cổ bàn chân KAPHO", 3], ["DVKT_ORTHOSIS_SINGLE_USE_OVER_CAP", "Kỹ thuật sử dụng nẹp cổ bàn chân AFO", 1], ["DVKT_ORTHOSIS_SINGLE_USE_OVER_CAP", "Kỹ thuật sử dụng nẹp bàn chân FO", 1], ["DVKT_ORTHOSIS_SINGLE_USE_OVER_CAP", "Kỹ thuật sử dụng giày, nẹp chỉnh hình điều trị bệnh lý bàn chân của người bệnh đái tháo đường", 1], ["DVKT_ORTHOSIS_SINGLE_USE_OVER_CAP", "Kỹ thuật sử dụng nẹp chỉnh hình tư thế cổ cho bệnh nhân sau bỏng", 1], ["DVKT_ORTHOSIS_SINGLE_USE_OVER_CAP", "Kỹ thuật sử dụng nẹp chỉnh hình tư thế chân, tay cho bệnh nhân sau bỏng", 1], ["DVKT_JOINT_INJECTION_OVER_CASE_CAP", "Tiêm khớp gối", 3]];

describe("giới hạn số lần theo ca (3.74 / 3.79 / 3.91)", () => {
  it("bảng quy tắc có đúng các chuyên đề", () => expect(CASE_CAP_RULES.map((r) => r.topic)).toEqual(["3.74", "3.79", "3.91", "DM2.25", "DM2.28-29", "DM2.30-34", "DM2.20-24", "DM2.27", "DM2.26"]));
  for (const [code, name, cap] of CASES) {
    if (code === "DVKT_JOINT_INJECTION_OVER_CASE_CAP") continue; // một vị trí tối đa 1 mũi (DM2 mục 13) — kiểm riêng ở khối bên dưới
    it(`${code}: bằng ngưỡng → không phát hiện; vượt → cảnh báo, tiền null, bằng chứng nhất quán`, () => {
      const ok = run([L(name, { quantity: cap })]);
      expect(ok.f.filter((x) => x.rule_code === code)).toHaveLength(0);
      expect(ok.ev[code]).toMatchObject({ applicable: 1, evaluated: 1, failed: 0, passed: 1 });
      const bad = run([L(name, { quantity: cap }), L(name, { quantity: 1, order_date: "2026-03-02" })]);
      const f = bad.f.filter((x) => x.rule_code === code);
      expect(f.length).toBeGreaterThan(0);
      expect(f.every((x) => x.amount_at_risk === null)).toBe(true);
      expect(bad.ev[code].failed).toBe(2); expect(bad.ev[code].passed).toBe(0);
    });
    it(`${code}: thiếu/không hợp lệ số lượng → thiếu dữ liệu, không kết luận`, () => {
      const r = run([L(name, { quantity: null as never, item_code: "SAME" }), L(name, { quantity: NaN as never, item_code: "SAME" }), L(name, { quantity: -2 as never, item_code: "SAME" })]);
      expect(r.f.filter((x) => x.rule_code === code)).toHaveLength(0);
      expect(r.ev[code]).toMatchObject({ applicable: 3, insufficient: 3, evaluated: 0 });
    });
    it(`${code}: ca khác không cộng dồn`, () => {
      const r = run([L(name, { quantity: cap, case_ref: "A" }), L(name, { quantity: cap, case_ref: "B" })]);
      expect(r.f.filter((x) => x.rule_code === code)).toHaveLength(0);
    });
  }
  it("tên không liên quan không bị bắt (tắm bé, tiêm bắp)", () => {
    const r = run([L("Nẹp cổ", { quantity: 9 }), L("Kỹ thuật tập vận động", { quantity: 9 }), L("Tắm trẻ sơ sinh", { quantity: 9 }), L("Tiêm bắp", { quantity: 9 }), L("Bồn rửa tay", { quantity: 9 })]);
    expect(r.f.filter((x) => CASE_CAP_RULES.some((c) => c.code === x.rule_code))).toHaveLength(0);
  });

  describe("DM2 mục 26 (≥6 tuổi ≤10 lần; <6 tuổi ≤15 lần) và mục 27 (≤2 DVKT ADL/ngày) — VBHN 17 tr.35", () => {
    const COG = "Tập tri giác và nhận thức";
    const cog = (q: number, o: Partial<ReviewLine> = {}) => run([L(COG, { quantity: q, ...o })]);
    const hit = (r: ReturnType<typeof run>) => r.f.filter((x) => x.rule_code === "DVKT_COGNITIVE_TRAINING_OVER_CAP");
    it("từ đủ 6 tuổi: 11 lần bị cảnh báo, 10 lần không", () => { expect(hit(cog(11))).toHaveLength(1); expect(hit(cog(10))).toHaveLength(0); });
    it("sinh nhật 6 tuổi đúng ngày: áp ngưỡng 10; chưa đủ 6 tuổi 1 ngày: áp ngưỡng 15", () => {
      expect(hit(cog(11, { age_years: undefined, birth_date: "2020-03-01", order_date: "2026-03-01" }))).toHaveLength(1);
      expect(hit(cog(11, { age_years: undefined, birth_date: "2020-03-02", order_date: "2026-03-01" }))).toHaveLength(0);
      expect(hit(cog(16, { age_years: undefined, birth_date: "2020-03-02", order_date: "2026-03-01" }))).toHaveLength(1);
    });
    it("dưới 6 tuổi: 15 lần không cảnh báo", () => { expect(hit(cog(15, { age_years: 4 }))).toHaveLength(0); });
    it("thiếu tuổi: 11–15 lần là CHƯA ĐÁNH GIÁ ĐƯỢC (không Đạt, không cảnh báo); > 15 vẫn cảnh báo", () => {
      const r = cog(12, { age_years: undefined });
      expect(hit(r)).toHaveLength(0);
      expect(r.ev["DVKT_COGNITIVE_TRAINING_OVER_CAP"]).toMatchObject({ insufficient: 1, passed: 0 });
      expect(hit(cog(16, { age_years: undefined }))).toHaveLength(1);
    });
    it("ADL: 3 DVKT ADL khác nhau trong cùng ngày bị cảnh báo; 2 thì không", () => {
      const adl = (i: number) => L("Tập các chức năng sinh hoạt hằng ngày ADL với dụng cụ trợ giúp " + i, { quantity: 1, order_date: "2026-03-01" });
      expect(run([adl(1), adl(2), adl(3)]).f.filter((x) => x.rule_code === "DVKT_ADL_TRAINING_OVER_CAP").length).toBeGreaterThan(0);
      expect(run([adl(1), adl(2)]).f.filter((x) => x.rule_code === "DVKT_ADL_TRAINING_OVER_CAP")).toHaveLength(0);
    });
  });
});

describe("VBHN 17 DM2 mục 13: tiêm khớp — mỗi vị trí tối đa 1 mũi", () => {
  const J = (name: string, code: string, q: number) => ({ case_ref: "K1", patient_code: "BN1", department: null, icd: null, item_code: code, item_name: name, quantity: q, unit_price: 1, amount: 1, order_date: "2026-03-01", age_years: 40 });
  const codes = (rows: object[]) => runDvktChecks(rows as never).map((f) => f.rule_code);
  it("cùng vị trí 2 mũi (tổng ≤3) → cảnh báo; 3 vị trí khác nhau mỗi nơi 1 mũi → không", () => {
    expect(codes([J("Tiêm khớp gối", "J1", 2)])).toContain("DVKT_JOINT_INJECTION_OVER_CASE_CAP");
    expect(codes([J("Tiêm khớp gối", "J1", 1), J("Tiêm khớp vai", "J2", 1), J("Tiêm khớp háng", "J3", 1)])).not.toContain("DVKT_JOINT_INJECTION_OVER_CASE_CAP");
  });
  it("3 vị trí × 1 mũi → đạt (bằng chứng passed 3); thêm vị trí thứ 4 → vượt trần 3", () => {
    const ok = run([L("Tiêm khớp gối", { quantity: 1 }), L("Tiêm khớp vai", { quantity: 1 }), L("Tiêm khớp háng", { quantity: 1 })]);
    expect(ok.f.filter((x) => x.rule_code === "DVKT_JOINT_INJECTION_OVER_CASE_CAP")).toHaveLength(0);
    expect(ok.ev["DVKT_JOINT_INJECTION_OVER_CASE_CAP"]).toMatchObject({ applicable: 3, evaluated: 3, failed: 0, passed: 3 });
    const bad = run([L("Tiêm khớp gối", { quantity: 1 }), L("Tiêm khớp vai", { quantity: 1 }), L("Tiêm khớp háng", { quantity: 1 }), L("Tiêm khớp cổ chân", { quantity: 1 })]);
    expect(bad.f.filter((x) => x.rule_code === "DVKT_JOINT_INJECTION_OVER_CASE_CAP").length).toBeGreaterThan(0);
  });
  it("tổng >3 vẫn một phát hiện mỗi dòng (không nhân đôi); thiếu số lượng → không kết luận", () => {
    const f = runDvktChecks([J("Tiêm khớp gối", "J1", 4)] as never).filter((x) => x.rule_code === "DVKT_JOINT_INJECTION_OVER_CASE_CAP");
    expect(f).toHaveLength(1);
    expect(codes([J("Tiêm khớp gối", "J1", null as never)])).not.toContain("DVKT_JOINT_INJECTION_OVER_CASE_CAP");
  });
});
