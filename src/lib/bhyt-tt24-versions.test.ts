import { describe, expect, it } from "vitest";
import { EvidenceRecorder } from "./bhyt-rule-evidence";
import { runLabDrugChecks } from "./bhyt-lab-drug-rules";
import { tt24Applicability } from "./bhyt-legal-versions";
import type { ReviewLine } from "./bhyt-review-engine";

// TT 24/2025/TT-BYT (bản gốc PDF cổng Chính phủ đã đọc): hiệu lực 01/9/2025 (Điều 2 khoản 1); Điều 3 khoản 2: nội trú/ban ngày vào trước,
// ra viện từ ngày hiệu lực → áp dụng TT 24 cho TOÀN BỘ đợt điều trị.
let n = 0;
const L = (name: string, o: Partial<ReviewLine> = {}): ReviewLine => ({ case_ref: "LK1", patient_code: "BN1", department: "K", icd: "I21.0", item_code: `C${++n}`, item_name: name, quantity: 1, unit_price: 5_000_000, amount: 5_000_000, order_date: "2025-10-01", discharge_date: "2025-10-03", admit_date: "2025-10-01", visit_type: "03", ...o } as ReviewLine);
const run = (lines: ReviewLine[]) => { const R = new EvidenceRecorder(); const f = runLabDrugChecks(lines, R); return { f, codes: f.map((x) => x.rule_code), ev: R.finalize(f as never) }; };

describe("phiên bản TT 24/2025 + chuyển tiếp", () => {
  it("nội trú vào 28/8/2025, ra 03/9/2025 → TT 24 áp dụng cả đợt (xét theo ngày ra viện)", () => {
    const ap = tt24Applicability({ visit_type: "03", admit_date: "2025-08-28", order_date: "2025-08-29", discharge_date: "2025-09-03" });
    expect(ap).toMatchObject({ applies: true, basis: "TRANSITION_STAY" });
  });
  it("nội trú ra viện 31/8/2025 → không áp dụng TT 24", () => {
    expect(tt24Applicability({ visit_type: "03", admit_date: "2025-08-28", discharge_date: "2025-08-31" })).toMatchObject({ applies: false });
  });
  it("nội trú thiếu ngày ra viện → thiếu dữ liệu, không kết luận", () => {
    expect(tt24Applicability({ visit_type: "03", admit_date: "2025-08-28", order_date: "2025-10-01" }).applies).toBeNull();
  });
  it("ngoại trú xét theo ngày thực hiện/y lệnh, không theo chuyển tiếp nội trú", () => {
    expect(tt24Applicability({ visit_type: "02", order_date: "2025-08-31", discharge_date: "2025-09-05" })).toMatchObject({ applies: false, basis: "SERVICE_DATE" });
    expect(tt24Applicability({ visit_type: "02", order_date: "2025-09-01" })).toMatchObject({ applies: true });
  });
  it("loại KCB không rõ và các mốc ngày nằm hai phía → không kết luận", () => {
    expect(tt24Applicability({ visit_type: null, admit_date: "2025-08-30", discharge_date: "2025-09-02" }).applies).toBeNull();
  });
  it("loại KCB không rõ, chỉ có ngày y lệnh trước hiệu lực và thiếu ngày ra viện → không kết luận (có thể nội trú ra viện sau 01/9)", () => {
    expect(tt24Applicability({ visit_type: null, order_date: "2025-03-01" }).applies).toBeNull();
    expect(tt24Applicability({ visit_type: null, order_date: "2025-03-01", discharge_date: "2025-03-05" }).applies).toBe(false);
  });
  it("IOL: y lệnh 29/8, ra viện 03/9 (nội trú) → áp trần 3.000.000 cho cả đợt; ra viện 31/8 → không", () => {
    const inside = run([L("Thủy tinh thể nhân tạo mềm", { order_date: "2025-08-29", admit_date: "2025-08-28", discharge_date: "2025-09-03" })]);
    expect(inside.f.find((x) => x.rule_code === "VTYT_IOL_OVER_PRICE_CAP")?.amount_at_risk).toBe(2_000_000);
    const before = run([L("Thủy tinh thể nhân tạo mềm", { order_date: "2025-08-29", admit_date: "2025-08-28", discharge_date: "2025-08-31" })]);
    expect(before.codes).not.toContain("VTYT_IOL_OVER_PRICE_CAP");
  });
  it("IOL: nội trú thiếu ngày ra viện → ghi thiếu dữ liệu, không có phát hiện", () => {
    const r = run([L("Thủy tinh thể nhân tạo mềm", { discharge_date: null })]);
    expect(r.codes).not.toContain("VTYT_IOL_OVER_PRICE_CAP");
  });
});

describe("VTYT bổ sung theo TT 24/2025 (STT 88a, 97a, 174a)", () => {
  it("NKQ cửa hút trên bóng chèn: không có thở máy → cảnh báo cần đối chiếu (không tiền); có thở máy → không báo", () => {
    const noVent = run([L("Ống nội khí quản có cửa hút trên bóng chèn (Hi-Low EVAC)")]);
    const f = noVent.f.find((x) => x.rule_code === "LAB_NEED_SUBGLOTTIC_ETT_NO_VENTILATION");
    expect(f).toBeTruthy(); expect(f?.amount_at_risk ?? null).toBeNull();
    expect(run([L("Ống nội khí quản có cửa hút trên bóng chèn (Hi-Low EVAC)"), L("Thở máy (xâm nhập)")]).codes).not.toContain("LAB_NEED_SUBGLOTTIC_ETT_NO_VENTILATION");
  });
  it("NKQ thường (không cửa hút trên bóng chèn) không bị báo", () => {
    expect(run([L("Ống nội khí quản 7.5")]).codes).not.toContain("LAB_NEED_SUBGLOTTIC_ETT_NO_VENTILATION");
  });
  it("trước 01/9/2025 (ra viện 30/8) không áp dụng STT 88a", () => {
    expect(run([L("Ống nội khí quản có cửa hút trên bóng chèn", { order_date: "2025-08-28", admit_date: "2025-08-27", discharge_date: "2025-08-30" })]).codes).not.toContain("LAB_NEED_SUBGLOTTIC_ETT_NO_VENTILATION");
  });
  it("bộ dẫn lưu kín: có phẫu thuật sọ não → không báo; không có → cảnh báo", () => {
    expect(run([L("Bộ dẫn lưu kín 500ml")]).codes).toContain("LAB_NEED_CLOSED_DRAIN_SET_NO_CRANIAL_SURGERY");
    expect(run([L("Bộ dẫn lưu kín 500ml"), L("Phẫu thuật mở sọ lấy máu tụ ngoài màng cứng")]).codes).not.toContain("LAB_NEED_CLOSED_DRAIN_SET_NO_CRANIAL_SURGERY");
  });
  it("điện cực kích thích não sâu: chỉ hợp lệ khi có phẫu thuật đặt điện cực sâu (Parkinson)", () => {
    expect(run([L("Hệ thống điện cực (Máy) kích thích não sâu")]).codes).toContain("LAB_NEED_DEEP_BRAIN_STIM_NO_PARKINSON_PROCEDURE");
    expect(run([L("Hệ thống điện cực (Máy) kích thích não sâu"), L("Phẫu thuật đặt điện cực sâu điều trị bệnh Parkinson")]).codes).not.toContain("LAB_NEED_DEEP_BRAIN_STIM_NO_PARKINSON_PROCEDURE");
  });
});
