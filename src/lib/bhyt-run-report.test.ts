import { E } from "./bhyt-rule-evidence-fixture";
import { describe, expect, it } from "vitest";
import { buildRunReport } from "./bhyt-run-report";
import { buildRuleCatalog } from "./bhyt-rule-catalog";

describe("buildRunReport — mỗi quy tắc đúng một trạng thái, có lý do", () => {
  const total = buildRuleCatalog().length;
  const r = buildRunReport({
    byRule: { BED_MULTI_DEPT_DAY_OVER: 2, DUPLICATE_ITEM: 1 },
    coverage: { reference_missing: [{ rule_codes: ["REF_STAFF_OUT_OF_SCOPE"], reason: "Thiếu phạm vi" }], insufficient_data: [{ key: "staff_same_time", count: 5, reason: "Thiếu mã BN" }, { key: "cross_family_skipped", count: 1, reason: "Quá lớn" }] },
    disabledRules: ["EXAM_OVER_CAPACITY"], evaluated: { LAB_INTERVAL_HBA1C_90D: E({ applicable: 4, evaluated: 4, passed: 4 }), LAB_NEED_TROPONIN_NO_CARDIAC: E({}) }, now: new Date("2026-12-13T00:00:00Z"),
  });
  const st = (c: string) => r.rules.find((x) => x.code === c)!;
  it("tổng sáu trạng thái = tổng quy tắc", () => { expect(Object.values(r.statuses).reduce((a, b) => a + b, 0)).toBe(total); expect(r.rules).toHaveLength(total); });
  it("có phát hiện → FAIL/REVIEW_REQUIRED theo độ chắc chắn của quy tắc", () => { expect(["FAIL", "REVIEW_REQUIRED"]).toContain(st("BED_MULTI_DEPT_DAY_OVER").status); expect(st("DUPLICATE_ITEM").findings).toBe(1); });
  it("thiếu danh mục → REFERENCE_MISSING; thiếu dữ liệu → INSUFFICIENT_DATA; tắt → NOT_APPLICABLE; còn lại PASS", () => {
    expect(st("REF_STAFF_OUT_OF_SCOPE").status).toBe("REFERENCE_MISSING");
    expect(st("ADMIN_STAFF_SAME_TIME_MULTI_PATIENT").status).toBe("INSUFFICIENT_DATA");
    expect(st("BED_OVER_CAPACITY").status).toBe("INSUFFICIENT_DATA"); // họ liên người bệnh bị bỏ qua → không phải PASS
    expect(st("EXAM_OVER_CAPACITY").status).toBe("NOT_APPLICABLE");
    // PASS chỉ khi có bằng chứng thực thi (số dòng đã đánh giá > 0); không có bằng chứng → INSUFFICIENT_DATA; phạm vi 0 dòng → NOT_APPLICABLE
    expect(st("LAB_INTERVAL_HBA1C_90D").status).toBe("PASS");
    expect(st("LAB_INTERVAL_HBA1C_90D").reason).toContain("4/4");
    expect(st("LAB_NEED_TROPONIN_NO_CARDIAC").status).toBe("NOT_APPLICABLE");
    expect(st("LAB_INTERVAL_URIC_ACID_90D").status).toBe("INSUFFICIENT_DATA");
    expect(r.statuses.PASS).toBe(1);
    expect(buildRunReport({ byRule: {}, coverage: null }).statuses.PASS).toBe(0); // không có evaluated → không PASS nào
  });
  it("trạng thái pháp lý tách bạch: đã đối chiếu văn bản gốc ≠ chưa xác minh", () => {
    expect(st("BED_MULTI_DEPT_DAY_OVER").legal).toBe("VERIFIED"); expect(st("DUPLICATE_ITEM").legal).toBe("UNVERIFIED");
    expect(r.legal.verified + r.legal.partial + r.legal.unverified).toBe(total);
  });
});
