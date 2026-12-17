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

describe("VBHN 17 DM2 mục 13: tiêm khớp — mỗi vị trí tối đa 1 mũi (vị trí theo TÊN, không theo mã)", () => {
  const J = (name: string, code: string, q: number | null) => L(name, { item_code: code, quantity: q as never });
  const F = (rows: ReviewLine[]) => run(rows);
  const flagged = (rows: ReviewLine[]) => F(rows).f.filter((x) => x.rule_code === "DVKT_JOINT_INJECTION_OVER_CASE_CAP");
  it("cùng vị trí và bên, hai MÃ khác nhau (có/không hướng dẫn siêu âm) → cảnh báo (không đồng nhất mã với vị trí)", () => {
    expect(flagged([J("Tiêm khớp gối phải", "J1", 1), J("Tiêm khớp gối phải dưới hướng dẫn của siêu âm", "J2", 1)]).length).toBe(2);
  });
  it("hai bên khác nhau (phải/trái) → không cảnh báo", () => {
    expect(flagged([J("Tiêm khớp gối phải", "J1", 1), J("Tiêm khớp gối trái", "J1", 1)])).toHaveLength(0);
  });
  it("cùng vị trí 2 mũi nhưng tên không ghi bên → chưa đánh giá được (không cảnh báo, không Đạt)", () => {
    const r = F([J("Tiêm khớp gối", "J1", 1), J("Tiêm khớp gối", "J2", 1)]);
    expect(r.f.filter((x) => x.rule_code === "DVKT_JOINT_INJECTION_OVER_CASE_CAP")).toHaveLength(0);
    const e = r.ev["DVKT_JOINT_INJECTION_OVER_CASE_CAP"];
    expect(e.insufficient).toBe(2); expect(e.passed ?? 0).toBe(0);
  });
  it("3 vị trí khác nhau mỗi nơi 1 mũi → đạt; vị trí thứ 4 → vượt trần 3", () => {
    const ok = F([J("Tiêm khớp gối", "J1", 1), J("Tiêm khớp vai", "J2", 1), J("Tiêm khớp háng", "J3", 1)]);
    expect(ok.f.filter((x) => x.rule_code === "DVKT_JOINT_INJECTION_OVER_CASE_CAP")).toHaveLength(0);
    expect(ok.ev["DVKT_JOINT_INJECTION_OVER_CASE_CAP"]).toMatchObject({ failed: 0, passed: 3 });
    expect(flagged([J("Tiêm khớp gối", "J1", 1), J("Tiêm khớp vai", "J2", 1), J("Tiêm khớp háng", "J3", 1), J("Tiêm khớp cổ chân", "J4", 1)]).length).toBeGreaterThan(0);
  });
  it("thiếu số lượng → không kết luận; tổng >3 một phát hiện mỗi dòng", () => {
    expect(flagged([J("Tiêm khớp gối phải", "J1", null), J("Tiêm khớp gối phải", "J2", null)])).toHaveLength(0);
    expect(flagged([J("Tiêm khớp gối phải", "J1", 4)])).toHaveLength(1);
  });
});

describe("VBHN 17 DM2 mục 13: không quá 3 đợt tiêm khớp/12 tháng (theo người bệnh, qua các hồ sơ)", () => {
  const E = (case_ref: string, day: string, o: Partial<ReviewLine> = {}) => L("Tiêm khớp gối phải", { case_ref, order_date: day, quantity: 1, ...o });
  const f = (rows: ReviewLine[]) => run(rows).f.filter((x) => x.rule_code === "DVKT_JOINT_INJECTION_OVER_CASE_CAP");
  it("4 hồ sơ trong 12 tháng → đợt thứ 4 bị cảnh báo; 3 hồ sơ → không", () => {
    expect(f([E("A", "2026-01-10"), E("B", "2026-03-10"), E("C", "2026-06-10")])).toHaveLength(0);
    const r = f([E("A", "2026-01-10"), E("B", "2026-03-10"), E("C", "2026-06-10"), E("D", "2026-09-10")]);
    expect(r).toHaveLength(1); expect(r[0].case_ref).toBe("D"); expect(r[0].amount_at_risk).toBeNull();
  });
  it("biên 12 tháng: đợt đầu cách đúng 12 tháng lịch không tính vào cửa sổ; người bệnh khác không cộng dồn", () => {
    expect(f([E("A", "2025-09-10"), E("B", "2026-03-10"), E("C", "2026-06-10"), E("D", "2026-09-10")])).toHaveLength(0);
    expect(f([E("A", "2025-09-11"), E("B", "2026-03-10"), E("C", "2026-06-10"), E("D", "2026-09-10")])).toHaveLength(1);
    expect(f([E("A", "2026-01-10"), E("B", "2026-03-10"), E("C", "2026-06-10"), E("D", "2026-09-10", { patient_code: "BN2" })])).toHaveLength(0);
  });
  it("thiếu mã người bệnh/ngày → chưa đánh giá được (không Đạt)", () => {
    const r = run([E("A", "2026-01-10", { patient_code: null }), E("B", "2026-03-10")]);
    const ev = r.ev["DVKT_JOINT_INJECTION_OVER_CASE_CAP"];
    expect(ev.insufficient).toBe(1); expect(ev.passed).toBe(1);
  });
});
