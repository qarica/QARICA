import { describe, expect, it } from "vitest";
import { runIntervalChecks } from "./bhyt-interval-rules";
import { runLabDrugChecks } from "./bhyt-lab-drug-rules";

const L = (name: string, code: string, day: string, case_ref: string) => ({ case_ref, patient_code: "BN1", department: null, icd: null, item_code: code, item_name: name, quantity: 1, unit_price: 100, amount: 100, order_date: day });
const topic = (code: string, cost: string) => ({ id: "t", code, name: "Cấu hình tổ chức", min_interval_days: 90, cost_codes: [cost] });

describe("Quy tắc khoảng cách cấu hình chuyên đề không báo trùng quy tắc thư viện", () => {
  it("HbA1c: LAB_INTERVAL_HBA1C_90D bắt, cấu hình chuyên đề cùng dịch vụ không báo thêm", () => {
    const lines = [L("Định lượng HbA1c", "H1", "2026-01-01", "A"), L("Định lượng HbA1c", "H1", "2026-02-01", "B")];
    expect(runLabDrugChecks(lines as never).map((f) => f.rule_code)).toContain("LAB_INTERVAL_HBA1C_90D");
    expect(runIntervalChecks(lines as never, [topic("X1", "H1")] as never)).toHaveLength(0);
  });
  it("dịch vụ chưa có trong thư viện quy tắc vẫn chạy theo cấu hình chuyên đề, không gắn tiền", () => {
    const lines = [L("Điện tim thường quy", "E1", "2026-01-01", "A"), L("Điện tim thường quy", "E1", "2026-02-01", "B")];
    const f = runIntervalChecks(lines as never, [topic("X2", "E1")] as never);
    expect(f).toHaveLength(1);
    expect(f[0].amount_at_risk).toBeNull();
  });
});
