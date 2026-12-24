import { describe, expect, it } from "vitest";
import { runDvktChecks, DVKT_RULE_CODES, DVKT_RULE_GUIDE } from "./bhyt-dvkt-rules";

const L = (name: string, o: object = {}) => ({ case_ref: "LK1", patient_code: "BN1", department: null, icd: null, item_code: name.slice(0, 8), item_name: name, quantity: 1, unit_price: 100, amount: 100, order_date: "2026-03-01", ...o });
const run = (l: object[]) => runDvktChecks(l as never);
const rules = (l: object[]) => run(l).map((f) => f.rule_code);

describe("PL4 PTTT", () => {
  it("cắt dây chằng vàng cùng cố định cột sống → bỏ dây chằng vàng", () => {
    const f = run([L("Phẫu thuật cố định cột sống thắt lưng", { item_code: "A" }), L("Phẫu thuật cắt bỏ dây chằng vàng", { item_code: "B" })]);
    expect(f.map((x) => x.rule_code)).toEqual(["DVKT_PAIR_SPINE_FIXATION_WITH_LIGAMENTUM_FLAVUM"]);
    expect(f[0].item_code).toBe("B");
  });
  it("van hai lá + van động mạch chủ: bỏ dòng giá thấp", () => {
    const f = run([L("Phẫu thuật thay van hai lá", { item_code: "A", amount: 900 }), L("Phẫu thuật thay van động mạch chủ", { item_code: "B", amount: 500 })]);
    expect(f.find((x) => x.rule_code === "DVKT_PAIR_VALVE_MITRAL_WITH_AORTIC")?.item_code).toBe("B");
  });
  it("bơm rửa phế quản + nội soi phế quản; thận nhân tạo cấp cứu + catheter TM; điện tim cùng lập trình máy tạo nhịp", () => {
    expect(rules([L("Bơm rửa phế quản"), L("Nội soi phế quản ống mềm")])).toContain("DVKT_PAIR_BRONCHIAL_LAVAGE_WITH_BRONCHOSCOPY");
    expect(rules([L("Thận nhân tạo cấp cứu"), L("Đặt catheter tĩnh mạch trung tâm")])).toContain("DVKT_PAIR_EMERGENCY_DIALYSIS_WITH_VENOUS_CATHETER");
    expect(rules([L("Đặt catheter động mạch"), L("Thận nhân tạo cấp cứu")])).not.toContain("DVKT_PAIR_EMERGENCY_DIALYSIS_WITH_VENOUS_CATHETER");
    const at = { admit_date: "2026-03-01", order_at: "2026-03-01T08:00:00" }; // DM2 mục 104: cùng thời điểm chỉ định (W1-g1a)
    expect(rules([L("Lập trình máy tạo nhịp tim", at), L("Điện tim thường", at)])).toContain("DVKT_PAIR_PACEMAKER_PROGRAMMING_WITH_ECG");
  });
  it("nhiều phẫu thuật cùng ngày: dịch vụ thứ hai tính 100% bị báo, tính 50% thì không", () => {
    const base = [L("Phẫu thuật cắt túi mật", { item_code: "A", amount: 900, pay_ratio: 100, group_code: "8" })];
    expect(run([...base, L("Phẫu thuật thoát vị bẹn", { item_code: "B", amount: 400, pay_ratio: 100, group_code: "8" })]).filter((f) => f.rule_code === "PTTT_MULTI_PROCEDURE_RATIO").map((f) => f.item_code)).toEqual(["B"]);
    expect(rules([...base, L("Phẫu thuật thoát vị bẹn", { item_code: "B", amount: 400, pay_ratio: 50, group_code: "8" })])).not.toContain("PTTT_MULTI_PROCEDURE_RATIO");
    expect(rules([L("Phẫu thuật cắt túi mật", { amount: 900, group_code: "8" }), L("Phẫu thuật thoát vị bẹn", { item_code: "B", group_code: "8" })])).not.toContain("PTTT_MULTI_PROCEDURE_RATIO");
  });
  it("lọc máu chu kỳ (thận nhân tạo, HDF) không xét tỷ lệ nhiều phẫu thuật/thủ thuật cùng ngày", () => {
    const tnt = L("Thận nhân tạo thường quy", { item_code: "01.0175.0196", amount: 588500, pay_ratio: 100, group_code: "8" });
    const hdf = L("Lọc máu bằng kỹ thuật thẩm tách siêu lọc dịch bù trực tiếp từ dịch lọc (Hemodiafiltration Online: HDF-Online)", { item_code: "02.0209.0194", amount: 1500000, pay_ratio: 100, group_code: "8" });
    expect(rules([tnt, hdf])).not.toContain("PTTT_MULTI_PROCEDURE_RATIO");
    // Phẫu thuật thật cùng ngày với buổi lọc máu: chỉ xét giữa các phẫu thuật/thủ thuật khác.
    expect(rules([tnt, L("Phẫu thuật cắt túi mật", { item_code: "A", amount: 900, pay_ratio: 100, group_code: "8" })])).not.toContain("PTTT_MULTI_PROCEDURE_RATIO");
  });
  it("điều trị tủy răng không có phim X-quang răng", () => {
    expect(rules([L("Điều trị tủy răng số 6")])).toContain("PTTT_ENDODONTIC_NO_XRAY");
    expect(rules([L("Điều trị tủy răng số 6"), L("Chụp X-quang răng cận chóp")])).not.toContain("PTTT_ENDODONTIC_NO_XRAY");
  });
});

describe("PL5 CĐHA", () => {
  it("X-quang ngực thẳng + nghiêng cùng ngày → bỏ dòng nghiêng; dịch vụ 2 tư thế có sẵn thì không báo", () => {
    expect(run([L("Chụp X-quang ngực thẳng", { item_code: "A" }), L("Chụp X-quang ngực nghiêng", { item_code: "B" })]).find((f) => f.rule_code === "DVKT_PAIR_XRAY_CHEST_TWO_VIEWS")?.item_code).toBe("B");
    expect(rules([L("Chụp Xquang ngực thẳng nghiêng hoặc chếch [số hóa]"), L("Chụp X-quang ngực thẳng")])).toEqual([]);
    expect(rules([L("Chụp Xquang khớp gối thẳng"), L("Chụp Xquang khớp gối nghiêng")])).toContain("DVKT_PAIR_XRAY_KNEE_TWO_VIEWS");
  });
  it("đo chức năng hô hấp cùng test giãn phế quản", () => {
    expect(rules([L("Đo chức năng hô hấp"), L("Test giãn phế quản")])).toContain("DVKT_PAIR_PFT_WITH_BRONCHODILATOR_TEST");
  });
  it("siêu âm ổ bụng làm lại < 90 ngày giữa hai đợt; ≥ 90 ngày thì không", () => {
    const f = run([L("Siêu âm ổ bụng", { case_ref: "LK1", order_date: "2026-01-01" }), L("Siêu âm ổ bụng", { case_ref: "LK2", order_date: "2026-02-15" })]);
    expect(f.map((x) => `${x.case_ref}:${x.rule_code}`)).toEqual(["LK2:CDHA_INTERVAL_ULTRASOUND_ABDOMEN_90D"]);
    expect(rules([L("Siêu âm ổ bụng", { case_ref: "LK1", order_date: "2026-01-01" }), L("Siêu âm ổ bụng", { case_ref: "LK2", order_date: "2026-05-01" })])).toEqual([]);
  });
  it("điện tim dưới 90 ngày chỉ tính người bệnh ĐTĐ/THA; DEXA < 2 năm; PET/CT < 1 năm", () => {
    const two = (name: string, icd: string, d2: string) => run([L(name, { case_ref: "LK1", icd, order_date: "2026-01-01" }), L(name, { case_ref: "LK2", icd, order_date: d2 })]).map((x) => x.rule_code);
    expect(two("Điện tim", "I10", "2026-02-01")).toEqual(["CDHA_INTERVAL_ECG_90D_CHRONIC"]);
    expect(two("Điện tim", "J20", "2026-02-01")).toEqual([]);
    expect(two("Đo mật độ xương bằng kỹ thuật DEXA", "M81", "2027-01-01")).toEqual(["CDHA_INTERVAL_DEXA_2Y"]);
    expect(two("PET/CT", "C34", "2026-09-01")).toEqual(["CDHA_INTERVAL_PET_CT_1Y"]);
  });
  it("CT 64–128 dãy nhiều lần trong ngày", () => {
    const f = run([L("Chụp cắt lớp vi tính 64 dãy ngực", { item_code: "A", amount: 900 }), L("Chụp cắt lớp vi tính 64 dãy bụng", { item_code: "B", amount: 800 })]);
    expect(f.map((x) => x.rule_code)).toEqual(["CDHA_CT64_MULTI_PER_DAY"]);
    expect(rules([L("Chụp cắt lớp vi tính 64 dãy ngực"), L("Chụp cắt lớp vi tính 64 dãy bụng", { order_date: "2026-03-02" })])).toEqual([]);
  });
  it("CT có thuốc cản quang: chỉ kiểm khi file có dòng thuốc cản quang ở ca khác", () => {
    const ct = L("Chụp cắt lớp vi tính 64 dãy có tiêm thuốc cản quang", { item_code: "CT1" });
    expect(rules([ct])).toEqual(expect.not.arrayContaining(["CDHA_CT_CONTRAST_WITHOUT_DRUG"]));
    expect(rules([ct, L("Omnipaque 300", { case_ref: "LK2", item_code: "D1" })])).toContain("CDHA_CT_CONTRAST_WITHOUT_DRUG");
    expect(rules([ct, L("Omnipaque 300", { item_code: "D1" })])).not.toContain("CDHA_CT_CONTRAST_WITHOUT_DRUG");
  });
  it("siêu âm tử cung sau đẻ báo mức thấp; không có đỡ đẻ thì không", () => {
    expect(run([L("Mổ lấy thai", { item_code: "A" }), L("Siêu âm tử cung phần phụ", { item_code: "B" })]).map((f) => f.rule_code)).toContain("CDHA_US_AFTER_DELIVERY");
    expect(rules([L("Siêu âm tử cung phần phụ")])).not.toContain("CDHA_US_AFTER_DELIVERY");
  });
  it("mọi mã quy tắc mới đều có nhãn và hướng dẫn xử lý", () => {
    for (const k of Object.keys(DVKT_RULE_CODES).filter((c) => c.startsWith("PTTT_") || c.startsWith("CDHA_"))) { expect(DVKT_RULE_GUIDE[k]?.todo, k).toBeTruthy(); }
  });
});


describe("TT39 Điều 4d — cảnh báo không suy diễn giảm trừ", () => {
  it("phẫu thuật quặm có gây mê riêng không tính tiền giảm trừ", () => {
    const f = run([L("Phẫu thuật quặm"), L("Gây mê nội khí quản")]).filter(x => x.rule_code === "DVKT_PAIR_ENTROPION_WITH_ANESTHESIA");
    expect(f).toHaveLength(1);
    expect(f[0].amount_at_risk).toBeNull();
    expect(f[0].risk_level).toBe("LOW");
  });
  it("hai phẫu thuật cùng ngày không chứng minh cùng lần mổ", () => {
    const f = run([L("Phẫu thuật cắt túi mật", {item_code:"A", amount:900, pay_ratio:100, group_code:"8"}), L("Phẫu thuật thoát vị bẹn", {item_code:"B", amount:400, pay_ratio:100, group_code:"8"})]).filter(x=>x.rule_code==="PTTT_MULTI_PROCEDURE_RATIO");
    expect(f).toHaveLength(1);
    expect(f[0].amount_at_risk).toBeNull();
    expect(f[0].risk_level).toBe("LOW");
  });
});

describe("nhiều phẫu thuật/thủ thuật cùng ngày: không xét PHCN, YHCT, thở máy (24/12/2026)", () => {
  const P = (name: string, code: string) => L(name, { item_code: code, group_code: "18", pay_ratio: 100 });
  const code = "PTTT_MULTI_PROCEDURE_RATIO";
  it("3 kỹ thuật phục hồi chức năng trong ngày: không báo", () => {
    expect(rules([P("Điện xung", "17.0001.0236"), P("Tập vận động có trợ giúp", "17.0010.0260"), P("Kỹ thuật xoa bóp vùng", "17.0085.0282")])).not.toContain(code);
  });
  it("điện châm + xoa bóp bấm huyệt: không báo (theo mã chương 08 hoặc theo tên)", () => {
    expect(rules([P("Điện châm", "08.0006.0230"), P("Xoa bóp bấm huyệt", "08.0018.0280")])).not.toContain(code);
    expect(rules([P("Điện châm", "YHCT01"), P("Xoa bóp bấm huyệt", "YHCT02")])).not.toContain(code);
  });
  it("đặt nội khí quản + thở máy: không báo; hai thủ thuật khác cùng ngày vẫn báo", () => {
    expect(rules([P("Đặt ống nội khí quản", "01.0094.0099"), P("Thông khí nhân tạo xâm nhập [giờ theo thực tế]", "01.0144.0209")])).not.toContain(code);
    expect(rules([P("Đặt ống nội khí quản", "01.0094.0099"), P("Đặt catheter tĩnh mạch trung tâm một nòng", "01.0081.0105")])).toContain(code);
  });
});
