import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MIN_SAMPLE, buildReport, outcomeOf, previousQuarter, type ReportRow } from "./bhyt-report";

const row = (status: string, amt: number, rule = "R1", note: string | null = null, dept: string | null = "d1"): ReportRow => ({ status, resolution_note: note, amount_at_risk: amt, rule_code: rule, department_id: dept });

describe("kết cục của ca", () => {
  it("ca tự đóng khi đồng bộ danh mục KHÔNG phải tránh được", () => {
    expect(outcomeOf("CLOSED", "Tự đóng khi đồng bộ phê duyệt khoa")).toBe("AUTO_CLOSED");
    expect(outcomeOf("CLOSED", "đã xử lý")).toBe("CLOSED_OTHER");
    expect(outcomeOf("CLOSED", "đã xử lý", "CORRECTED")).toBe("CORRECTED"); expect(outcomeOf("CLOSED", "Tự đóng khi đồng bộ", "CORRECTED")).toBe("AUTO_CLOSED");
    expect(outcomeOf("CORRECTED", "x")).toBe("CORRECTED"); expect(outcomeOf("REJECTED", "x")).toBe("REJECTED"); expect(outcomeOf("OPEN", null)).toBe("OPEN");
  });
});
describe("báo cáo", () => {
  it("cộng đúng số ca và tiền theo kết cục, quy tắc, khoa", () => {
    const r = buildReport([row("OPEN", 100), row("CORRECTED", 50), row("REJECTED", 25, "R2", null, null), row("CLOSED", 10, "R1", "Tự đóng khi đồng bộ")]);
    expect(r.overall.total).toEqual({ count: 4, amount: 185 });
    expect(r.overall.outcomes.CORRECTED.amount).toBe(50); expect(r.overall.outcomes.AUTO_CLOSED.count).toBe(1);
    expect(r.by_rule.find((x) => x.key === "R2")?.total.amount).toBe(25);
    expect(r.by_department.find((x) => x.key === null)?.total.count).toBe(1);
  });
  it("tỷ lệ chỉ hiện khi đủ mẫu và không tính ca mở/tự đóng", () => {
    const few = buildReport([row("CORRECTED", 1), row("EXPLAINED", 1), ...Array.from({ length: 50 }, () => row("OPEN", 1))]);
    expect(few.overall.rate).toBeNull();
    const enough = buildReport([...Array.from({ length: MIN_SAMPLE - 4 }, () => row("CORRECTED", 1)), ...Array.from({ length: 2 }, () => row("REJECTED", 1)), ...Array.from({ length: 2 }, () => row("EXPLAINED", 1)), row("OPEN", 1)]);
    expect(enough.overall.reviewed).toBe(MIN_SAMPLE); expect(enough.overall.rate).toBeCloseTo((MIN_SAMPLE - 2) / MIN_SAMPLE);
  });
  it("đổi trạng thái ghi lại kết cục để đóng ca không làm mất", () => {
    expect(readFileSync("src/app/api/bhyt-review/[id]/route.ts", "utf8")).toContain("outcome_status");
    expect(readFileSync("src/app/api/bhyt-review/bulk/route.ts", "utf8")).toContain("outcome_status");
  });
  it("quý trước", () => { expect(previousQuarter("2026-Q1")).toBe("2025-Q4"); expect(previousQuarter("2026-Q3")).toBe("2026-Q2"); expect(previousQuarter("")).toBeNull(); });
  it("route báo cáo chỉ đọc, giao diện có tab báo cáo", () => {
    const api = readFileSync("src/app/api/bhyt-review/report/route.ts", "utf8");
    expect(api).toContain('bhytApiContext("bhyt_review.view")'); expect(api).not.toMatch(/\.(insert|update|delete|upsert)\(/);
    expect(readFileSync("src/components/bhyt-review-client.tsx", "utf8")).toContain("BhytReportPanel");
  });
  it("tiền tố ghi chú tự đóng khớp với đồng bộ đã chạy trên dữ liệu thật", () => {
    expect(readFileSync("src/lib/bhyt-report.ts", "utf8")).toContain('"Tự đóng khi đồng bộ"');
  });
});

import { insurerCoverage } from "./bhyt-report";
describe("độ phủ: BHXH nêu mà hệ thống đã cảnh báo trước", () => {
  const mk = (c: string, r: string) => ({ case_ref: c, rule_code: r });
  it("đếm theo mã ca, không phân biệt hoa thường; ca BHXH nêu không tự tính là đã cảnh báo", () => {
    const rows = [mk("A1", "BHXH_XN_LAP"), mk("a1", "DUPLICATE_ITEM"), mk("B2", "BHXH_XN_LAP"), mk("C3", "DUPLICATE_ITEM")];
    expect(insurerCoverage(rows)).toEqual({ insurer_cases: 2, pre_warned: 1, rate: null });
  });
  it("đủ mẫu thì có tỷ lệ", () => {
    const rows = Array.from({ length: MIN_SAMPLE }, (_, i) => mk("C" + i, "BHXH_X")).concat(Array.from({ length: MIN_SAMPLE / 2 }, (_, i) => mk("C" + i, "R1")));
    expect(insurerCoverage(rows).rate).toBeCloseTo(0.5);
  });
});
