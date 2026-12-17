import { describe, expect, it } from "vitest";
import { addCalendarMonths, CALENDAR_SPECS, intervalRuleCode, runIntervalChecks, type IntervalTopic } from "./bhyt-interval-rules";
import { EvidenceRecorder, validateEvidence } from "./bhyt-rule-evidence";
import type { ReviewLine } from "./bhyt-review-engine";

// VBHN 17/VBHN-BYT Danh mục 2 mục 20–23 (bản gốc đã đọc, trang 35): SWASH ngoại trú ≥10 ngày (nội trú 01 lần/lượt); TLSO/LSO ≥3 tháng (<18 tuổi) / ≥6 tháng (≥18 tuổi) — THÁNG LỊCH; WHO ≥10 ngày.
const T = (code: string, name: string): IntervalTopic => ({ code: null, name, cost_codes: [code], min_interval_days: null });
const SWASH = T("17.0143.0241", "SWASH"), TLSO = T("17.0147.0241", "TLSO"), LSO = T("17.0148.0241", "LSO"), WHO = T("17.0149.0241", "WHO");
const L = (case_ref: string, day: string | null, o: { code?: string; patient?: string | null; birth?: string | null; visit?: string | null } = {}) => ({
  case_ref, patient_code: o.patient === undefined ? "P1" : o.patient, department: "K", item_code: o.code ?? "17.0149.0241", item_name: "Nẹp", order_date: day, birth_date: o.birth === undefined ? "2000-01-01" : o.birth,
  visit_type: o.visit === undefined ? "02" : o.visit, quantity: 1, unit_price: 100, amount: 100, line_id: `${case_ref}-${day}`,
}) as unknown as ReviewLine;
// Quy tắc tích hợp sẵn: mã quy tắc theo mã kỹ thuật chuẩn, độc lập mã/tên chuyên đề.
const RC = (t: IntervalTopic) => intervalRuleCode({ code: t.cost_codes[0], name: "", cost_codes: [], min_interval_days: null });
const run = (topic: IntervalTopic, a: ReviewLine, b: ReviewLine, rec?: EvidenceRecorder) => runIntervalChecks([a, b], [topic], rec);

describe("addCalendarMonths — tháng lịch, không quy đổi 30/90 ngày", () => {
  it("cuối tháng lùi về ngày cuối tháng đích; qua năm; năm nhuận", () => {
    expect(addCalendarMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addCalendarMonths("2028-01-31", 1)).toBe("2028-02-29");
    expect(addCalendarMonths("2026-11-15", 3)).toBe("2027-02-15");
    expect(addCalendarMonths("2026-05-01", 3)).toBe("2026-08-01");
    expect(addCalendarMonths("2026-01-31", 3)).toBe("2026-04-30");
  });
});
describe("TLSO/LSO (mục 21/22): tháng lịch theo tuổi", () => {
  const minor = { birth: "2015-05-01", code: "17.0147.0241" };
  it("dưới 18 tuổi: 3 tháng lịch — 01/05 → 01/08 hợp lệ, 31/07 (91 ngày) VI PHẠM (90 ngày cứng sẽ bỏ sót)", () => {
    expect(run(TLSO, L("A", "2026-05-01", minor), L("B", "2026-08-01", minor)).length).toBe(0);
    const f = run(TLSO, L("A", "2026-05-01", minor), L("B", "2026-07-31", minor));
    expect(f.length).toBe(1); expect(f[0].amount_at_risk).toBeNull(); expect(f[0].description).toContain("17-vbhn-byt.pdf"); expect(f[0].description).toContain("mục 21");
  });
  it("ngày cuối tháng: 31/01 + 3 tháng = 30/04 → 29/04 vi phạm, 30/04 hợp lệ", () => {
    expect(run(TLSO, L("A", "2026-01-31", minor), L("B", "2026-04-29", minor)).length).toBe(1);
    expect(run(TLSO, L("A", "2026-01-31", minor), L("B", "2026-04-30", minor)).length).toBe(0);
  });
  it("từ đủ 18 tuổi: 6 tháng — cách 3 tháng vi phạm; 30/06 vi phạm; 01/07 hợp lệ (LSO)", () => {
    const adult = { birth: "2000-01-01", code: "17.0148.0241" };
    expect(run(LSO, L("A", "2026-01-01", adult), L("B", "2026-04-01", adult)).length).toBe(1);
    expect(run(LSO, L("A", "2026-01-01", adult), L("B", "2026-06-30", adult)).length).toBe(1);
    expect(run(LSO, L("A", "2026-01-01", adult), L("B", "2026-07-01", adult)).length).toBe(0);
  });
  it("biên 18 tuổi: đúng sinh nhật 18 áp 6 tháng; hôm trước sinh nhật vẫn 3 tháng", () => {
    const o = { birth: "2008-04-01", code: "17.0147.0241" };
    expect(run(TLSO, L("A", "2026-01-01", o), L("B", "2026-04-01", o)).length).toBe(1); // 18 tuổi: cần 6 tháng
    expect(run(TLSO, L("A", "2025-12-30", o), L("B", "2026-03-31", o)).length).toBe(0); // còn 17 tuổi, 3 tháng đủ
  });
  it("thiếu ngày sinh/tuổi: <3 tháng vẫn vi phạm (mốc thấp nhất mọi lứa tuổi); 3–6 tháng KHÔNG kết luận (noData); ≥6 tháng đạt", () => {
    const u = { birth: null, code: "17.0147.0241" };
    const f = run(TLSO, L("A", "2026-01-01", u), L("B", "2026-02-15", u)); expect(f.length).toBe(1); expect(f[0].description).toContain("chưa biết tuổi");
    const rec = new EvidenceRecorder();
    expect(run(TLSO, L("A", "2026-01-01", u), L("B", "2026-05-01", u), rec)).toEqual([]);
    const ev = rec.finalize([])[RC(TLSO)]; expect(ev.insufficient).toBe(1); expect(ev.evaluated).toBe(1); expect(validateEvidence(ev)).toBeNull();
    expect(run(TLSO, L("A", "2026-01-01", u), L("B", "2026-07-01", u))).toEqual([]);
  });
  it("tuổi lấy từ cột tuổi khi không có ngày sinh", () => {
    const mk = (c: string, d: string) => ({ ...(L(c, d, { birth: null, code: "17.0147.0241" }) as object), age_years: 30 }) as unknown as ReviewLine;
    expect(run(TLSO, mk("A", "2026-01-01"), mk("B", "2026-04-01")).length).toBe(1);
  });
});
describe("WHO (mục 23) và SWASH (mục 20): ngày; SWASH chỉ ngoại trú", () => {
  it("WHO: 9 ngày vi phạm; đúng 10 ngày hợp lệ", () => {
    expect(run(WHO, L("A", "2026-01-01"), L("B", "2026-01-10")).length).toBe(1);
    expect(run(WHO, L("A", "2026-01-01"), L("B", "2026-01-11")).length).toBe(0);
  });
  it("SWASH ngoại trú: 9 ngày vi phạm, 10 ngày hợp lệ", () => {
    const o = { code: "17.0143.0241", visit: "02" };
    expect(run(SWASH, L("A", "2026-01-01", o), L("B", "2026-01-10", o)).length).toBe(1);
    expect(run(SWASH, L("A", "2026-01-01", o), L("B", "2026-01-11", o)).length).toBe(0);
  });
  it("SWASH nội trú (03/04): mỗi lượt 01 lần, không có khoảng cách giữa các lượt → không cảnh báo", () => {
    expect(run(SWASH, L("A", "2026-01-01", { code: "17.0143.0241", visit: "03" }), L("B", "2026-01-03", { code: "17.0143.0241", visit: "03" }))).toEqual([]);
    expect(run(SWASH, L("A", "2026-01-01", { code: "17.0143.0241", visit: "02" }), L("B", "2026-01-03", { code: "17.0143.0241", visit: "03" }))).toEqual([]);
  });
  it("SWASH thiếu MA_LOAI_KCB → noData, không kết luận", () => {
    const rec = new EvidenceRecorder(); const o = { code: "17.0143.0241", visit: null };
    expect(run(SWASH, L("A", "2026-01-01", o), L("B", "2026-01-03", o), rec)).toEqual([]);
    const ev = rec.finalize([])[RC(SWASH)]; expect(ev.insufficient).toBe(1); expect(validateEvidence(ev)).toBeNull();
  });
});
describe("dữ liệu thiếu và chống trùng", () => {
  it("thiếu mã người bệnh/ngày y lệnh: không ghép, noData; người bệnh khác nhau không ghép; cùng hồ sơ không phải hai đợt", () => {
    const rec = new EvidenceRecorder();
    expect(run(WHO, L("A", "2026-01-01"), L("B", null), rec)).toEqual([]);
    expect(rec.finalize([])[RC(WHO)].insufficient).toBe(1);
    expect(run(WHO, L("A", "2026-01-01", { patient: null }), L("B", "2026-01-03", { patient: null }))).toEqual([]);
    expect(run(WHO, L("A", "2026-01-01"), L("B", "2026-01-03", { patient: "P2" }))).toEqual([]);
    expect(run(WHO, L("A", "2026-01-01"), L("A", "2026-01-02"))).toEqual([]);
  });
  it("ba đợt liên tiếp: mỗi đợt chỉ so với đợt liền trước, mỗi vi phạm một finding, không tiền", () => {
    const f = runIntervalChecks([L("A", "2026-01-01"), L("B", "2026-01-05"), L("C", "2026-01-08")], [WHO]);
    expect(f.length).toBe(2); expect(f.every((x) => x.amount_at_risk === null)).toBe(true);
  });
  it("mọi spec có căn cứ mục, trang và link bản gốc", () => {
    for (const s of CALENDAR_SPECS) { expect(s.clause).toMatch(/Danh mục 2, mục \d+/); expect(s.page).toBeGreaterThan(0); expect(s.url).toMatch(/^https:\/\/datafiles\.chinhphu\.vn\/.*17-vbhn-byt\.pdf$/); }
  });
});

import { lineAge } from "./bhyt-lab-drug-rules";
describe("tuổi theo lịch (sửa lệch 365,25 ngày/năm ở biên 18/65)", () => {
  it("đúng sinh nhật ra số nguyên; trước sinh nhật 1 ngày < số tròn", () => {
    const at = (birth: string, day: string) => lineAge({ birth_date: birth, order_date: day } as unknown as ReviewLine);
    expect(at("2008-04-01", "2026-04-01")).toBe(18);
    expect(at("2008-04-01", "2026-03-31")!).toBeLessThan(18);
    expect(at("1961-03-01", "2026-03-01")).toBe(65);
    expect(at("2008-02-29", "2026-03-01")).toBe(18); // sinh 29/02: năm không nhuận tính 01/03
    expect(at("2008-04-01", "2026-04-02")!).toBeGreaterThan(18);
  });
});
