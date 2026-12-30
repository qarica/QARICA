import { describe, expect, it } from "vitest";
import { runDvktChecks } from "./bhyt-dvkt-rules";
import { EYE_QTKT_TIMES } from "./bhyt-eye-qtkt-time.generated";
import { caseGuide } from "./bhyt-explain";

const L = (o: object) => ({ case_ref: "LK1", patient_code: "BN1", department: null, icd: null, item_code: "14.0206.0001", item_name: "Bơm rửa lệ đạo", quantity: 1, unit_price: 100, amount: 100, order_date: "2026-12-10", ordering_staff: null, performing_staff: null, ...o });
const eye = (o: object[]) => runDvktChecks(o.map(L) as never).filter((f) => f.rule_code === "DVKT_EYE_QTKT_SHORT_TIME");

describe("Kỹ thuật Mắt không đủ thời gian (DVKT_64, QĐ 3517/3518/3519)", () => {
  it("bảng thời gian đủ 3 quyết định, mỗi dòng có mức tối thiểu ≤ tối đa", () => {
    expect(new Set(EYE_QTKT_TIMES.map((t) => t[1]))).toEqual(new Set(["3517", "3518", "3519"]));
    expect(EYE_QTKT_TIMES.length).toBeGreaterThan(350);
    for (const t of EYE_QTKT_TIMES) expect(t[4] > 0 && t[4] <= t[5], t[3]).toBe(true);
  });
  it("ngắn hơn mức tối thiểu: cảnh báo thấp, không tính tiền, có số QĐ và STT", () => {
    const f = eye([{ exec_at: "2026-12-10T08:00", result_at: "2026-12-10T08:03" }]);
    expect(f).toHaveLength(1);
    expect(f[0].risk_level).toBe("LOW");
    expect(f[0].amount_at_risk).toBeNull();
    expect(f[0].description).toContain("3 phút");
    expect(f[0].description).toContain("QĐ 3517/QĐ-BYT");
    expect(f[0].description).toContain("STT 346");
  });
  it("đủ thời gian, thiếu giờ, khác chương hoặc tên không khớp: không báo", () => {
    expect(eye([{ exec_at: "2026-12-10T08:00", result_at: "2026-12-10T08:05" }])).toEqual([]);
    expect(eye([{ exec_at: "2026-12-10", result_at: "2026-12-10" }])).toEqual([]);
    expect(eye([{ item_code: "02.0001.0001", exec_at: "2026-12-10T08:00", result_at: "2026-12-10T08:01" }])).toEqual([]);
    expect(eye([{ item_name: "Bơm rửa lệ đạo hai mắt kèm thông", exec_at: "2026-12-10T08:00", result_at: "2026-12-10T08:01" }])).toEqual([]);
  });
  it("giờ dạng có khoảng trắng vẫn đọc được; mức đề xuất chưa ban hành chỉ ghi tham khảo", () => {
    const f = eye([{ item_name: "Tiêm hậu nhãn cầu", exec_at: "2026-12-10 08:00", result_at: "2026-12-10 08:06" }]);
    expect(f).toHaveLength(1);
    expect(f[0].description).toContain("chưa ban hành");
  });
  it("có hướng dẫn xử lý", () => {
    expect(caseGuide("DVKT_EYE_QTKT_SHORT_TIME")).not.toBeNull();
  });
});
