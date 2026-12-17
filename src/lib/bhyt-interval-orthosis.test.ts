import { describe, expect, it } from "vitest";
import { runIntervalChecks, intervalRuleCode, type IntervalTopic } from "./bhyt-interval-rules";
import { EvidenceRecorder, validateEvidence } from "./bhyt-rule-evidence";
import type { ReviewLine } from "./bhyt-review-engine";

// VBHN 17/VBHN-BYT Danh mục 2 mục 21–23 (bản gốc đã đối chiếu, trang 35): áo nẹp TLSO/LSO cách nhau ≥ 3 tháng (<18 tuổi) / 6 tháng (≥18); nẹp WHO ≥ 10 ngày.
const WHO: IntervalTopic = { code: null, name: "DVKT có điều kiện: Kỹ thuật sử dụng nẹp cổ bàn tay WHO", cost_codes: ["17.0149.0241"], min_interval_days: 10 };
const TLSO: IntervalTopic = { code: null, name: "DVKT có điều kiện: Kỹ thuật sử dụng áo nẹp chỉnh hình cột sống ngực- thắt lưng TLSO", cost_codes: ["17.0147.0241"], min_interval_days: 89 };
const L = (case_ref: string, day: string | null, code = "17.0149.0241", patient: string | null = "P1") => ({ case_ref, patient_code: patient, department: "K", item_code: code, item_name: "Nẹp", order_date: day, quantity: 1, unit_price: 100, amount: 100, line_id: `${case_ref}-${day}` }) as unknown as ReviewLine;

describe("khoảng cách giữa các đợt nẹp/áo nẹp (DM2 mục 21–23)", () => {
  it("WHO: cách 9 ngày bị cảnh báo; đúng 10 ngày và 30 ngày thì không", () => {
    expect(runIntervalChecks([L("A", "2026-01-01"), L("B", "2026-01-10")], [WHO]).length).toBe(1);
    expect(runIntervalChecks([L("A", "2026-01-01"), L("B", "2026-01-11")], [WHO]).length).toBe(0);
    expect(runIntervalChecks([L("A", "2026-01-01"), L("B", "2026-01-31")], [WHO]).length).toBe(0);
  });
  it("TLSO: cách 60 ngày cảnh báo; 89 ngày (3 tháng) không; cảnh báo ghi cần đối chiếu tuổi, không tiền", () => {
    const f = runIntervalChecks([L("A", "2026-01-01", "17.0147.0241"), L("B", "2026-03-02", "17.0147.0241")], [TLSO]);
    expect(f.length).toBe(1);
    expect(runIntervalChecks([L("A", "2026-01-01", "17.0147.0241"), L("B", "2026-03-31", "17.0147.0241")], [TLSO]).length).toBe(0);
    expect(intervalRuleCode(TLSO)).toMatch(/^INTERVAL_/);
  });
  it("thiếu mã người bệnh/ngày y lệnh → noData, không kết luận; người bệnh khác nhau không ghép", () => {
    const rec = new EvidenceRecorder();
    const none = runIntervalChecks([L("A", "2026-01-01"), L("B", null)], [WHO], rec);
    expect(none).toEqual([]);
    const ev = rec.finalize([])[intervalRuleCode(WHO)];
    expect(ev.insufficient).toBe(1); expect(ev.evaluated).toBe(1); expect(ev.failed).toBe(0);
    expect(validateEvidence(ev)).toBeNull();
    expect(runIntervalChecks([L("A", "2026-01-01", "17.0149.0241", null), L("B", "2026-01-03", "17.0149.0241", null)], [WHO])).toEqual([]);
    expect(runIntervalChecks([L("A", "2026-01-01", "17.0149.0241", "P1"), L("B", "2026-01-03", "17.0149.0241", "P2")], [WHO])).toEqual([]);
  });
  it("hai dòng cùng một hồ sơ (cùng lượt KCB) không bị coi là hai đợt", () => {
    expect(runIntervalChecks([L("A", "2026-01-01"), L("A", "2026-01-02")], [WHO]).length).toBe(0);
  });
});
