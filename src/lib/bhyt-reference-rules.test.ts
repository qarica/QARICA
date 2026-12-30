import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { dropDisabledGaps, referenceGaps, runReferenceChecks, egfrCkdEpi2021, REFERENCE_RULE_CODES, REFERENCE_RULE_GUIDE } from "./bhyt-reference-rules";
import { parseReferenceRows, parseGrades, parsePeriod, withManagedEquipment, loadManagedEquipment } from "./bhyt-reference-data";
import { importRouteSource } from "./bhyt-import-route-source";

let n = 0;
const L = (name: string, o: object = {}) => ({ case_ref: "LK1", patient_code: "BN1", department: null, icd: null, item_code: `C${++n}`, item_name: name, quantity: 1, unit_price: 100, amount: 100, order_date: "2026-03-10", ...o });
const item = (kind: string, code: string | null, attrs: object = {}, o: object = {}) => ({ kind, code, name: null, name_key: null, period: null, valid_from: null, valid_to: null, attrs, ...o }) as never;
const run = (l: object[], items: object[] = [], staff?: object) => runReferenceChecks(l as never, { items: items as never, staff: staff as never });
const rules = (l: object[], items: object[] = [], staff?: object) => run(l, items, staff).map((f) => f.rule_code);

describe("danh mục thuốc/VTYT của cơ sở + hạng bệnh viện", () => {
  const items = [item("HOSPITAL_PROFILE", "GRADE", { grade: "III" }), item("DRUG_CATALOG", "40.1", { grades: ["I", "II"] }), item("DRUG_CATALOG", "40.2", { grades: ["I", "II", "III"] }), item("VTYT_CATALOG", "V1", { pay_separately: false }), item("VTYT_CATALOG", "V2", { requires_procedure: true, max_per_case: 2 })];
  it("thuốc không có trong danh mục (chỉ nhóm thuốc) và sai hạng", () => {
    expect(rules([L("Thuốc A", { item_code: "99", group_code: "4" })], items)).toEqual(["REF_DRUG_NOT_IN_CATALOG"]);
    expect(rules([L("Thuốc B", { item_code: "40.1", group_code: "4" })], items)).toEqual(["REF_DRUG_GRADE_CONDITION"]);
    expect(rules([L("Thuốc C", { item_code: "40.2", group_code: "4" })], items)).toEqual([]);
    expect(rules([L("Thuốc A", { item_code: "99" })], items)).toEqual([]);
  });
  it("danh mục chưa nạp thì không kết luận", () => { expect(rules([L("Thuốc A", { item_code: "99", group_code: "4" })])).toEqual([]); });
  it("VTYT không thanh toán riêng, cần phẫu thuật, vượt định mức", () => {
    expect(rules([L("Gạc", { item_code: "V1", group_code: "10", order_date: "2025-03-01", discharge_date: "2025-03-05" })], items)).toEqual(["REF_VTYT_PAY_SEPARATELY"]);
    expect(rules([L("Gạc", { item_code: "V1", group_code: "10", order_date: "2025-03-01" })], items)).toEqual([]); // thiếu ngày ra viện → không kết luận
    expect(rules([L("Gạc", { item_code: "V1", group_code: "10", order_date: "2025-10-01", discharge_date: "2025-10-03" })], items)).toEqual([]);
    expect(rules([L("Gạc", { item_code: "V1", group_code: "10" })], items)).toEqual([]);
    expect(rules([L("Chỉ", { item_code: "V2", group_code: "10", quantity: 3 })], items).sort()).toEqual(["REF_VTYT_NO_PROCEDURE", "REF_VTYT_OVER_LIMIT"]);
    expect(rules([L("Chỉ", { item_code: "V2", group_code: "10" }), L("Phẫu thuật cắt ruột thừa", { group_code: "8" })], items)).toEqual([]);
  });
  it("zoledronic theo chỉ định và hạng", () => {
    expect(rules([L("Zoledronic acid 5mg", { icd: "M81.0" })], items)).toEqual(["DRUG_INDIC_ZOLEDRONIC_OUT_OF_SCOPE"]);
    expect(rules([L("Zoledronic acid 4mg", { icd: "C79.5" })], items)).toEqual(["DRUG_INDIC_ZOLEDRONIC_OUT_OF_SCOPE"]);
    expect(rules([L("Zoledronic acid 4mg", { icd: "C79.5" })], [item("HOSPITAL_PROFILE", "GRADE", { grade: "II" })])).toEqual([]);
  });
});

describe("thiết bị, xuất nhập tồn phim", () => {
  const eq = [item("EQUIPMENT", "M1", { inspection_expiry: "2026-01-31", max_per_day: 2 }), item("EQUIPMENT", "M2", { max_per_day: 2 })];
  it("mã máy lạ, thiếu mã máy, hết hạn kiểm định, vượt công suất", () => {
    expect(rules([L("X-quang ngực", { device_code: "ZZ", group_code: "2" })], eq)).toEqual(["REF_EQUIP_UNKNOWN_DEVICE"]);
    expect(rules([L("X-quang ngực", { group_code: "2", item_code: "TEST-XQ" }), L("Siêu âm", { device_code: "M2", group_code: "2" })], [...eq, item("EQUIP_REQUIRED", "TEST-XQ")])).toEqual(["REF_EQUIP_NO_DEVICE"]);
    expect(rules([L("X-quang ngực", { device_code: "M1", group_code: "2" })], eq)).toEqual(["REF_EQUIP_INSPECTION_EXPIRED"]);
    expect(rules([1, 2, 3].map((i) => L("Siêu âm", { device_code: "M2", group_code: "2", case_ref: `C${i}` })), eq)).toEqual(["REF_EQUIP_OVER_CAPACITY"]);
  });
  it("file không có cột mã máy thì không kết luận", () => { expect(rules([L("X-quang ngực", { group_code: "2" })], eq)).toEqual([]); });
});

describe("nhân viên y tế, thẻ BHYT, kết quả xét nghiệm", () => {
  const staff = { size: 2, known: (c: string) => ["bs1", "bs2"].includes(c.toLowerCase()), licenseExpiry: (c: string) => (c.toLowerCase() === "bs2" ? "2026-03-01" : null) };
  it("mã nhân viên lạ và chứng chỉ hết hạn; không có danh mục thì không kết luận", () => {
    expect(rules([L("Khám", { ordering_staff: "BS9" })], [], staff)).toEqual(["REF_STAFF_UNKNOWN"]);
    expect(rules([L("Khám", { performing_staff: "BS2" })], [], staff)).toEqual(["REF_STAFF_LICENSE_EXPIRED"]);
    expect(rules([L("Khám", { ordering_staff: "BS1" })], [], staff)).toEqual([]);
    expect(rules([L("Khám", { ordering_staff: "BS9" })], [], { ...staff, size: 0 })).toEqual([]);
  });
  it("thẻ hết hạn giữa đợt điều trị: NĐ 188/2025 Điều 50 khoản 4 — thanh toán đến khi ra viện, tối đa 15 ngày sau ngày hết hạn", () => {
    const card = { card_no: "A1", card_from: "2026-01-01", card_to: "2026-02-28" };
    // nội trú vào 25/2 (thẻ còn hạn), y lệnh 05/3 (5 ngày sau hết hạn) → không báo
    expect(rules([L("Khám", { ...card, visit_type: "03", admit_date: "2026-02-25", order_date: "2026-03-05" })])).toEqual([]);
    // y lệnh 20/3 (> 15 ngày sau hết hạn) → báo
    expect(rules([L("Khám", { ...card, visit_type: "03", admit_date: "2026-02-25", order_date: "2026-03-20" })])).toEqual(["REF_CARD_OUTSIDE_VALIDITY"]);
    // vào viện khi thẻ đã hết hạn → báo
    expect(rules([L("Khám", { ...card, visit_type: "03", admit_date: "2026-03-02", order_date: "2026-03-03" })])).toEqual(["REF_CARD_OUTSIDE_VALIDITY"]);
    // không có ngày vào viện, loại KCB điều trị, trong 15 ngày → không kết luận
    expect(rules([L("Khám", { ...card, visit_type: "03", order_date: "2026-03-10" })])).toEqual([]);
  });
  it("nhân viên đăng ký làm việc nơi khác trong thời gian trùng", () => {
    const o = [item("STAFF_OTHER_SITE", "BS1/123", { facility: "BV X" }, { valid_from: "2026-03-01", valid_to: "2026-03-31" })];
    expect(rules([L("Khám", { ordering_staff: "BS1/123" })], o)).toEqual(["REF_STAFF_OTHER_SITE"]);
    expect(rules([L("Khám", { ordering_staff: "BS1/123", order_date: "2026-04-02" })], o)).toEqual([]);
  });
  it("thẻ hết hạn và một người hai thẻ trùng giai đoạn", () => {
    expect(rules([L("Khám", { card_no: "A1", card_from: "2026-01-01", card_to: "2026-02-28", visit_type: "01" })])).toEqual(["REF_CARD_OUTSIDE_VALIDITY"]);
    expect(rules([L("Khám", { card_no: "A1", case_ref: "X", order_date: "2026-03-01" }), L("Khám", { card_no: "B2", case_ref: "Y", order_date: "2026-03-01" })])).toEqual(["REF_CARD_MULTI_PER_PATIENT"]);
    expect(rules([L("Khám", { card_no: "A1", case_ref: "X", order_date: "2026-03-01" }), L("Khám", { card_no: "B2", case_ref: "Y", order_date: "2026-05-01" })])).toEqual([]);
  });
  it("metformin theo eGFR (creatinin µmol/L, tuổi, giới) và QĐ 2388/QĐ-BYT", () => {
    expect(egfrCkdEpi2021(100, 50, false)).toBeGreaterThan(60);
    expect(egfrCkdEpi2021(250, 70, true)).toBeLessThan(30);
    const base = { birth_date: "1956-01-01", gender: "2" };
    expect(rules([L("Định lượng Creatinin [Máu]", { ...base, result_value: 250, group_code: "1" }), L("Metformin 850mg", base)])).toEqual(["REF_LAB_METFORMIN_LOW_EGFR"]);
    expect(rules([L("Định lượng Creatinin [Máu]", { ...base, result_value: 70, group_code: "1" }), L("Metformin 850mg", base)])).toEqual([]);
    // QĐ 2388/QĐ-BYT 2024 mục 4.5.3.3: eGFR 45–60 dùng bình thường (trước đây báo); 30–45 nhắc giảm nửa liều (mức thấp); dưới 30 ngừng (mức cao).
    const risk = (cr: number) => run([L("Định lượng Creatinin [Máu]", { ...base, result_value: cr, group_code: "1" }), L("Metformin 850mg", base)]).map((f) => f.risk_level);
    expect(egfrCkdEpi2021(100, 70, true)).toBeGreaterThan(45);
    expect(risk(100)).toEqual([]);
    expect(risk(130)).toEqual(["LOW"]);
    expect(risk(250)).toEqual(["HIGH"]);
    expect(rules([L("Định lượng Creatinin [Máu]", { result_value: 250, group_code: "1" }), L("Metformin 850mg")])).toEqual([]);
  });
});

describe("đọc file tham chiếu", () => {
  it("danh mục thuốc: hạng, thanh toán riêng, định mức", () => {
    const r = parseReferenceRows("DRUG_CATALOG", [["Danh mục"], ["Mã thuốc", "Tên thuốc", "Hạng bệnh viện được dùng", "Thanh toán riêng", "Định mức/ca"], ["40.1", "Zoledronic", "I, II", "Không", "2"], ["", "bỏ", "", "", ""]]);
    expect(r.items).toHaveLength(1); expect(r.skipped).toBe(1);
    expect(r.items[0].attrs).toEqual({ grades: ["I", "II"], pay_separately: false, max_per_case: 2 });
  });
  it("xuất nhập tồn phim, nhân viên nơi khác, thiết bị; thiếu cột thì báo", () => {
    expect(parseReferenceRows("FILM_STOCK", [["Tháng", "Tên phim", "Số lượng sử dụng"], ["03/2026", "Phim X-quang 30x40", 120]]).items[0]).toMatchObject({ period: "2026-03", attrs: { used: 120 } });
    expect(parseReferenceRows("STAFF_OTHER_SITE", [["Số CCHN", "Cơ sở KCB khác", "Từ ngày", "Đến ngày"], ["001234/HNO", "BV X", "2026-01-01", "2026-06-30"]]).items[0]).toMatchObject({ code: "001234/HNO", valid_from: "2026-01-01", valid_to: "2026-06-30" });
    expect(parseReferenceRows("EQUIPMENT", [["Mã máy", "Hạn kiểm định", "Công suất ngày"], ["M1", "2026-12-31", 40]]).items[0].attrs).toEqual({ inspection_expiry: "2026-12-31", max_per_day: 40 });
    expect(parseReferenceRows("EQUIPMENT", [["Tên", "Ghi chú"], ["a", "b"]]).missing).toEqual(["code"]);
  });
  it("hạng và kỳ báo cáo", () => { expect(parseGrades("Hạng đặc biệt, I")).toEqual(["DB", "I"]); expect(parsePeriod("3/2026")).toBe("2026-03"); expect(parsePeriod("2026-03-15")).toBe("2026-03"); });
  it("mọi mã quy tắc có hướng xử lý", () => { for (const k of Object.keys(REFERENCE_RULE_CODES)) expect(REFERENCE_RULE_GUIDE[k]?.todo, k).toBeTruthy(); });
});

describe("cấu trúc dữ liệu tham chiếu (route/UI/import)", () => {
  const read = (p: string) => readFileSync(p, "utf8");
  it("route: đọc dùng view, mọi thao tác ghi dùng manage", () => {
    const api = read("src/app/api/bhyt-review/reference/route.ts");
    const part = (name: string) => api.slice(api.indexOf(`export async function ${name}`));
    expect(part("GET")).toContain('bhytApiContext("bhyt_review.view")');
    for (const m of ["POST", "PUT", "DELETE"]) expect(part(m).split("export async function")[1] ?? part(m)).toContain('bhyt_review.manage');
    expect(api.match(/bhytApiContext\("bhyt_review\.manage"\)/g)?.length).toBe(3);
  });
  it("import chạy runReferenceChecks và UI gắn panel", () => {
    expect(importRouteSource()).toContain("runReferenceChecks");
    expect(read("src/components/bhyt-review-client.tsx")).toContain("<BhytReferencePanel");
  });
});

describe("thuốc theo hạng, gây tê chưa có giá, uACR", () => {
  const base = { case_ref: "C1", patient_code: "P1", department: "K1", group_code: "4", item_code: "T1", quantity: 1, unit_price: 100, amount: 100 } as never;
  const L = (o: Record<string, unknown>) => ({ ...(base as object), ...o }) as never;
  const prof = (grade: string) => ({ kind: "HOSPITAL_PROFILE", code: "GRADE", name: null, name_key: null, period: null, valid_from: null, valid_to: null, attrs: { grade } }) as never;
  it("meropenem ở hạng III bị cảnh báo, hạng I thì không; escitalopram không bị nhầm citalopram", () => {
    const run = (grade: string, name: string) => runReferenceChecks([L({ item_name: name })], { items: [prof(grade)] }).filter((f) => f.rule_code === "REF_DRUG_GRADE_CONDITION");
    expect(run("III", "Meropenem 1g").length).toBe(1);
    expect(run("I", "Meropenem 1g").length).toBe(0);
    expect(run("III", "Escitalopram 10mg").length).toBe(0);
  });
  it("alendronat (VBHN 15 STT 82/83): hạng II/III bị cảnh báo, hạng I/đặc biệt không; chưa khai báo hạng → thiếu tham chiếu, không kết luận", () => {
    const run = (grade: string | null, name: string) => runReferenceChecks([L({ item_name: name })], { items: grade ? [prof(grade)] : [] }).filter((f) => f.rule_code === "REF_DRUG_GRADE_CONDITION");
    expect(run("II", "Alendronat 70mg").length).toBe(1);
    expect(run("III", "Fosamax Plus (alendronat natri + cholecalciferol)").length).toBe(1);
    expect(run("I", "Alendronat 70mg").length).toBe(0);
    expect(run("DB", "Alendronat 70mg").length).toBe(0);
    expect(run(null, "Alendronat 70mg").length).toBe(0);
  });
  it("hạng bệnh viện còn ngoại lệ loại hình/chuyên khoa chưa kiểm được: cảnh báo cần đối chiếu, KHÔNG tính tiền", () => {
    const f = runReferenceChecks([L({ item_name: "Meropenem 1g", amount: 500000 })], { items: [prof("III")] }).filter((x) => x.rule_code === "REF_DRUG_GRADE_CONDITION");
    expect(f.length).toBe(1);
    expect(f[0].amount_at_risk).toBeNull();
    expect(f[0].description).toContain("không tính tiền");
    const z = runReferenceChecks([L({ item_name: "Zoledronic acid 5mg", icd: "M81.0", amount: 900000 })], { items: [prof("II")] }).filter((x) => x.rule_code === "DRUG_INDIC_ZOLEDRONIC_OUT_OF_SCOPE");
    expect(z.length).toBe(1);
    expect(z[0].amount_at_risk).toBeNull();
  });
  it("gây tê kèm phẫu thuật thuộc danh sách chưa có giá gây tê", () => {
    const item = { kind: "NO_ANESTHESIA_PRICE", code: "03.2222.0966", name: null, name_key: null, period: null, valid_from: null, valid_to: null, attrs: {} } as never;
    const lines = [L({ item_code: "03.2222.0966", item_name: "FESS", group_code: "8" }), L({ item_code: "GT1", item_name: "Gây tê tại chỗ", group_code: "7" })];
    expect(runReferenceChecks(lines, { items: [item] }).filter((f) => f.rule_code === "REF_PTTT_NO_ANESTHESIA_PRICE").length).toBe(1);
  });
  it("đọc file danh sách chưa có giá gây tê", () => {
    expect(parseReferenceRows("NO_ANESTHESIA_PRICE", [["STT", "Mã tương đương", "Tên DVKT"], [1, "03.2222.0966", "FESS"]]).items[0].code).toBe("03.2222.0966");
  });
  it("phẫu thuật có mã GT: ca có gây tê mà thanh toán mã không GT thì báo; đã dùng mã _GT, không có gây tê, hoặc chưa nạp danh mục thì không", () => {
    const item = { kind: "ANESTHESIA_GT_TWIN", code: "03.3216.0399", name: null, name_key: null, period: null, valid_from: null, valid_to: null, attrs: { gt_code: "03.3216.0399_GT" } } as never;
    const gt = (code: string) => L({ item_code: code, item_name: "Gây tê tủy sống", group_code: "8" });
    const surg = (code: string) => L({ item_code: code, item_name: "Phẫu thuật bắc cầu mạch máu", group_code: "8" });
    const codes = (lines: object[], items: object[]) => runReferenceChecks(lines as never, { items: items as never }).filter((f) => f.rule_code === "REF_PTTT_GT_PRICE_AVAILABLE");
    const f = codes([surg("03.3216.0399"), gt("GT1")], [item]);
    expect(f.length).toBe(1);
    expect(f[0].item_code).toBe("03.3216.0399");
    expect(f[0].amount_at_risk).toBeNull();
    expect(codes([surg("03.3216.0399_GT"), gt("GT1")], [item]).length).toBe(0);
    expect(codes([surg("03.3216.0399")], [item]).length).toBe(0);
    expect(codes([surg("03.3216.0399"), gt("GT1")], []).length).toBe(0);
    expect(codes([surg("03.9999.0001"), gt("GT1")], [item]).length).toBe(0);
  });
  it("đọc file mã GT: mã đuôi _GT được quy về mã gốc, giữ mã GT trong attrs", () => {
    const r = parseReferenceRows("ANESTHESIA_GT_TWIN", [["STT", "Mã DVKT dùng chung (MA_DICH_VU)", "Tên kỹ thuật theo TT23/2024/TT-BYT"], [1, "03.3216.0399_GT", "Phẫu thuật bắc cầu mạch máu"]]);
    expect(r.items[0].code).toBe("03.3216.0399");
    expect(r.items[0].attrs.gt_code).toBe("03.3216.0399_GT");
  });
});

describe("Mã máy lấy từ menu quản lý TTBYT (một nguồn sự thật)", () => {
  const managed = [{ kind: "EQUIPMENT", code: "MAY-01", name: "Máy X", name_key: null, period: null, valid_from: null, valid_to: null, attrs: { source: "medical_equipment" } }] as any[];
  it("withManagedEquipment: thêm mã TTBYT, ưu tiên dòng nhập tay cùng mã (giữ hạn kiểm định/công suất), không trùng", () => {
    const manual = [{ kind: "EQUIPMENT", code: "may-01", name: null, name_key: null, period: null, valid_from: null, valid_to: null, attrs: { max_per_day: 2 } }, { kind: "DRUG_CATALOG", code: "T1", name: null, name_key: null, period: null, valid_from: null, valid_to: null, attrs: {} }] as any[];
    const merged = withManagedEquipment(manual, managed.concat([{ ...managed[0], code: "MAY-02" }]));
    const eq = merged.filter((i) => i.kind === "EQUIPMENT");
    expect(eq.map((i) => i.code)).toEqual(["may-01", "MAY-02"]);
    expect(eq[0].attrs.max_per_day).toBe(2);
    expect(merged.filter((i) => i.kind === "DRUG_CATALOG")).toHaveLength(1);
  });
  it("mã máy có trong TTBYT thì không báo REF_EQUIP_UNKNOWN_DEVICE; mã lạ thì báo", () => {
    const lines = [L("Siêu âm ổ bụng", { device_code: "MAY-01", group_code: "4" }), L("Siêu âm tim", { device_code: "MAY-99", group_code: "4" })];
    const f = runReferenceChecks(lines as any, { items: managed, staff: null } as any).filter((x) => x.rule_code === "REF_EQUIP_UNKNOWN_DEVICE");
    expect(f).toHaveLength(1);
    expect(f[0].description).toContain("MAY-99");
  });
  it("MA_MAY nhiều máy cách nhau dấu ; (QĐ 3556): đủ mã trong danh mục thì không báo, thiếu một mã thì báo đúng mã đó", () => {
    const items = [{ ...managed[0], code: "XQ.1.AB12" }, { ...managed[0], code: "SA.3[vay].77" }] as any[];
    const ok = runReferenceChecks([L("Chụp X-quang", { device_code: "XQ.1.AB12; SA.3[vay].77", group_code: "4" })] as any, { items, staff: null } as any);
    expect(ok.filter((x) => x.rule_code.startsWith("REF_EQUIP"))).toHaveLength(0);
    const bad = runReferenceChecks([L("Chụp X-quang", { device_code: "XQ.1.AB12;ZZ.1.9", group_code: "4" })] as any, { items, staff: null } as any).filter((x) => x.rule_code === "REF_EQUIP_UNKNOWN_DEVICE");
    expect(bad).toHaveLength(1); expect(bad[0].description).toContain("ZZ.1.9");
  });
  it("loadManagedEquipment: đọc medical_equipment theo tổ chức, bỏ mã rỗng, lỗi bảng thì trả rỗng", async () => {
    const mk = (res: any) => ({ from: () => { const q: any = { select: () => q, eq: () => q, not: () => q, order: () => q, range: async () => res }; return q; } });
    const ok = await loadManagedEquipment(mk({ data: [{ machine_code: " A.1 ", equipment_name: "N" }, { machine_code: "  ", equipment_name: "Z" }], error: null }), "org");
    expect(ok.map((i) => i.code)).toEqual(["A.1"]);
    expect(await loadManagedEquipment(mk({ data: null, error: { message: "x" } }), "org")).toEqual([]);
  });
});

describe("quy tắc đã tắt không còn hiện trong thiếu danh mục tham chiếu", () => {
  it("tắt REF_EQUIP_NO_DEVICE thì bỏ dòng thiếu danh sách bắt buộc mã máy, nhóm còn quy tắc bật thì giữ", () => {
    const gaps = referenceGaps([], { items: [], staff: new Map() } as never);
    expect(gaps.some((g) => g.rule_codes.includes("REF_EQUIP_NO_DEVICE"))).toBe(true);
    const out = dropDisabledGaps(gaps, [{ rule_code: "REF_EQUIP_NO_DEVICE", enabled: false }, { rule_code: "REF_STAFF_UNKNOWN", enabled: false }, { rule_code: "REF_DRUG_NOT_IN_CATALOG", enabled: true }]);
    expect(out.some((g) => g.rule_codes.includes("REF_EQUIP_NO_DEVICE"))).toBe(false);
    expect(out.find((g) => g.rule_codes.includes("REF_STAFF_LICENSE_EXPIRED"))?.rule_codes).toEqual(["REF_STAFF_LICENSE_EXPIRED"]);
    expect(out.some((g) => g.rule_codes.includes("REF_DRUG_NOT_IN_CATALOG"))).toBe(true);
    expect(dropDisabledGaps(gaps, [])).toEqual(gaps); // các quy tắc tắt mặc định không có trong nhóm thiếu tham chiếu này
  });
});

describe("ca đúng không bị báo (rà 40 quy tắc đối chiếu, 24/12)", () => {
  const L2 = (p: Record<string, unknown>) => ({ case_ref: "K1", department: "k", item_code: "02.0209.0194", item_name: "Thận nhân tạo", quantity: 1, unit_price: 1, amount: 1, group_code: "18", ...p }) as never;
  const rc = (lines: unknown[], items: unknown[] = []) => runReferenceChecks(lines as never, { items: items as never }).map((f) => f.rule_code);
  it("đợt ngoại trú mở trước ngày thẻ mới có giá trị: dịch vụ làm từ ngày thẻ có giá trị không bị báo", () => {
    const card = { card_no: "GD4790000000001", card_from: "2026-02-01", card_to: "2026-12-31", admit_date: "2026-01-31", visit_type: "2" };
    expect(rc([L2({ ...card, order_date: "2026-02-02" })])).toEqual([]);
    expect(rc([L2({ ...card, order_date: "2026-01-31" })])).toEqual(["REF_CARD_OUTSIDE_VALIDITY"]);
  });
  it("mã nằm ở cả hai danh sách gây tê không bị báo hai cảnh báo trái nhau", () => {
    const it2 = (kind: string, code: string) => ({ kind, code, name: code, name_key: null, period: null, valid_from: null, valid_to: null, attrs: {} });
    const lines = [L2({ item_code: "03.3774.0577", item_name: "Cắt lọc vết thương", group_code: "8", order_date: "2026-03-02" }), L2({ item_code: "01.0001", item_name: "Gây tê tủy sống", order_date: "2026-03-02" })];
    expect(rc(lines, [it2("NO_ANESTHESIA_PRICE", "03.3774.0577"), it2("ANESTHESIA_GT_TWIN", "03.3774.0577")])).toEqual([]);
    expect(rc(lines, [it2("ANESTHESIA_GT_TWIN", "03.3774.0577")])).toEqual(["REF_PTTT_GT_PRICE_AVAILABLE"]);
    expect(rc(lines, [it2("NO_ANESTHESIA_PRICE", "03.3774.0577")])).toEqual(["REF_PTTT_NO_ANESTHESIA_PRICE"]);
  });
});
