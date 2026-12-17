import { describe, expect, it } from "vitest";
import { runLabDrugChecks } from "./bhyt-lab-drug-rules";

// Nhóm g1b — sửa logic theo VBHN 17/VBHN-BYT (đọc ảnh trang bản gốc): Danh mục 2 mục 2, 8, 53, 66, 67, 84, 87, 88; Điều 4a khoản 1b; Điều 4đ khoản 11.
let n = 0;
const L = (name: string, o: object = {}) => ({ case_ref: "LK1", patient_code: "BN1", department: null, icd: null, item_code: `G${++n}`, item_name: name, quantity: 1, unit_price: 100, amount: 100, order_date: "2026-03-01", ...o });
const rules = (l: object[]) => runLabDrugChecks(l as never).map((f) => f.rule_code);
const addDays = (d: string, k: number) => new Date(Date.parse(`${d}T00:00:00Z`) + k * 86_400_000).toISOString().slice(0, 10);
const pair = (name: string, icd: string | null, gap: number) => [L(name, { case_ref: "A", order_date: "2026-01-01", icd }), L(name, { case_ref: "B", order_date: addDays("2026-01-01", gap), icd })];

describe("HbA1c (mục 84): đái tháo đường thai kỳ → mốc 30 ngày", () => {
  const C = "LAB_INTERVAL_HBA1C_90D";
  it("E11: 40 ngày → báo; 87 ngày → không", () => {
    expect(rules(pair("Định lượng HbA1c", "E11", 40))).toContain(C);
    expect(rules(pair("Định lượng HbA1c", "E11", 87))).not.toContain(C);
  });
  it("O24.4: 40 ngày → không báo (ngoại lệ 30 ngày); 20 ngày → báo; 30 ngày là biên không báo", () => {
    expect(rules(pair("Định lượng HbA1c", "O24.4", 40))).not.toContain(C);
    expect(rules(pair("Định lượng HbA1c", "O24.4", 20))).toContain(C);
    expect(rules(pair("Định lượng HbA1c", "O24.4", 30))).not.toContain(C);
  });
  it("thiếu mã người bệnh → không nối, không báo", () => {
    const a = L("Định lượng HbA1c", { case_ref: "A", patient_code: null, icd: "E11", order_date: "2026-01-01" });
    const b = L("Định lượng HbA1c", { case_ref: "B", patient_code: null, icd: "E11", order_date: "2026-01-20" });
    expect(rules([a, b])).not.toContain(C);
  });
});

describe("HBV tải lượng (mục 87): mốc tuần 12 = 84 ngày", () => {
  const C = "LAB_INTERVAL_HBV_VIRAL_LOAD_90D";
  it("83 ngày → báo; 84, 85 và 89 ngày (tuần 12 hợp lệ) → không báo", () => {
    expect(rules(pair("HBV đo tải lượng", "B18.1", 83))).toContain(C);
    for (const g of [84, 85, 89]) expect(rules(pair("HBV đo tải lượng", "B18.1", g)), String(g)).not.toContain(C);
  });
});

describe("so khoảng cách với NGÀY CUỐI của hồ sơ trước (nhiều dòng trong một hồ sơ)", () => {
  it("hồ sơ B có hai lần HbA1c (ngày 50 và 150); hồ sơ C ngày 200 cách lần cuối 50 ngày → báo", () => {
    const mk = (c: string, d: number) => L("Định lượng HbA1c", { case_ref: c, icd: "E11", order_date: addDays("2026-01-01", d) });
    const f = runLabDrugChecks([mk("A", 0), mk("B", 100), mk("B", 150), mk("C", 200)] as never).filter((x) => x.rule_code === "LAB_INTERVAL_HBA1C_90D");
    expect(f.map((x) => x.case_ref)).toContain("C");
  });
});

describe("điện não đồ thường không bắt nhầm điện não đồ video (mục 8 có quy tắc riêng)", () => {
  it("ĐNĐ video ICD J20: chỉ LAB_NEED_VIDEO_EEG_NO_EPILEPSY, không LAB_NEED_EEG_NO_NEURO_DX", () => {
    const r = rules([L("Điện não đồ video", { icd: "J20" })]);
    expect(r).toContain("LAB_NEED_VIDEO_EEG_NO_EPILEPSY");
    expect(r).not.toContain("LAB_NEED_EEG_NO_NEURO_DX");
  });
  it("ĐNĐ thường ICD J20 → vẫn báo quy tắc ĐNĐ thường", () => {
    expect(rules([L("Ghi điện não đồ thường quy", { icd: "J20" })])).toContain("LAB_NEED_EEG_NO_NEURO_DX");
  });
});

describe("hạ thân nhiệt chỉ huy (mục 2c): bệnh não thiếu oxy–thiếu máu cục bộ sơ sinh P91.6", () => {
  it("P91.6 → không báo; J20 → báo; thiếu ICD → không kết luận", () => {
    const C = "LAB_NEED_HYPOTHERMIA_THERAPEUTIC";
    expect(rules([L("Hạ thân nhiệt chỉ huy", { icd: "P91.6" })])).not.toContain(C);
    expect(rules([L("Hạ thân nhiệt chỉ huy", { icd: "J20" })])).toContain(C);
    expect(rules([L("Hạ thân nhiệt chỉ huy")])).not.toContain(C);
  });
});

describe("chụp động mạch vành (mục 66): suy tim không rõ nguyên nhân, rối loạn nhịp nguy hiểm, dị tật mạch vành, chỉ định phẫu thuật tim/ghép tạng", () => {
  const C = "LAB_NEED_CORONARY_ANGIOGRAPHY_NO_ISCHEMIC_DX";
  it.each(["I50.9", "I47.2", "I49.0", "Q24.5", "I21.0"])("ICD %s → không báo", (icd) => expect(rules([L("Chụp động mạch vành", { icd })])).not.toContain(C));
  it("ca có phẫu thuật thay van tim cùng ca → không báo; ICD J20 không dịch vụ liên quan → báo", () => {
    expect(rules([L("Chụp động mạch vành", { icd: "J20" }), L("Phẫu thuật thay van tim")])).not.toContain(C);
    expect(rules([L("Chụp động mạch vành", { icd: "J20" })])).toContain(C);
  });
  it("CLVT động mạch vành với Q24.5 (mục 53c) → không báo", () => {
    expect(rules([L("Chụp cắt lớp vi tính động mạch vành", { icd: "Q24.5" })])).not.toContain("LAB_NEED_CORONARY_CT_NO_DX");
  });
});

describe("điện di miễn dịch (mục 67): D80 (suy giảm miễn dịch) không phải “tăng gamma globulin”", () => {
  const C = "LAB_NEED_IMMUNOELECTROPHORESIS_NO_DX";
  it("D80.0 → báo; D89.2 và C90.0 → không báo", () => {
    expect(rules([L("Điện di miễn dịch huyết thanh", { icd: "D80.0" })])).toContain(C);
    for (const icd of ["D89.2", "C90.0"]) expect(rules([L("Điện di miễn dịch huyết thanh", { icd })])).not.toContain(C);
  });
});

describe("gây mê/gây tê trong giá phẫu thuật, thủ thuật (Điều 4đ khoản 11)", () => {
  const C = "LAB_PAIR_ANESTHETIC_IN_SURGERY_PRICE";
  it("phẫu thuật chung + thuốc gây mê/gây tê cùng ngày → báo", () => {
    expect(rules([L("Phẫu thuật cắt túi mật"), L("Propofol 1% 20ml")])).toContain(C);
    expect(rules([L("Phẫu thuật cắt túi mật"), L("Lidocain 2%")])).toContain(C);
  });
  it("thủ thuật + thuốc gây tê → báo; thủ thuật + thuốc GÂY MÊ → không báo (giá thủ thuật chưa gồm gây mê)", () => {
    expect(rules([L("Thủ thuật đặt ống thông"), L("Lidocain 2%")])).toContain(C);
    expect(rules([L("Thủ thuật đặt ống thông"), L("Propofol 1% 20ml")])).not.toContain(C);
  });
  it("phẫu thuật chuyên khoa Mắt: gây mê/gây tê tính riêng → không báo", () => {
    expect(rules([L("Phẫu thuật phaco đặt thủy tinh thể"), L("Propofol 1% 20ml")])).not.toContain(C);
    expect(rules([L("Phẫu thuật đục thủy tinh thể"), L("Lidocain 2%")])).not.toContain(C);
  });
  it("phẫu thuật mật (không phải Mắt) vẫn bị bắt dù tên có chữ “mật”", () => {
    expect(rules([L("Phẫu thuật cắt túi mật nội soi"), L("Lidocain 2%")])).toContain(C);
  });
  it("khác ngày y lệnh → không báo", () => {
    expect(rules([L("Phẫu thuật cắt túi mật"), L("Lidocain 2%", { order_date: "2026-03-05" })])).not.toContain(C);
  });
});

describe("VTYT tiêm truyền cùng dịch vụ tiêm (Điều 4a khoản 1b cho thanh toán riêng): chỉ cảnh báo mức thấp, không tính tiền", () => {
  it("báo LOW, amount null, ghi chú mâu thuẫn văn bản", () => {
    const f = runLabDrugChecks([L("Tiêm tĩnh mạch"), L("Bơm tiêm 5ml")] as never).filter((x) => x.rule_code === "LAB_PAIR_INJECTION_SUPPLIES_WITH_INJECTION_SERVICE");
    expect(f.length).toBeGreaterThan(0);
    for (const x of f) { expect(x.risk_level).toBe("LOW"); expect(x.amount_at_risk).toBeNull(); expect(x.description).toContain("Điều 4a"); }
  });
});

describe("oxy cùng thở máy (Điều 4a khoản 1b)", () => {
  it("cùng ngày → báo, amount null; khác ngày → không", () => {
    const f = runLabDrugChecks([L("Thở máy xâm nhập"), L("Oxy y tế")] as never).filter((x) => x.rule_code === "LAB_PAIR_OXYGEN_WITH_VENTILATOR");
    expect(f.length).toBeGreaterThan(0); expect(f[0].amount_at_risk).toBeNull(); expect(f[0].description).toContain("Điều 4a");
    expect(rules([L("Thở máy xâm nhập"), L("Oxy y tế", { order_date: "2026-03-09" })])).not.toContain("LAB_PAIR_OXYGEN_WITH_VENTILATOR");
  });
});
