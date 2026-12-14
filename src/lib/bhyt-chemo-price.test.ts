import { describe, expect, it } from "vitest";
import { runPtttCdhaChecks } from "./bhyt-pttt-cdha-rules";
import { EvidenceRecorder } from "./bhyt-rule-evidence";

const L = (o: object) => ({ case_ref: "C1", department: "K", icd: null, item_code: "03.2793.1169", item_name: "Truyền hóa chất tĩnh mạch", quantity: 1, unit_price: 500000, amount: 500000, order_date: "2026-01-02", visit_type: "03", line_id: "L1", ...o });
const run = (ls: object[]) => runPtttCdhaChecks(ls as never).filter((f) => f.rule_code === "DVKT_CHEMO_INPATIENT_OUTPATIENT_PRICE");

describe("DVKT_CHEMO_INPATIENT_OUTPATIENT_PRICE (TT 22/2023 PL3 STT 1181/1182)", () => {
  it("mã giá ngoại trú ở ca nội trú → cảnh báo, tiền null (thiếu bảng giá)", () => {
    const f = run([L({}), L({ item_code: "12.0368.1169", line_id: "L2" })]);
    expect(f).toHaveLength(2);
    expect(f.every((x) => x.amount_at_risk === null)).toBe(true);
  });
  it("ca ngoại trú hoặc mã giá nội trú (…2040) → không cảnh báo", () => {
    expect(run([L({ visit_type: "01" })])).toHaveLength(0);
    expect(run([L({ item_code: "03.2793.2040" })])).toHaveLength(0);
  });
  it("thiếu hoặc sai loại KCB → noData, không kết luận", () => {
    const rec = new EvidenceRecorder();
    const out = runPtttCdhaChecks([L({ visit_type: null }), L({ visit_type: "abc", line_id: "L3" })] as never, rec);
    expect(out.filter((f) => f.rule_code === "DVKT_CHEMO_INPATIENT_OUTPATIENT_PRICE")).toHaveLength(0);
    expect(rec.finalize([]).DVKT_CHEMO_INPATIENT_OUTPATIENT_PRICE).toMatchObject({ insufficient: 2 });
  });
});
