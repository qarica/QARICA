import { describe, expect, it } from "vitest";
import { runDvktChecks } from "./bhyt-dvkt-rules";
import { runNoticeChecks } from "./bhyt-notice-rules";
import { EvidenceRecorder } from "./bhyt-rule-evidence";

// W1-g1a: đối chiếu VBHN 17/VBHN-BYT (DM1 mục 4, 7; DM2 mục 46, 103–109; Điều 4d khoản 2, 4, 11) với quy tắc DVKT/CĐHA/PTTT.
const L = (name: string, o: object = {}) => ({ case_ref: "LK1", patient_code: "BN1", department: null, icd: null, item_code: name.slice(0, 8), item_name: name, quantity: 1, unit_price: 100, amount: 100, order_date: "2026-03-01", ...o });
const run = (l: object[], rec?: EvidenceRecorder) => runDvktChecks(l as never, rec);
const only = (l: object[], code: string) => run(l).filter((f) => f.rule_code === code);
const PM = "DVKT_PAIR_PACEMAKER_PROGRAMMING_WITH_ECG";

describe("DM2 mục 104: lập trình máy tạo nhịp + điện tâm đồ chỉ khi CÙNG THỜI ĐIỂM", () => {
  const at = (t: string) => ({ admit_date: "2026-03-01", order_at: `2026-03-01T${t}` });
  it("cùng thời điểm: cảnh báo, không tiền", () => {
    const f = only([L("Lập trình máy tạo nhịp tim", { item_code: "A", ...at("08:00:00") }), L("Điện tim thường", { item_code: "B", ...at("08:00:00") })], PM);
    expect(f).toHaveLength(1);
    expect(f[0].item_code).toBe("B");
    expect(f[0].amount_at_risk).toBeNull();
  });
  it("cùng ngày nhưng khác thời điểm: không báo (điện tim độc lập là hợp lệ)", () => {
    expect(only([L("Lập trình máy tạo nhịp tim", { item_code: "A", ...at("08:00:00") }), L("Điện tim thường", { item_code: "B", ...at("15:30:00") })], PM)).toHaveLength(0);
  });
  it("thiếu giờ y lệnh: không kết luận, ghi thiếu dữ liệu", () => {
    const rec = new EvidenceRecorder();
    const f = run([L("Lập trình máy tạo nhịp tim", { item_code: "A" }), L("Điện tim thường", { item_code: "B" })], rec).filter((x) => x.rule_code === PM);
    expect(f).toHaveLength(0);
    expect(rec.finalize([])[PM]?.insufficient ?? 0).toBeGreaterThan(0);
  });
  it("lượt vào viện trước 01/01/2025: không áp hồi tố, thiếu dữ liệu", () => {
    const old = { admit_date: "2024-12-30", order_at: "2024-12-31T08:00:00", order_date: "2024-12-31" };
    expect(only([L("Lập trình máy tạo nhịp tim", { item_code: "A", ...old }), L("Điện tim thường", { item_code: "B", ...old })], PM)).toHaveLength(0);
  });
  it("khác ca: không báo", () => {
    expect(only([L("Lập trình máy tạo nhịp tim", { item_code: "A", ...at("08:00:00") }), L("Điện tim thường", { item_code: "B", case_ref: "LK2", ...at("08:00:00") })], PM)).toHaveLength(0);
  });
});

describe("cặp dịch vụ: chỉ cặp đã đối chiếu bản gốc mới có tiền", () => {
  it("DM2 mục 103 (bơm rửa phế quản + nội soi phế quản): có căn cứ gốc → vẫn tính tiền dòng bị loại", () => {
    const f = only([L("Bơm rửa phế quản", { item_code: "A" }), L("Nội soi phế quản ống mềm", { item_code: "B", unit_price: 300, amount: 300 })], "DVKT_PAIR_BRONCHIAL_LAVAGE_WITH_BRONCHOSCOPY");
    expect(f).toHaveLength(1);
    expect(f[0].amount_at_risk).toBe(300);
    expect(f[0].risk_level).toBe("MEDIUM");
  });
  it("DM2 mục 46 (châm tê khi phẫu thuật/thủ thuật): có căn cứ gốc → tính tiền", () => {
    const f = only([L("Phẫu thuật cắt túi mật", { item_code: "A", amount: 500 }), L("Châm tê phẫu thuật", { item_code: "B", amount: 100 })], "DVKT_PAIR_ACUPUNCTURE_ANESTHESIA_WITH_SURGERY");
    expect(f).toHaveLength(1);
    expect(f[0].amount_at_risk).toBe(100);
  });
  it("cặp chỉ dựa trên chuyên đề/quy trình chưa đọc gốc (siêu âm ổ bụng + tiết niệu): LOW, không tiền", () => {
    const f = only([L("Siêu âm ổ bụng", { item_code: "A", amount: 100 }), L("Siêu âm tiết niệu", { item_code: "B", amount: 120 })], "DVKT_PAIR_US_ABDOMEN_WITH_URO_GYN");
    expect(f).toHaveLength(1);
    expect(f[0].risk_level).toBe("LOW");
    expect(f[0].amount_at_risk).toBeNull();
    expect(f[0].description).toContain("CHƯA đối chiếu được văn bản gốc");
  });
  it("gây mê nội soi đại tràng: Điều 4d khoản 11 cho phép tính riêng → chỉ cảnh báo, không tiền, có nhắc ngoại lệ", () => {
    const f = only([L("Nội soi đại tràng toàn bộ", { item_code: "A", amount: 500 }), L("Gây mê nội soi đại tràng", { item_code: "B", amount: 300 })], "DVKT_PAIR_COLON_ENDOSCOPY_WITH_GENERAL_ANESTHESIA");
    expect(f).toHaveLength(1);
    expect(f[0].amount_at_risk).toBeNull();
    expect(f[0].description).toContain("Điều 4d khoản 11");
  });
});

describe("mốc 1 lần/ngày (monitoring sản khoa, hút dẫn lưu màng phổi) chưa có căn cứ gốc → không tiền", () => {
  it("monitoring sản khoa 3 lần/ngày: vẫn cảnh báo nhưng amount null", () => {
    const f = only([L("Monitoring sản khoa", { quantity: 3, unit_price: 100, amount: 300 })], "DVKT_OBSTETRIC_MONITOR_REPEAT");
    expect(f.length).toBeGreaterThan(0);
    expect(f.every((x) => x.amount_at_risk === null)).toBe(true);
  });
  it("1 lần/ngày: không báo", () => {
    expect(only([L("Monitoring sản khoa", { quantity: 1 })], "DVKT_OBSTETRIC_MONITOR_REPEAT")).toHaveLength(0);
  });
});

describe("Điều 4d khoản 4 điểm d: thay băng vết mổ 15–30 cm khi mổ lấy thai tối đa 3 lần", () => {
  const lt = L("Phẫu thuật lấy thai", { item_code: "LT" });
  const code = "DVKT_CESAREAN_DRESSING_OVER_3";
  it("4 lần dịch vụ trên 15 đến 30 cm: báo, có tiền phần vượt", () => {
    const f = only([lt, L("Thay băng vết mổ chiều dài trên 15cm đến 30cm", { quantity: 4, unit_price: 100, amount: 400 })], code);
    expect(f).toHaveLength(1);
    expect(f[0].amount_at_risk).toBe(100);
  });
  it("biên 3 lần: không báo", () => {
    expect(only([lt, L("Thay băng vết mổ chiều dài trên 15cm đến 30cm", { quantity: 3 })], code)).toHaveLength(0);
  });
  it("dịch vụ khác (chiều dài ≤ 15 cm) không bị đếm nhầm vào mốc 3 lần", () => {
    expect(only([lt, L("Thay băng vết mổ chiều dài ≤ 15cm", { quantity: 6, unit_price: 100, amount: 600 })], code)).toHaveLength(0);
  });
  it("không có mổ lấy thai trong ca: không báo", () => {
    expect(only([L("Thay băng vết mổ chiều dài trên 15cm đến 30cm", { quantity: 6 })], code)).toHaveLength(0);
  });
});

describe("cảnh báo thông báo giám định (HD/HDF, nội soi, polyp mũi, siêu âm cổ, Dengue): không xác định tiền", () => {
  const N = (name: string, code: string, o: object = {}) => ({ case_ref: "A", item_code: code, item_name: name, order_date: "2026-03-02", department: null, icd: null, quantity: 1, unit_price: 100000, amount: 100000, ordering_staff: null, performing_staff: null, ...o });
  const run2 = (ls: object[]) => runNoticeChecks(ls as never);
  it("HD + HDF cùng ngày: còn báo nhưng không tiền", () => {
    const f = run2([N("Thận nhân tạo thường quy", "H1"), N("Lọc máu HDF-Online (Hemodiafiltration Online)", "H2")]);
    expect(f.map((x) => x.rule_code)).toEqual(["HD_WITH_HDF_SAME_DAY"]);
    expect(f[0].amount_at_risk).toBeNull();
  });
  it("ngày khác: không báo", () => {
    expect(run2([N("Thận nhân tạo thường quy", "H1"), N("Lọc máu HDF-Online (Hemodiafiltration Online)", "H2", { order_date: "2026-04-02" })]).map((x) => x.rule_code)).not.toContain("HD_WITH_HDF_SAME_DAY");
  });
  it("PTNS mở xoang + cắt polyp mũi, siêu âm tuyến giáp + hạch cổ: cảnh báo không tiền", () => {
    const a = run2([N("Phẫu thuật nội soi mở xoang hàm", "S1"), N("Phẫu thuật nội soi cắt polyp mũi", "S2")]);
    expect(a.map((x) => x.amount_at_risk)).toEqual([null]);
    const b = run2([N("Siêu âm tuyến giáp", "U1"), N("Siêu âm hạch vùng cổ", "U2")]);
    expect(b.map((x) => x.amount_at_risk)).toEqual([null]);
  });
  it("quy tắc ngoài nhóm (ICD nhóm Z) vẫn giữ tiền như cũ", () => {
    const f = run2([N("Khám bệnh", "K1", { icd: "Z00.1" })]);
    expect(f[0].amount_at_risk).toBe(100000);
  });
});

describe("CDHA/PTTT chưa có căn cứ gốc: không tiền", () => {
  it("PET/CT làm lại <1 năm: cảnh báo cần đối chiếu (DM1 mục 7 có ngoại lệ 2 lần/12 tháng và mô phỏng xạ trị), amount null", () => {
    const f = run([L("PET/CT", { item_code: "P1", order_date: "2026-01-10", case_ref: "A", icd: "C34" }), L("PET/CT", { item_code: "P1", order_date: "2026-09-01", case_ref: "B", icd: "C34" })]).filter((x) => x.rule_code === "CDHA_INTERVAL_PET_CT_1Y");
    expect(f).toHaveLength(1);
    expect(f[0].amount_at_risk).toBeNull();
  });
  it("điều trị tủy răng không có X-quang: cảnh báo nhưng không tiền", () => {
    const f = only([L("Điều trị tủy răng số 6", { amount: 400 })], "PTTT_ENDODONTIC_NO_XRAY");
    expect(f).toHaveLength(1);
    expect(f[0].amount_at_risk).toBeNull();
  });
  it("nhiều phẫu thuật cùng ngày: không tiền (Điều 4d khoản 2 cần kíp/quy trình)", () => {
    const f = only([L("Phẫu thuật cắt túi mật", { item_code: "A", group_code: "8", pay_ratio: 100, amount: 900 }), L("Phẫu thuật thoát vị bẹn", { item_code: "B", group_code: "8", pay_ratio: 100, amount: 500 })], "PTTT_MULTI_PROCEDURE_RATIO");
    for (const x of f) expect(x.amount_at_risk).toBeNull();
  });
});
