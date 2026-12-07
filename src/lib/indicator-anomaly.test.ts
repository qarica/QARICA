import { describe, expect, it } from "vitest";
import { detectControlChartSignals } from "./indicator-anomaly";

const mk = (vals: number[]) => vals.map((v, i) => ({ period_end: `2026-${String(i + 1).padStart(2, "0")}-28`, calculated_value: v, workflow_status: "VERIFIED" }));

describe("detectControlChartSignals", () => {
  it("không đủ kỳ thì không kết luận", () => {
    expect(detectControlChartSignals(mk([1, 2, 3]), "HIGHER_IS_BETTER").reason).toBe("insufficient_data");
  });
  it("chuỗi phẳng thì bỏ qua", () => {
    expect(detectControlChartSignals(mk([5, 5, 5, 5, 5, 5, 5, 5]), "HIGHER_IS_BETTER").reason).toBe("flat_series");
  });
  it("kỳ mới nhất tụt mạnh với chỉ số càng cao càng tốt → OUTLIER", () => {
    const r = detectControlChartSignals(mk([95, 96, 94, 95, 96, 95, 94, 70]), "HIGHER_IS_BETTER");
    expect(r.signals.map((s) => s.kind)).toContain("OUTLIER");
  });
  it("tăng vọt nhưng chiều tốt hơn thì không báo", () => {
    const r = detectControlChartSignals(mk([95, 96, 94, 95, 96, 95, 94, 130]), "HIGHER_IS_BETTER");
    expect(r.signals).toEqual([]);
  });
  it("chỉ số không có chiều: báo cả hai phía", () => {
    const r = detectControlChartSignals(mk([10, 11, 9, 10, 11, 10, 9, 40]), "NEUTRAL");
    expect(r.signals[0].kind).toBe("OUTLIER");
  });
  it("7 kỳ liên tiếp phía xấu → RUN (không cần vượt 3σ)", () => {
    const r = detectControlChartSignals(mk([120, 120, 95, 94, 93, 94, 95, 94, 93]), "HIGHER_IS_BETTER");
    expect(r.signals.map((s) => s.kind)).toContain("RUN");
  });
  it("chỉ tính kỳ đã xác minh", () => {
    const rows = mk([95, 96, 94, 95, 96, 95, 94, 70]).map((x) => ({ ...x, workflow_status: "DRAFT" }));
    expect(detectControlChartSignals(rows, "HIGHER_IS_BETTER").reason).toBe("insufficient_data");
  });
});
