import { describe, expect, it } from "vitest";
import { runDvktChecks, PAIR_RULES, DVKT_RULE_CODES } from "./bhyt-dvkt-rules";
import { caseGuide } from "./bhyt-explain";
import { readFileSync } from "node:fs";
import { importRouteSource } from "./bhyt-import-route-source";

const L = (name: string, o: object = {}) => ({ case_ref: "LK1", patient_code: "BN1", department: null, icd: null, item_code: name.slice(0, 6), item_name: name, quantity: 1, unit_price: 100, amount: 100, order_date: "2026-12-10", ordering_staff: null, performing_staff: null, ...o });
const run = (l: object[]) => runDvktChecks(l as never);
const rules = (l: object[]) => run(l).map((f) => f.rule_code);

describe("PL3 DVKT — cặp dịch vụ", () => {
  it("siêu âm ổ bụng + siêu âm tiết niệu: bỏ dòng giá thấp", () => {
    const f = run([L("Siêu âm ổ bụng", { amount: 300 }), L("Siêu âm hệ tiết niệu", { amount: 200 })]);
    expect(f.map((x) => x.rule_code)).toEqual(["DVKT_PAIR_US_ABDOMEN_WITH_URO_GYN"]);
    expect(f[0].item_name).toBe("Siêu âm hệ tiết niệu");
  });
  it("khác ngày thì không báo", () => {
    expect(rules([L("Siêu âm ổ bụng"), L("Siêu âm hệ tiết niệu", { order_date: "2026-12-11" })])).toEqual([]);
  });
  it("nội soi TQ-DD-TT: có sinh thiết + không sinh thiết → bỏ dòng không sinh thiết", () => {
    const f = run([L("Nội soi thực quản dạ dày tá tràng có sinh thiết", { item_code: "A" }), L("Nội soi thực quản dạ dày tá tràng", { item_code: "B" })]);
    expect(f.find((x) => x.rule_code === "DVKT_PAIR_UPPER_ENDOSCOPY_BIOPSY_AND_PLAIN")?.item_code).toBe("B");
  });
  it("tên danh mục ghi rõ \"không sinh thiết\": cặp có/không sinh thiết cùng cơ quan vẫn bị bắt, khác cơ quan thì không", () => {
    const up = run([L("Nội soi thực quản - dạ dày - tá tràng ống mềm có sinh thiết", { item_code: "A" }), L("Nội soi thực quản - dạ dày - tá tràng ống mềm không sinh thiết", { item_code: "B" })]);
    expect(up.find((x) => x.rule_code === "DVKT_PAIR_UPPER_ENDOSCOPY_BIOPSY_AND_PLAIN")?.item_code).toBe("B");
    const colon = run([L("Nội soi đại trực tràng ống mềm có sinh thiết", { item_code: "C" }), L("Nội soi đại trực tràng ống mềm không sinh thiết", { item_code: "D" })]);
    // v2.1: mẫu tên theo đặc tả chỉ nêu "đại tràng", nên "đại trực tràng" không vào cặp này.
    expect(colon.find((x) => x.rule_code === "DVKT_PAIR_UPPER_ENDOSCOPY_BIOPSY_AND_PLAIN")).toBeUndefined();
    expect(rules([L("Nội soi đại trực tràng ống mềm có sinh thiết"), L("Nội soi thực quản - dạ dày - tá tràng ống mềm không sinh thiết")])).not.toContain("DVKT_PAIR_UPPER_ENDOSCOPY_BIOPSY_AND_PLAIN");
    expect(rules([L("Nội soi đại trực tràng ống mềm có sinh thiết"), L("Nội soi đại trực tràng ống mềm không sinh thiết", { order_date: "2026-12-12" })])).not.toContain("DVKT_PAIR_UPPER_ENDOSCOPY_BIOPSY_AND_PLAIN");
  });
  it("nội soi can thiệp + chẩn đoán", () => {
    expect(rules([L("Nội soi thực quản dạ dày tá tràng can thiệp cắt polyp", { item_code: "A" }), L("Nội soi thực quản dạ dày tá tràng", { item_code: "B" })])).toContain("DVKT_PAIR_UPPER_ENDOSCOPY_WITH_INTERVENTION");
  });
  it("hút dịch khớp gối + tiêm khớp gối; khác khớp thì không", () => {
    expect(rules([L("Hút dịch khớp gối"), L("Tiêm khớp gối")])).toEqual(["DVKT_PAIR_JOINT_ASPIRATION_INJECTION_GOI"]);
    expect(rules([L("Hút dịch khớp gối"), L("Tiêm khớp háng")])).toEqual([]);
  });
  it("cắt túi mật cùng phẫu thuật gan", () => {
    expect(rules([L("Phẫu thuật cắt gan phải"), L("Cắt túi mật nội soi")])).toEqual(["DVKT_PAIR_CHOLECYSTECTOMY_WITH_LIVER_SURGERY"]);
    expect(rules([L("Cắt túi mật nội soi")])).toEqual([]);
  });
  it("mọi cặp có mã, nhãn và hướng dẫn", () => {
    for (const r of PAIR_RULES) { const c = `DVKT_PAIR_${r.id}`; expect(DVKT_RULE_CODES[c]).toBeTruthy(); expect(caseGuide(c)).not.toBeNull(); }
    expect(new Set(PAIR_RULES.map((r) => r.id)).size).toBe(PAIR_RULES.length);
  });
});

describe("PL3 DVKT — quy tắc khác", () => {
  it("giới tính", () => {
    expect(rules([L("Siêu âm tử cung phần phụ", { gender: "1" })])).toContain("DVKT_SEX_MISMATCH");
    expect(rules([L("Siêu âm tử cung phần phụ", { gender: "2" })])).not.toContain("DVKT_SEX_MISMATCH");
    expect(rules([L("Nội soi tuyến tiền liệt", { gender: "2" })])).toContain("DVKT_SEX_MISMATCH");
    expect(rules([L("Siêu âm tử cung phần phụ")])).not.toContain("DVKT_SEX_MISMATCH");
  });
  it("giới tính: búi trĩ không bị nhầm là bìu; bìu thật vẫn bắt", () => {
    expect(rules([L("Thắt búi trĩ", { gender: "2" })])).not.toContain("DVKT_SEX_MISMATCH");
    expect(rules([L("Cắt bìu", { gender: "2" })])).toContain("DVKT_SEX_MISMATCH");
  });
  it("monitoring sản khoa > 1 lần/ngày", () => {
    expect(rules([L("Monitoring sản khoa", { quantity: 2 })])).toEqual(["DVKT_OBSTETRIC_MONITOR_REPEAT"]);
    expect(rules([L("Monitoring sản khoa", { quantity: 1 })])).toEqual([]);
  });
  it("sonde bàng quang trong vòng 1 giờ quanh phẫu thuật cần giờ", () => {
    const s = L("Phẫu thuật cắt u bàng quang", { order_at: "2026-12-10T09:00" });
    expect(rules([s, L("Đặt sonde bàng quang", { order_at: "2026-12-10T08:30" })])).toContain("DVKT_CATHETER_IN_SURGERY");
    expect(rules([s, L("Đặt sonde bàng quang", { order_at: "2026-12-10T06:00" })])).not.toContain("DVKT_CATHETER_IN_SURGERY");
    expect(rules([L("Phẫu thuật cắt u bàng quang"), L("Đặt sonde bàng quang")])).not.toContain("DVKT_CATHETER_IN_SURGERY");
  });
  it("thay băng vết mổ lấy thai từ lần 4", () => {
    const lt = L("Phẫu thuật lấy thai lần đầu");
    expect(rules([lt, L("Thay băng vết mổ chiều dài trên 15cm đến 30cm", { quantity: 4 })])).toContain("DVKT_CESAREAN_DRESSING_OVER_3");
    expect(rules([lt, L("Thay băng vết mổ chiều dài trên 15cm đến 30cm", { quantity: 3 })])).not.toContain("DVKT_CESAREAN_DRESSING_OVER_3");
  });
  it("HDF: sàng lọc nhiều ngày thực hiện trong cùng tháng, không tính tiền", () => {
    const h = (d: string, c: string, extra: object = {}) => L("Thẩm tách siêu lọc máu (Hemodiafiltration offline: HDF ON-LINE)", { case_ref: c, order_date: d, exec_date: d, admit_date: d, ...extra });
    const f = run([h("2026-10-01", "A"), h("2026-10-20", "B")]);
    expect(f.map(x => x.rule_code)).toEqual(["DVKT_HDF_ONLINE_FREQUENCY"]);
    expect(f[0].amount_at_risk).toBeNull();
    expect(rules([h("2026-10-01", "A"), h("2026-11-01", "B"), h("2026-12-01", "C")])).toEqual([]);
    expect(rules([h("2026-10-01", "A"), h("2026-10-20", "B", { exec_date: null })])).toEqual([]);
    expect(rules([h("2026-10-01", "A"), h("2026-10-20", "B", { patient_code: "BN2" })])).toEqual([]);
    expect(rules([h("2026-10-01", "A"), h("2026-10-01", "B")])).toEqual([]);
    expect(rules([h("2024-12-01", "A"), h("2024-12-20", "B")])).toEqual([]);
  });
  it("Doppler tim: cùng thời điểm chỉ định, không suy từ cùng ngày", () => {
    const a = L("Siêu âm tim cản âm", { admit_date: "2026-12-10", order_at: "2026-12-10T08:00:00" });
    const b = L("Siêu âm Doppler tim", { admit_date: "2026-12-10", order_at: "2026-12-10T08:00:00" });
    const f = run([a, b]);
    expect(f.map(x => x.rule_code)).toEqual(["DVKT_PAIR_DOPPLER_HEART_WITH_CONTRAST_ECHO"]);
    expect(f[0].amount_at_risk).toBeNull();
    expect(rules([a, {...b, order_at: "2026-12-10T09:00:00"}])).toEqual([]);
    expect(rules([a, {...b, order_at: null}])).toEqual([]);
    expect(rules([a, {...b, admit_date: "2024-12-31"}])).toEqual([]);
  });
  it("nội soi cắt polyp tên đặt cụm can thiệp trước cơ quan: bắt nội soi chẩn đoán cùng ngày hoặc làm trước 1 ngày, không báo trùng ở quy tắc nhiều thủ thuật", () => {
    const polyp = (d: string) => L("Nội soi cắt polyp ống tiêu hóa (thực quản, dạ dày, tá tràng, đại trực tràng)", { item_code: "03.1067.0498", group_code: "18", order_date: d, exec_date: d, line_id: "p" });
    const dx = (d: string, name = "Nội soi đại trực tràng toàn bộ ống mềm không sinh thiết") => L(name, { item_code: "02.0259.0137", group_code: "18", order_date: d, exec_date: d, line_id: "d" });
    expect(rules([polyp("2026-06-22"), dx("2026-06-22", "Nội soi đại tràng sigma")])).toContain("DVKT_PAIR_UPPER_ENDOSCOPY_WITH_INTERVENTION");
    expect(rules([polyp("2026-06-22"), dx("2026-06-22")])).not.toContain("PTTT_MULTI_PROCEDURE_RATIO");
    const before = run([polyp("2026-06-05"), dx("2026-06-04")]).filter((f) => f.rule_code === "DVKT_PAIR_UPPER_ENDOSCOPY_WITH_INTERVENTION");
    expect(before).toHaveLength(1);
    expect(before[0].item_code).toBe("02.0259.0137");
    expect(before[0].description).toContain("làm trước");
    // Nội soi chẩn đoán làm sau cắt polyp, hoặc trước 2 ngày: không bắt.
    expect(rules([polyp("2026-06-05"), dx("2026-06-06")])).not.toContain("DVKT_PAIR_UPPER_ENDOSCOPY_WITH_INTERVENTION");
    expect(rules([polyp("2026-06-05"), dx("2026-06-03")])).not.toContain("DVKT_PAIR_UPPER_ENDOSCOPY_WITH_INTERVENTION");
  });
  it("route gọi bộ quy tắc", () => {
    expect(importRouteSource()).toContain("runDvktChecks(normLines, evidenceRec, refItems)");
  });
});
