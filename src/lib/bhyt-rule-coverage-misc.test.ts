import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { runSharedBedChecks } from "./bhyt-shared-bed";
import { parseXmlExtras, runChronicVisitTypeChecks } from "./bhyt-xml-standard";
import { runReferenceChecks } from "./bhyt-reference-rules";
import { runStaffScopeChecks } from "./bhyt-staff-scope";
import { applyAssumedMaNhom } from "./test-ma-nhom";
applyAssumedMaNhom();
import { buildRuleCatalog } from "./bhyt-rule-catalog";

const B = (o: object) => ({ case_ref: "A", patient_code: "A", department: "Khoa Nội", item_code: "37.8B00.0001", item_name: "Ngày giường", bed_code: "H.1.001", quantity: 1, unit_price: 300000, benefit_rate: 80, pay_ratio: 100, order_at: "2026-12-10T00:00", result_at: "2026-12-10T23:59", ...o });

describe("BED_SHARED_UNDERPAID_RATIO", () => {
  it("bắt khi hai người trùng giường > 4 giờ nhưng thanh toán 100%", () => {
    const f = runSharedBedChecks([B({}), B({ case_ref: "B", patient_code: "B", order_at: "2026-12-10T08:00", result_at: "2026-12-10T20:00" })] as never, () => true);
    expect(f.length).toBe(2);
    expect(f.every((x) => x.rule_code === "BED_SHARED_UNDERPAID_RATIO")).toBe(true);
  });
  it("không bắt khi một người một giường hoặc đã thanh toán 50%", () => {
    expect(runSharedBedChecks([B({})] as never, () => true)).toEqual([]);
    expect(runSharedBedChecks([B({ pay_ratio: 50 }), B({ case_ref: "B", patient_code: "B", pay_ratio: 50, order_at: "2026-12-10T08:00", result_at: "2026-12-10T20:00" })] as never, () => true)).toEqual([]);
  });
});

describe("XML_CHRONIC_VISIT_TYPE_01", () => {
  const hdr = ["MA_LK", "MA_DICH_VU", "MA_BENH_CHINH", "MA_LOAI_KCB", "T_BHTT"];
  it("bắt từ lượt thứ 3 cùng người bệnh, ICD mạn tính, loại KCB 01; không bắt lượt 1-2, ICD khác, loại khác", () => {
    const ex = parseXmlExtras([hdr, ["A", "X", "I10", "01"], ["B", "X", "I10", "01"], ["C", "X", "I10", "01"], ["D", "X", "I10", "02"], ["E", "X", "J00", "01"]], 0);
    const p = new Map([["a", "P1"], ["b", "P1"], ["c", "P1"], ["d", "P1"], ["e", "P1"]]);
    const f = runChronicVisitTypeChecks(ex, p);
    expect(f.map((x) => `${x.case_ref}:${x.rule_code}`)).toEqual(["C:XML_CHRONIC_VISIT_TYPE_01"]);
  });
});

describe("REF_VTYT_NOT_IN_CATALOG", () => {
  const item = (kind: string, code: string | null, attrs: object = {}) => ({ kind, code, name: null, name_key: null, period: null, valid_from: null, valid_to: null, attrs }) as never;
  const L = (code: string, group: string | null) => ({ case_ref: "LK1", patient_code: "BN1", department: null, icd: null, item_code: code, item_name: "Chỉ phẫu thuật", quantity: 1, unit_price: 100, amount: 100, order_date: "2026-03-10", group_code: group });
  const run = (lines: object[], items: object[]) => runReferenceChecks(lines as never, { items: items as never }).map((f) => f.rule_code);
  it("bắt VTYT không có trong danh mục khi danh mục đã nạp; không bắt khi mã có trong danh mục, khi chưa nạp danh mục, hoặc khi không phải nhóm VTYT", () => {
    const cat = [item("VTYT_CATALOG", "V1")];
    expect(run([L("V9", "9")], cat)).toContain("REF_VTYT_NOT_IN_CATALOG");
    expect(run([L("V1", "9")], cat)).not.toContain("REF_VTYT_NOT_IN_CATALOG");
    expect(run([L("V9", "9")], [])).not.toContain("REF_VTYT_NOT_IN_CATALOG");
    expect(run([L("V9", "3")], cat)).not.toContain("REF_VTYT_NOT_IN_CATALOG");
  });
});

describe("REF_STAFF_OUT_OF_SCOPE", () => {
  const L = (o: object) => ({ case_ref: "LK1", patient_code: "BN1", department: "K1", icd: null, item_code: "T1", item_name: "Kỹ thuật A", quantity: 1, unit_price: 100, amount: 500, order_date: "2026-03-10", ordering_staff: "BS1", performing_staff: "BS2", ...o });
  const deps = (status: string, calls: string[][] = []) => ({
    resolvePractitioner: (c: string | null | undefined) => (c === "BS2" ? "P2" : null),
    pl1Of: new Map([["t1", "PL1-A"]]), catalogId: new Map([["pl1-a", "TECH-A"]]),
    checkScope: async (pid: string, ids: string[]) => { calls.push([pid, ...ids]); return ids.map((technique_id) => ({ technique_id, status })); },
  });
  it("bắt khi người thực hiện đã nhận diện làm kỹ thuật có trạng thái OUT_OF_SCOPE", async () => {
    const f = await runStaffScopeChecks([L({})] as never, deps("OUT_OF_SCOPE"));
    expect(f.map((x) => x.rule_code)).toEqual(["REF_STAFF_OUT_OF_SCOPE"]);
    expect(f[0].amount_at_risk).toBe(500);
  });
  it("không bắt khi trong phạm vi, khi không nhận diện được người thực hiện, hoặc khi mã dịch vụ không có trong danh mục kỹ thuật", async () => {
    expect(await runStaffScopeChecks([L({})] as never, deps("IN_SCOPE"))).toEqual([]);
    expect(await runStaffScopeChecks([L({ performing_staff: "BS9" })] as never, deps("OUT_OF_SCOPE"))).toEqual([]);
    expect(await runStaffScopeChecks([L({ item_code: "T9" })] as never, deps("OUT_OF_SCOPE"))).toEqual([]);
  });
  it("mỗi kỹ thuật của một người chỉ tra một lần dù có nhiều dòng", async () => {
    const calls: string[][] = [];
    await runStaffScopeChecks([L({}), L({ case_ref: "LK2" })] as never, deps("IN_SCOPE", calls));
    expect(calls).toEqual([["P2", "TECH-A"]]);
  });
  it("route import dùng hàm này", () => {
    expect(readFileSync("src/app/api/bhyt-review/import/route.ts", "utf8")).toContain("runStaffScopeChecksDetailed(normLines");
  });
});

// Chốt chặn: mọi quy tắc trong danh mục phải được nhắc trong ít nhất một test (ngoài chính file này không đủ, phải có test thật chạy quy tắc).
describe("mọi quy tắc trong danh mục đều có test", () => {
  it("không còn mã quy tắc nào chưa có test nhắc đến", () => {
    const all = readdirSync("src/lib").filter((f) => f.endsWith(".test.ts") && f !== "bhyt-rule-catalog.test.ts" && f !== "bhyt-rule-coverage-guard.test.ts").map((f) => readFileSync(`src/lib/${f}`, "utf8")).join("\n");
    // Test theo bảng dữ liệu ghi id không kèm tiền tố (ví dụ "FNA_WITH_MGG_STAIN"); chấp nhận cả hai dạng.
    const bare = (c: string) => c.replace(/^(DVKT_PAIR_|LAB_PAIR_|LAB_INTERVAL_|LAB_NEED_|DRUG_INDIC_|DRUG_CONTRA_)/, "");
    const missing = buildRuleCatalog().map((r) => r.code).filter((c) => !all.includes(c) && !all.includes(`"${bare(c)}"`));
    expect(missing).toEqual([]);
  });
});
