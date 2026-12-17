import { describe, it, expect } from "vitest";
import { runDvktChecks } from "./bhyt-dvkt-rules";
import { EvidenceRecorder } from "./bhyt-rule-evidence";
import type { ReviewLine } from "./bhyt-review-engine";
import { buildRuleCatalog } from "./bhyt-rule-catalog";

const vent = (change: Partial<ReviewLine> = {}) => ({
  case_ref: "A", visit_id: "A", patient_code: "SYN", item_code: "SYN.V", item_name: "Thở máy",
  admit_at: "2026-06-01T10:30", discharge_at: "2026-06-02T08:00", order_date: "2026-06-01",
  quantity: 15, unit_name: "giờ", pay_ratio: 100, ...change,
} as ReviewLine);
const bed = vent({ item_code: "SYN.B", item_name: "Giường", group_code: "15", quantity: 1, unit_name: "Ngày" });
const D = "DVKT_RESP_BED_DAYS", H = "DVKT_VENT_BOUNDARY_HOURS";
function run(lines: ReviewLine[], code = H) {
  const r = new EvidenceRecorder();
  const all = runDvktChecks(lines, r);
  return { findings: all.filter(x => x.rule_code === code), ev: r.finalize(all)[code] };
}
describe("3.18 / 3.43 đối chiếu nội bộ, không tính tiền", () => {
  it("giữ phần phút và dung sai một giờ ở hai đầu", () => {
    expect(run([vent({ quantity: 14.5 })]).findings).toHaveLength(0);
    const pair = [vent(), vent({ order_date: "2026-06-02", quantity: 10 })];
    const found = run(pair).findings;
    expect(found).toHaveLength(2);
    expect(found.every(f => f.amount_at_risk === null)).toBe(true);
    expect(run([...pair].reverse()).findings).toEqual(found);
    expect(run([vent({ order_date: "2026-06-02", quantity: 9 })]).findings).toHaveLength(0);
  });
  it.each([{ unit_name: "lần" }, { quantity: NaN }, { admit_at: "2026-06-01" },
    { discharge_at: "2026-06-01T23:00" }, { visit_id: null }, { order_date: "2026-05-30" }])("không đủ dữ liệu %j", patch => {
    expect(run([vent(patch)]).ev).toMatchObject({ insufficient: 1, evaluated: 0 });
  });
  it("không trộn người hoặc đếm trùng ID", () => {
    expect(run([vent(), vent({ patient_code: "OTHER" })]).ev.insufficient).toBe(1);
    expect(run([vent({ line_id: "L" }), vent({ line_id: "L" })]).ev.insufficient).toBe(1);
  });
  it("quy đổi tỷ lệ, không suy diễn lưu lượng lít", () => {
    const oxy = (quantity: number) => vent({ item_name: "Thở O2", quantity, pay_ratio: 50 });
    expect(run([bed, vent(), oxy(18)], D).findings).toHaveLength(0);
    expect(run([bed, vent(), oxy(20)], D).findings[0].amount_at_risk).toBeNull();
    expect(run([bed, vent({ unit_name: "lít" })], D).ev.insufficient).toBe(1);
    expect(run([vent()], D).ev.insufficient).toBe(1);
    expect(run([bed, vent({ pay_ratio: null })], D).ev.insufficient).toBe(1);
  });
});
describe("đối chiếu chứng từ", () => {
  it.each([
    ["DVKT_COMPLEX_RF_RECORD", "Điều trị rối loạn nhịp tim phức tạp bằng sóng cao tần"],
    ["DVKT_BLADDER_RECORD", "Tiêm Botulinum toxine vào cơ thành bàng quang"],
  ])("%s cần hồ sơ, không tự kết luận", (code, item_name) => {
    const result = run([vent({ item_name })], code);
    expect(result.ev).toMatchObject({ insufficient: 1, evaluated: 0 });
    expect(result.findings).toHaveLength(0);
    expect(run([vent({ item_name, group_code: "15" })], code).ev.applicable).toBe(0);
  });
  it("nhận tên thay thế ở mục 51", () => {
    expect(run([vent({ item_name: "Siêu âm nội mạch" })], "DVKT_CORONARY_SUPPORT").ev.insufficient).toBe(1);
  });
  it("3.74 lưu ý ngoại lệ, không tính tiền", () => {
    const f = run([vent({ item_name: "Tắm điều trị bệnh nhân bỏng", quantity: 2 })], "DVKT_BURN_BATH_OVER_CASE_CAP").findings[0];
    expect(f.description).toContain("hai lần/tuần");
    expect(f.amount_at_risk).toBeNull();
  });
  it("đăng ký nhóm mã mới", () => {
    const codes = buildRuleCatalog().map(r => r.code);
    for (const code of [D, H, "DVKT_COMPLEX_RF_RECORD", "DVKT_BLADDER_RECORD"]) expect(codes).toContain(code);
    expect(codes).toHaveLength(380);
    for (const code of ["DVKT_OUTPATIENT_REPEAT","DVKT_LAB_OUTPATIENT_REPEAT","DVKT_PARALLEL_STAFF","DVKT_BRAF_RECORD","DVKT_EGFR_RECORD","DVKT_KRAS_RECORD","DVKT_BIOPSY_GUIDANCE","DVKT_ANA_DSDNA_PAIR"]) expect(codes).toContain(code);
  });
});

describe("sàng lọc 3.31, 6.42 và 9.27", () => {
  const service = (patch: Partial<ReviewLine> = {}) => vent({ item_code: "A", item_name: "Dịch vụ mẫu",
    visit_type: "02", group_code: "2", unit_name: "lần", quantity: 1,
    performing_staff: "NV1", exec_at: "2026-06-01T11:30", ...patch });
  it.each([["1", "DVKT_LAB_OUTPATIENT_REPEAT"], ["2", "DVKT_OUTPATIENT_REPEAT"]])("nhóm %s cùng mã và ngày", (group_code, code) => {
    const a = service({ group_code });
    expect(run([a, a], code).findings[0].amount_at_risk).toBeNull();
    expect(run([a, { ...a, order_date: "2026-06-02" }], code).findings).toHaveLength(0);
    expect(run([{ ...a, visit_type: "03", quantity: 3 }], code).findings).toHaveLength(0);
    expect(run([{ ...a, unit_name: "mẫu", quantity: 3 }], code).ev.insufficient).toBe(1);
    expect(run([{ ...a, quantity: 2, visit_id: null }], code).ev.insufficient).toBe(1);
  });
  it("chỉ đối chiếu trùng phút khi khác cả dịch vụ và người thực hiện", () => {
    const code = "DVKT_PARALLEL_STAFF";
    const b = service({ item_code: "B", performing_staff: "NV2" });
    expect(run([service(), b], code).findings).toHaveLength(2);
    for (const patch of [{ item_code: "A" }, { performing_staff: "NV1" }, { exec_at: "2026-06-01T11:31" },
      { performing_staff: "NV2;NV3" }, { patient_code: "OTHER" }])
      expect(run([service(), { ...b, ...patch }], code).findings).toHaveLength(0);
  });
  it.each(["BRAF","EGFR","KRAS"])("%s không tự suy đoán chỉ định", gene => {
    const code = "DVKT_" + gene + "_RECORD";
    const result = run([service({ group_code: "1", item_name: "Xét nghiệm đột biến gen " + gene })], code);
    expect(result.ev.insufficient).toBe(1);
    expect(result.findings).toHaveLength(0);
  });
});

describe("đối chiếu theo phút thực hiện", () => {
  it.each([
    ["DVKT_BIOPSY_GUIDANCE","Chọc sinh thiết u hạch dưới hướng dẫn siêu âm","Siêu âm hạch","2"],
    ["DVKT_ANA_DSDNA_PAIR","Kháng thể anti-dsDNA ELISA","Kháng thể kháng nhân ANA ELISA","1"],
  ])("%s yêu cầu hai mã độc lập cùng phút", (code, first, second, group_code) => {
    const a = vent({ item_name: first, group_code, exec_at: "2026-06-01T11:02" });
    const b = { ...a, item_name: second, item_code: "SECOND" };
    expect(run([a,b],code).findings[0].amount_at_risk).toBeNull();
    expect(run([b,a],code).findings).toEqual(run([a,b],code).findings);
    for (const patch of [{ item_code: a.item_code }, { exec_at: "2026-06-01T11:03" }, { exec_at: null }, { patient_code: "OTHER" }])
      expect(run([a,{ ...b, ...patch }],code).findings).toHaveLength(0);
  });
});
