import { describe, expect, it } from "vitest";
import { DRUG_CONTRA_ICD, DRUG_CONTRA_PAIRS, DRUG_MIN_AGE } from "./bhyt-drug-safety-data";
import { DRUG_GRADE_RULES } from "./bhyt-drug-grade-data";

// Dữ liệu tham chiếu sinh từ Excel của bệnh viện: đầu vào sai thì kết luận sai, nên khóa các lỗi đã từng gặp.
describe("toàn vẹn dữ liệu an toàn thuốc", () => {
  const codes = DRUG_CONTRA_ICD.flatMap((c) => c.icd.map((x) => ({ x, c })));
  it("mã ICD đúng định dạng và không thuộc chương U (mã tạm thời, từng gặp 'U52' do lỗi nguồn)", () => {
    for (const { x } of codes) { expect(x).toMatch(/^[A-TV-Z]\d{2}(\.\d{1,2})?$/); }
  });
  it("lý do ghi kèm nhắc tới van tim/cơ tim thì mã phải thuộc chương I (từng gặp 'L35.0, L42' do gõ nhầm I→L)", () => {
    for (const c of DRUG_CONTRA_ICD) if (/van|c[ơo] tim/i.test(c.why ?? "") && /(hẹp|hep)/i.test(c.why ?? "")) for (const x of c.icd) expect(x[0]).toBe("I");
  });
  it("lisinopril+HCTZ hẹp van ĐMC dùng đúng I35.0, I42", () => {
    const r = DRUG_CONTRA_ICD.find((c) => c.drugs.some((d) => d.join("+") === "lisinopril+hydroclorothiazid") && c.icd.includes("I35.0"));
    expect(r?.icd).toEqual(["I35.0", "I42"]);
  });
  it("không có cặp thuốc tự trùng, không trùng cặp, không dòng rỗng", () => {
    const seen = new Set<string>();
    for (const p of DRUG_CONTRA_PAIRS) { const k = [p.a.join("+"), p.b.join("+")].sort().join("|"); expect(p.a.join()).not.toBe(p.b.join()); expect(seen.has(k)).toBe(false); seen.add(k); }
    for (const c of DRUG_CONTRA_ICD) { expect(c.drugs.length).toBeGreaterThan(0); expect(c.icd.length).toBeGreaterThan(0); for (const d of c.drugs) for (const w of d) expect(w.trim().length).toBeGreaterThan(2); }
    for (const a of DRUG_MIN_AGE) { expect(a.minAge).toBeGreaterThanOrEqual(1); expect(a.minAge).toBeLessThanOrEqual(18); }
  });
  it("quy tắc hạng bệnh viện: khóa không dấu, chữ thường, không trùng", () => {
    const keys = DRUG_GRADE_RULES.map((r) => r.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const r of DRUG_GRADE_RULES) { expect(r.key).toMatch(/^[a-z]+$/); expect(r.grades.length).toBeGreaterThan(0); }
  });
});
