import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { validateStatusChange } from "./bhyt-review";
import { equivToPl1, icdMatches, nameKey, parseIcdPatterns, parseReviewLines, parseExclusionSheets, parseLimitLines, parseRuleWorkbook, runChecks, type ResolverContext } from "./bhyt-review-engine";

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), "utf8");
const API = "src/app/api/bhyt-review";
const handler = (src: string, method: string) => {
  const start = src.indexOf(`export async function ${method}`);
  expect(start).toBeGreaterThanOrEqual(0);
  const next = src.indexOf("export async function", start + 10);
  return src.slice(start, next === -1 ? undefined : next);
};

describe("Rà soát BHYT: ranh giới quyền view/manage", () => {
  const routes: [string, string[], string[]][] = [
    [`${API}/route.ts`, ["GET"], ["POST"]],
    [`${API}/[id]/route.ts`, [], ["PATCH"]],
    [`${API}/rules/route.ts`, ["GET"], ["PUT"]],
    [`${API}/import/route.ts`, [], ["POST"]],
    [`${API}/rules/import/route.ts`, [], ["POST"]],
    [`${API}/limits/route.ts`, ["GET"], ["PUT"]],
  ];
  for (const [file, reads, writes] of routes) {
    it(`${file}: đọc dùng bhyt_review.view, ghi dùng bhyt_review.manage`, () => {
      const src = read(file);
      for (const m of reads) expect(handler(src, m)).toContain('bhytApiContext("bhyt_review.view")');
      for (const m of writes) expect(handler(src, m)).toContain('bhytApiContext("bhyt_review.manage")');
      expect(src).toContain("organizationId");
    });
  }
  it("trang kiểm quyền xem ở layout và truyền canManage", () => {
    expect(read("src/app/(app)/bhyt-review/layout.tsx")).toContain('requirePermission(user, "bhyt_review.view")');
    expect(read("src/app/(app)/bhyt-review/page.tsx")).toContain('hasPermission(user, "bhyt_review.manage")');
  });
  it("import không lưu dòng dữ liệu gốc, migration bật RLS và không có cột định danh người bệnh", () => {
    expect(importRouteSource()).not.toMatch(/from\("[a-z_]*lines?"\)\.insert/);
    const sql = read("supabase/migrations/20261206000018_bhyt_review_v1.sql").split("\n").filter((l) => !l.trim().startsWith("--")).join("\n");
    expect(sql).toContain("alter table public.bhyt_review_findings enable row level security");
    expect(sql).toContain("alter table public.bhyt_review_rules enable row level security");
    expect(sql).toContain("bhyt_review.view");
    expect(sql).toContain("bhyt_review.manage");
    expect(sql).not.toMatch(/patient_name|national_id|cccd|date_of_birth/i);
  });
});

describe("Rà soát BHYT: chuyển trạng thái", () => {
  it("ca đã đóng không đổi; xuất toán/điều chỉnh/đóng cần ghi chú", () => {
    expect(validateStatusChange("CLOSED", "OPEN", "x")).toMatch(/đã đóng/);
    expect(validateStatusChange("OPEN", "REJECTED", "")).toMatch(/ghi chú/);
    expect(validateStatusChange("OPEN", "EXPLAINED", "")).toBeNull();
    expect(validateStatusChange("EXPLAINED", "CLOSED", "đã xong")).toBeNull();
  });
});

describe("Rà soát BHYT: đọc file HIS và quy tắc", () => {
  const rows = [
    ["Mã BA", "Khoa", "ICD", "Mã dịch vụ", "Tên dịch vụ", "Số lượng", "Đơn giá", "Thành tiền", "Ngày chỉ định"],
    ["BA001", "Khoa A", "j18.9", "01.0010.0001", "DV1", 1, 200000, 200000, "05/12/2026"],
    ["BA001", "Khoa A", "J18.9", "01.0010.0001", "DV1", 1, 200000, 200000, "05/12/2026"],
    ["BA002", "Khoa B", "", "02.0001.0001", "DV2", 2, 50000, 100000, "2026-12-05"],
    ["", "Khoa B", "", "", "", null, null, null, null],
  ];
  const ctx = (): ResolverContext => ({ priceCeiling: new Map([["01.0010.0001", 150000]]), icdRules: new Map([["02.0001.0001", ["E10"]]]), approvedDepartments: new Map([["01.0010.0001", new Set(["khoa b"])]]) });
  it("nhận cột, bỏ dòng thiếu mã ca/mã mục", () => {
    const p = parseReviewLines(rows);
    expect(p.missing).toEqual([]);
    expect(p.lines).toHaveLength(3);
    expect(p.skipped).toBe(1);
    expect(p.lines[0].icd).toBe("J18.9");
  });
  it("sinh đủ các loại phát hiện, mỗi ca + quy tắc + mã chỉ một dòng", () => {
    const f = runChecks(parseReviewLines(rows).lines.map((l) => ({ ...l, group_code: "8", department: l.department?.toLowerCase() ?? null })), ctx());
    const rules = f.map((x) => x.rule_code).sort();
    expect(rules).toEqual(["DUPLICATE_ITEM", "ICD_MISSING", "PRICE_ABOVE_NQ", "TECHNIQUE_NOT_APPROVED_FOR_DEPT"]);
    expect(f.find((x) => x.rule_code === "PRICE_ABOVE_NQ")!.amount_at_risk).toBe(50000);
  });
  it("equivToPl1 đổi mã tương đương sang mã Phụ lục 1", () => {
    expect(equivToPl1("01.0010.0001")).toBe("1.10");
    expect(equivToPl1("abc")).toBeNull();
  });
});

describe("Rà soát BHYT: quy tắc ICD theo tên dịch vụ", () => {
  it("đọc dải ICD và khớp tiền tố/khoảng", () => {
    expect(parseIcdPatterns("C00.- đến C97.-; J96.-; E10.0-E10.9; H28.0*; F10.2-")).toEqual(["C00~C97", "J96", "E10", "H28.0", "F10.2"]);
    expect(icdMatches("C34.1", "C00~C97")).toBe(true);
    expect(icdMatches("D10", "C00~C97")).toBe(false);
    expect(icdMatches("H28.01", "H28.0")).toBe(true);
  });
  it("đọc sheet có cột DVKT + ICD chỉ định / chống chỉ định", () => {
    const r = parseRuleWorkbook([
      { name: "A", rows: [["STT", "DVKT/Xét nghiệm", "ICD-10 CHỈ ĐỊNH"], [1, "Chụp CT sọ não (01.0001)", "S06.-; G04.-"]] },
      { name: "B", rows: [["STT", "DVKT", "ICD-10 chống chỉ định"], [1, "Điều trị bằng sóng ngắn", "I50.-"]] },
      { name: "C", rows: [["x", "y"]] },
    ]);
    expect(r.rules.map((x) => `${x.rule_type}:${x.icd_prefix}`)).toEqual(["ALLOW:S06", "ALLOW:G04", "DENY:I50"]);
    expect(r.sheets.map((s) => s.used)).toEqual([true, true, false]);
    expect(nameKey("Chụp CT sọ não (01.0001)")).toBe("chup ct so nao");
  });
  it("cảnh báo khi ICD ngoài nhóm chỉ định hoặc thuộc chống chỉ định", () => {
    const base = { department: null, quantity: 1, unit_price: null, amount: null, order_date: null };
    const nameRules = new Map([[nameKey("Chụp CT sọ não"), { allow: ["S06"], deny: ["I50"] }]]);
    const ctx: ResolverContext = { priceCeiling: new Map(), icdRules: new Map(), approvedDepartments: new Map(), nameRules };
    const f = runChecks([
      { ...base, case_ref: "A", icd: "K29", item_code: "X1", item_name: "Chụp CT sọ não" },
      { ...base, case_ref: "B", icd: "I50.0", item_code: "X1", item_name: "Chụp CT sọ não" },
      { ...base, case_ref: "C", icd: "S06.1", item_code: "X1", item_name: "Chụp CT sọ não" },
    ], ctx);
    expect(f.map((x) => `${x.case_ref}:${x.rule_code}`).sort()).toEqual(["A:ICD_MISMATCH", "B:ICD_CONTRAINDICATED", "B:ICD_MISMATCH"]);
  });
});

describe("Rà soát BHYT: file XML BHXH và cặp không thanh toán đồng thời", () => {
  it("nhận cột XML (MA_LK, MA_BENH + MA_BENHKHAC, MA_CP, TEN_CP, NGAY_YL) và không đọc cột định danh", () => {
    const rows = [["MA_LK", "MA_BN", "HO_TEN", "MA_BENH", "MA_BENHKHAC", "MA_CP", "TEN_CP", "SO_LUONG", "DON_GIA", "THANH_TIEN", "NGAY_YL"], ["LK1", "BN1", "TEN", "N18.5", "D50;I10", "01.0175.0196", "Thận nhân tạo", 1, 560000, 560000, "2026-03-01 07:00:00"]];
    const p = parseReviewLines(rows);
    expect(p.missing).toEqual([]);
    expect(p.lines[0]).toMatchObject({ case_ref: "LK1", icd: "N18.5;D50;I10", item_code: "01.0175.0196", order_date: "2026-03-01" });
    expect(JSON.stringify(p.lines[0])).not.toContain("TEN\"");
  });
  it("đọc cặp mã không thanh toán đồng thời và cảnh báo khi cùng ca cùng ngày", () => {
    const { pairs } = parseExclusionSheets([{ name: "S", rows: [[null, "Cột", "DỊCH VỤ KỸ THUẬT KHÔNG THANH TOÁN ĐỒNG THỜI"], [null, "A (01.0175.0196)", "B (02.0209.0194), A (01.0175.0196)"]] }]);
    expect(pairs).toEqual([{ code_a: "01.0175.0196", code_b: "02.0209.0194" }]);
    const ex = new Map([["01.0175.0196", new Set(["02.0209.0194"])], ["02.0209.0194", new Set(["01.0175.0196"])]]);
    const base = { department: null, icd: null, item_name: null, quantity: 1, unit_price: null, amount: null };
    const ctx: ResolverContext = { priceCeiling: new Map(), icdRules: new Map(), approvedDepartments: new Map(), exclusions: ex };
    const f = runChecks([{ ...base, case_ref: "C", item_code: "01.0175.0196", order_date: "2026-03-01" }, { ...base, case_ref: "C", item_code: "02.0209.0194", order_date: "2026-03-01" }, { ...base, case_ref: "D", item_code: "01.0175.0196", order_date: "2026-03-01" }, { ...base, case_ref: "D", item_code: "02.0209.0194", order_date: "2026-03-02" }], ctx);
    expect(f.filter((x) => x.rule_code === "NOT_CONCURRENT").map((x) => x.case_ref)).toEqual(["C", "C"]);
  });
});

describe("Rà soát BHYT: truy người chỉ định", () => {
  it("đọc mã bác sĩ chỉ định/thực hiện và chuyển sang kết quả rà soát", () => {
    const rows = [["MA_LK", "MA_BENH", "MA_CP", "TEN_CP", "MA_BAC_SI", "MA_BSI_THUC_HIEN", "NGAY_YL"], ["LK1", "J32", "02.0001.0001", "DV", "0017170/HCM-CCHN", "004854/HCM-CCHN", "2026-03-01"], ["LK1", "J32", "02.0001.0001", "DV", "0017170/HCM-CCHN", "004854/HCM-CCHN", "2026-03-01"]];
    const p = parseReviewLines(rows);
    expect(p.lines[0]).toMatchObject({ ordering_staff: "0017170/HCM-CCHN", performing_staff: "004854/HCM-CCHN" });
    const f = runChecks(p.lines, { priceCeiling: new Map(), icdRules: new Map(), approvedDepartments: new Map() });
    expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({ rule_code: "DUPLICATE_ITEM", ordering_staff: "0017170/HCM-CCHN" });
  });
  it("migration thêm cột người chỉ định, RPC chỉ cho service_role; GET trả thống kê theo người", () => {
    const sql = read("supabase/migrations/20261206000021_bhyt_review_accountability_v1.sql");
    expect(sql).toContain("ordering_practitioner_id");
    expect(sql).toContain("grant execute on function public.qlcl_bhyt_review_by_staff_v1(uuid, int) to service_role");
    expect(handler(read(`${API}/route.ts`), "GET")).toContain("qlcl_bhyt_review_by_staff_v1");
  });
});

describe("Rà soát BHYT: giới hạn số lượng theo ngày/ca", () => {
  it("đọc cấu hình giới hạn và báo lỗi dòng sai", () => {
    const r = parseLimitLines("FACILITY_DAY ; NAME ; thận nhân tạo ; 2 ; 1 máy x 2 ca\nCASE_DAY;PREFIX;17.;3\nSAI ; CODE ; x ; 1");
    expect(r.limits).toHaveLength(2);
    expect(r.limits[0]).toMatchObject({ scope: "FACILITY_DAY", match_type: "NAME", max_quantity: 2, note: "1 máy x 2 ca" });
    expect(r.errors).toHaveLength(1);
  });
  it("cảnh báo vượt giới hạn theo ca-ngày và theo công suất cơ sở", () => {
    const base = { department: null, icd: null, unit_price: null, amount: null };
    const L = (case_ref: string, item_code: string, item_name: string, order_date: string, quantity = 1) => ({ ...base, case_ref, item_code, item_name, order_date, quantity });
    const lines = [L("A", "17.0001.0001", "Xoa bóp", "2026-03-01", 2), L("A", "17.0002.0001", "Điện xung", "2026-03-01", 2), L("A", "17.0002.0001", "Điện xung", "2026-03-02", 1),
      L("B", "01.0175.0196", "Thận nhân tạo thường quy", "2026-03-01"), L("C", "01.0175.0196", "Thận nhân tạo thường quy", "2026-03-01"), L("D", "01.0175.0196", "Thận nhân tạo thường quy", "2026-03-02")];
    const ctx: ResolverContext = { priceCeiling: new Map(), icdRules: new Map(), approvedDepartments: new Map(), limits: [
      { scope: "CASE_DAY", match_type: "PREFIX", match_value: "17.", max_quantity: 3 },
      { scope: "FACILITY_DAY", match_type: "NAME", match_value: "thận nhân tạo", max_quantity: 1 }] };
    const f = runChecks(lines, ctx).filter((x) => x.rule_code === "LIMIT_EXCEEDED");
    expect(f.map((x) => x.case_ref).sort()).toEqual(["A", "B", "C"]);
  });
});

import { BED_CODE_RE, parseXmlExtras, runChronicVisitTypeChecks, runXmlStandardChecks } from "./bhyt-xml-standard";
describe("Chuẩn dữ liệu XML theo QĐ 3556", () => {
  const rows = [
    ["MA_LK", "MA_DICH_VU", "MA_BENH_CHINH", "MA_BENH_KT", "MA_GIUONG", "T_BNCCT", "T_BNCCT_LK"],
    ["C1", "X1", "I10;E11", "A00;A01;A02;A03;A04;A05;A06;A07;A08;A09;A10;A11;A12;A13", "H.4.020", "5000000", "10000000"],
    ["C1", "X2", "I10;E11", "", "H4020", "", ""],
    ["C2", "X1", "I10", "", "T.1.001.K03", "100", "0"],
  ];
  it("mã giường đúng/sai định dạng", () => {
    expect(BED_CODE_RE.test("H.4.020")).toBe(true);
    expect(BED_CODE_RE.test("H.4.020.K03")).toBe(true);
    expect(BED_CODE_RE.test("H4020")).toBe(false);
    expect(BED_CODE_RE.test("H.5.020")).toBe(false);
  });
  it("phát hiện nhiều mã bệnh chính, >12 mã kèm theo, sai mã giường", () => {
    const f = runXmlStandardChecks(parseXmlExtras(rows, 0), { standard: "3556" });
    const codes = f.map((x) => `${x.case_ref}:${x.rule_code}`);
    expect(codes).toContain("C1:XML_ICD_MAIN_MULTIPLE");
    expect(codes).toContain("C1:XML_ICD_SECONDARY_OVER_12");
    expect(codes).toContain("C1:XML_BED_CODE_FORMAT");
    expect(codes.filter((c) => c.startsWith("C2:"))).toEqual([]);
  });
  it("trần cùng chi trả 6 TLCS chỉ chạy khi có lương cơ sở, không hard-code", () => {
    expect(runXmlStandardChecks(parseXmlExtras(rows, 0), { standard: "3556" }).some((x) => x.rule_code === "XML_COPAY_OVER_6TLCS")).toBe(false);
    const f = runXmlStandardChecks(parseXmlExtras(rows, 0), { basicSalary: 2_000_000, standard: "3556" });
    const c = f.find((x) => x.rule_code === "XML_COPAY_OVER_6TLCS");
    expect(c?.case_ref).toBe("C1");
    // Phần vượt là tiền quỹ trả thêm cho người bệnh, không phải khoản bị từ chối: không gắn tiền, số tiền nằm trong mô tả.
    expect(c?.amount_at_risk).toBeNull();
    expect(c?.description).toContain("3.000.000");
  });
  it("file không có cột chuẩn XML thì không phát sinh kết quả", () => {
    expect(parseXmlExtras([["Mã ca", "Mã dịch vụ"], ["C1", "X"]], 0)).toEqual([]);
  });
});

import { runExamFeeChecks } from "./bhyt-exam-fee-rules";
describe("chuyên đề giảm trừ tiền khám", () => {
  const L = (case_ref: string, item_code: string, item_name: string, order_date: string | null, amount = 40000) => ({ case_ref, department: null, icd: null, item_code, item_name, quantity: 1, unit_price: amount, amount, order_date });
  it("công khám TMH cùng ngày nội soi TMH bị cảnh báo, khác ngày thì không", () => {
    const f = runExamFeeChecks([L("A", "K1", "Khám Tai mũi họng", "2026-01-05"), L("A", "N1", "Nội soi tai mũi họng", "2026-01-05", 200000)]);
    expect(f.map((x) => x.rule_code)).toEqual(["EXAM_WITH_ENT_ENDOSCOPY"]);
    expect(f[0].item_code).toBe("K1");
    expect(f[0].amount_at_risk).toBeNull();
    expect(runExamFeeChecks([L("B", "K1", "Khám Tai mũi họng", "2026-01-05"), L("B", "N1", "Nội soi tai mũi họng", "2026-01-09")])).toEqual([]);
  });
  it("khám chuyên khoa thứ hai (TT 39/2024 Điều 4b): chỉ báo khi tỷ lệ thanh toán > 30%", () => {
    const P = (case_ref: string, code: string, name: string, ratio: number | null) => ({ ...L(case_ref, code, name, "2026-03-01"), pay_ratio: ratio, order_at: code === "K1" ? "2026-03-01T08:00:00+07:00" : "2026-03-01T09:00:00+07:00" });
    const rc = (ls: object[]) => runExamFeeChecks(ls as never).filter((x) => x.rule_code === "EXAM_SECOND_SPECIALTY_FULL_PRICE").map((x) => x.item_code);
    expect(rc([P("E", "K1", "Khám Nội", 100), P("E", "K2", "Khám Ngoại", 100)])).toEqual(["K2"]);
    expect(rc([P("F", "K1", "Khám Nội", 100), P("F", "K2", "Khám Ngoại", 30)])).toEqual([]);
    expect(rc([P("G", "K1", "Khám Nội", null), P("G", "K2", "Khám Ngoại", null)])).toEqual([]);
    expect(rc([P("H", "K1", "Khám Nội", 100), P("H", "K1", "Khám Nội", 100)])).toEqual([]);
    expect(rc([P("I", "K1", "Khám Nội", 100), { ...P("I", "K2", "Khám Ngoại", 100), order_date: "2026-03-02", order_at: "2026-03-02T09:00:00+07:00" }])).toEqual([]);
    expect(rc([P("J", "K2", "Khám Ngoại", 100), P("J", "K1", "Khám Nội", 100)])).toEqual(["K2"]);
    expect(rc([{ ...P("K", "K1", "Khám Nội", 100), order_at: null }, { ...P("K", "K2", "Khám Ngoại", 100), order_at: null }])).toEqual([]);
    expect(rc([{ ...P("L", "K1", "Khám Nội", 100), visit_id: "V1" }, { ...P("L", "K2", "Khám Ngoại", 100), visit_id: "V2" }])).toEqual([]);
    const known = [{ ...P("M", "K1", "Khám Nội", 100), visit_id: "V1" }, { ...P("M", "K2", "Khám Ngoại", 100), visit_id: "V1", amount_basis: "BH" }];
    expect(runExamFeeChecks(known as never).find(x => x.rule_code === "EXAM_SECOND_SPECIALTY_FULL_PRICE")?.amount_at_risk).toBe(28000);
    expect(runExamFeeChecks([known[0], { ...known[1], amount: null }] as never).find(x => x.rule_code === "EXAM_SECOND_SPECIALTY_FULL_PRICE")?.amount_at_risk).toBeNull();
  });
  it("khám RHM/YHCT lặp ở ngày sau lần đầu trong cùng ca", () => {
    const f = runExamFeeChecks([L("C", "K2", "Khám Răng hàm mặt", "2026-02-01"), L("C", "K2", "Khám Răng hàm mặt", "2026-02-03"), L("D", "K3", "Khám Nội", "2026-02-01"), L("D", "K3", "Khám Nội", "2026-02-03")]);
    expect(f.map((x) => `${x.case_ref}:${x.rule_code}:${x.order_date}`)).toEqual(["C:EXAM_REPEATED_SPECIALTY:2026-02-03"]);
    expect(f[0].amount_at_risk).toBeNull();
  });
});

describe("danh mục thuốc có ICD chỉ định/chống chỉ định (file Drive)", () => {
  const sheet = { name: "TÂN DƯỢC", rows: [
    ["DANH MỤC THUỐC TÂN DƯỢC SỬ DỤNG NĂM 2024 - 2025"],
    ["TT", "Mã (HSMT)", "Tên hoạt chất", "Tên thương mại", "Nồng độ, hàm lượng", "Dạng sử dụng", "ĐVT", "Giá trúng thầu", "Mã ICD chẩn đoán", "Mã ICD chống chỉ định", "Ghi chú"],
    ["1", "G2210072", "Diacerein", "Cytan", "50mg", "Uống", "Viên", "524", "M17.0 - M17.5, M17.9", "> 65t, K72, K77", "Thoái hóa khớp hông hoặc gối"],
    ["2", "", "Meloxicam", "Mebilax 15", "15mg", "Uống", "Viên", "390", "", "K74, I50, K25, K27,K28, J45, TE<18t", ""],
  ] };
  it("ICD: danh sách đánh số, 'hoặc', chú thích trong ngoặc và khoảng cùng nhóm không làm mất mã", () => {
    expect(parseIcdPatterns("1. E10.- đến E14.-\r\n2. Z34.- hoặc O26.9 (thai kỳ); O14.- đến O15.-")).toEqual(["E10~E14", "Z34", "O26.9", "O14~O15"]);
    expect(parseIcdPatterns("S02.4- / S02.6- đến S02.8- / J01.-")).toEqual(["S02.4", "S02.6", "S02.7", "S02.8", "J01"]);
    expect(parseIcdPatterns("(I46.- + R40.2) / [mã bệnh cần phẫu thuật]")).toEqual(["I46", "R40.2"]);
  });
  it("sheet 'Tên dịch vụ' + 'ICD-10 và logic kết hợp' (điều kiện thanh toán) được đọc", () => {
    const r = parseRuleWorkbook([{ name: "DK", rows: [["STT", "Tên dịch vụ", "Điều kiện thanh toán", "ICD-10 và logic kết hợp"], [1, "Đo đa ký hô hấp", "Chẩn đoán ngừng thở khi ngủ", "G47.3"], [2, "Thở máy hai phổi", "x", null]] }]);
    expect(r.rules.map((x) => `${x.item_name}:${x.icd_prefix}`)).toEqual(["Đo đa ký hô hấp:G47.3"]);
    expect(r.rules[0].basis).toBe("Chẩn đoán ngừng thở khi ngủ");
  });
  it("bảng thuốc theo mã BYT có số đăng ký/tuổi: không nhập vào resolver không có điều kiện", () => {
    const r = parseRuleWorkbook([{ name: "CCĐ", rows: [["ma_thuoc", "ten_thuoc", "so_dang_ky", "chong_chi_dinh_MA_BENH", "buoc_chi_dinh_MA_BENH", "gioi_tinh", "tuoi_min"], ["40.229", "OZANIER 500MG", "x", "G40;G40.1", null, null, "18"], ["40.138", "GAPENAGI 100", "y", null, "G41.0;G41.1", null, "17"]] }]);
    expect(r.rules).toEqual([]);
    expect(r.sheets).toEqual([{ name: "CCĐ", used: false, services: 0 }]);
  });
  it("ô mã chứa nhiều mã hoặc chú thích thì bỏ mã, khớp theo tên", () => {
    const r = parseRuleWorkbook([{ name: "S", rows: [["STT", "Tên DVKT", "Mã DVKT (nếu nguồn có)", "ICD-10 CHỈ ĐỊNH"], [1, "Ghi điện não đồ", "02.0145.1777, 01.0207.1777", "G40"], [2, "Điện tim", "01.0002.1778", "I10"], [3, "Phaco", "file TH mã", "H25"]] }]);
    expect(r.rules.map((x) => `${x.item_name}:${x.item_code}`)).toEqual(["Ghi điện não đồ:null", "Điện tim:01.0002.1778", "Phaco:null"]);
  });
  it("đọc thuốc theo tên thương mại, ICD chỉ định và chống chỉ định", () => {
    const { rules, sheets } = parseRuleWorkbook([sheet]);
    expect(sheets[0].used).toBe(true);
    const cytan = rules.filter((r) => r.item_name === "Cytan");
    expect(cytan.filter((r) => r.rule_type === "ALLOW").map((r) => r.icd_prefix).sort()).toEqual(["M17.0", "M17.1", "M17.2", "M17.3", "M17.4", "M17.5", "M17.9"]);
    expect(cytan.filter((r) => r.rule_type === "DENY").map((r) => r.icd_prefix).sort()).toEqual(["K72", "K77"]);
    expect(cytan[0].item_code).toBe("G2210072");
    expect(rules.filter((r) => r.item_name === "Mebilax 15" && r.rule_type === "DENY").map((r) => r.icd_prefix).sort()).toEqual(["I50", "J45", "K25", "K27", "K28", "K74"]);
  });
  it("khoảng ICD có dấu gạch cách khoảng trắng được hiểu là khoảng", () => {
    expect(parseIcdPatterns("C00.- - C97.-")).toEqual(["C00~C97"]);
  });
});

describe("QĐ 3556 cột H: trường mới/sửa đổi", () => {
  const hdr = ["MA_LK", "MA_DICH_VU", "MA_BENH_CHINH", "MA_BENH_KT", "MA_BENH_KHAC", "MA_LOAI_KCB", "MAHUYEN_CU_TRU"];
  const codes = (data: string[][]) => runXmlStandardChecks(parseXmlExtras([hdr, ...data], 0), { standard: "3556" }).map((x) => `${x.case_ref}:${x.rule_code}`);
  it("bắt độ dài, dấu phân cách, MA_BENH_KHAC trùng và mã huyện", () => {
    const f = codes([
      ["A", "X", "I10.123456", "E11,E78", "E11", "01;02;03;04", "123"],
      ["B", "X", "I10", "E11;E78", "J18", "01", ""],
    ]);
    expect(f).toEqual(expect.arrayContaining(["A:XML_FIELD_TOO_LONG", "A:XML_ICD_SEPARATOR", "A:XML_ICD_OTHER_OVERLAP", "A:XML_HUYEN_NOT_NULL"]));
    expect(f.filter((c) => c.startsWith("B:"))).toEqual([]);
  });
});

describe("Mặc định theo chuẩn 3176 (cổng đang chạy): không báo sai theo quy định 3556", () => {
  const hdr = ["MA_LK", "MA_DICH_VU", "MA_BENH_CHINH", "MA_BENH_KT", "MA_BENH_KHAC", "MA_GIUONG", "MAHUYEN_CU_TRU", "T_BNCCT", "T_BNCCT_LK"];
  const data = [["A", "X", "I10", "E11", "E11", "H001", "123", "5000000", "10000000"]];
  it("giường H001 và mã huyện hợp lệ ở 3176, nhưng bị cảnh báo ở 3556", () => {
    const old = runXmlStandardChecks(parseXmlExtras([hdr, ...data], 0), { basicSalary: 2_000_000 });
    expect(old).toEqual([]);
    const next = runXmlStandardChecks(parseXmlExtras([hdr, ...data], 0), { basicSalary: 2_000_000, standard: "3556" }).map((x) => x.rule_code);
    expect(next).toEqual(expect.arrayContaining(["XML_BED_CODE_FORMAT", "XML_HUYEN_NOT_NULL", "XML_ICD_OTHER_OVERLAP", "XML_COPAY_OVER_6TLCS"]));
  });
  it("chuẩn 3176 vẫn bắt mã giường sai và nhiều mã bệnh chính", () => {
    const f = runXmlStandardChecks(parseXmlExtras([hdr, ["B", "X", "I10;E11", "", "", "H.4.020", "", "", ""]], 0)).map((x) => x.rule_code);
    expect(f).toEqual(expect.arrayContaining(["XML_BED_CODE_FORMAT", "XML_ICD_MAIN_MULTIPLE"]));
  });
});

describe("QĐ 3276 mã đối tượng KCB", () => {
  const hdr = ["MA_LK", "MA_DICH_VU", "MA_DOITUONG_KCB", "T_BHTT"];
  const run = (data: (string | number)[][]) => runXmlStandardChecks(parseXmlExtras([hdr, ...data], 0), { standard: "3176" });
  it("bắt mã ngoài danh mục và mã tự đến không đúng tuyến", () => {
    const f = run([["A", "X", "9.9", 100000], ["B", "X", "1.13", 500000], ["C", "X", "1.1", 100000], ["D", "X", "7.2", 0]]);
    const codes = f.map((x) => `${x.case_ref}:${x.rule_code}`);
    expect(codes).toContain("A:XML_DOITUONG_KCB_INVALID");
    expect(codes).toContain("B:XML_DOITUONG_KCB_REDUCED_BENEFIT");
    // Không rõ ngày khám: từ 01/7/2026 quỹ vẫn trả 50% nên không gắn tiền.
    expect(f.find((x) => x.case_ref === "B")?.amount_at_risk).toBeNull();
    expect(codes.filter((c) => c.startsWith("C:") || c.startsWith("D:"))).toEqual([]);
  });
  it("tự đến không đúng tuyến: trước 01/7/2026 gắn T_BHTT; từ 01/7/2026 quỹ trả 50% nên không gắn tiền", () => {
    const h2 = ["MA_LK", "MA_DICH_VU", "MA_DOITUONG_KCB", "T_BHTT", "NGAY_VAO"];
    const f = runXmlStandardChecks(parseXmlExtras([h2, ["E", "X", "1.13", 400000, "202606150800"], ["F", "X", "1.13", 400000, "202607020800"]], 0), { standard: "3176" })
      .filter((x) => x.rule_code === "XML_DOITUONG_KCB_REDUCED_BENEFIT");
    expect(f.find((x) => x.case_ref === "E")?.amount_at_risk).toBe(400000);
    expect(f.find((x) => x.case_ref === "F")?.amount_at_risk).toBeNull();
  });
});

describe("CV 8216 cân đối chi phí và chuyển tuyến", () => {
  const hdr = ["MA_LK", "MA_DICH_VU", "MA_DOITUONG_KCB", "T_TONGCHI", "T_TONGCHI_BH", "T_BNTT", "PP_DIEU_TRI", "GIAY_CHUYEN_TUYEN", "MA_NOI_DI", "MA_NOI_DEN", "MA_LOAI_RV"];
  const run = (data: (string | number)[][]) => runXmlStandardChecks(parseXmlExtras([hdr, ...data], 0), { standard: "3176" }).map((x) => `${x.case_ref}:${x.rule_code}`);
  it("bắt từng loại và không báo ca hợp lệ", () => {
    const c = run([
      ["A", "X", "1.1", 1000, 800, 100, "PP", "", "", "", "1"],
      ["B", "X", "1.1", 1000, 800, 200, "", "", "", "", "1"],
      ["C", "X", "1.3", 1000, 800, 200, "PP", "", "79001", "", "1"],
      ["D", "X", "1.1", 1000, 800, 200, "PP", "", "", "", "2"],
      ["E", "X", "1.1", 1000, 800, 200, "PP", "", "", "79002", "1"],
      ["F", "X", "1.3", 1000, 800, 200, "PP", "GCT1", "79001", "79002", "2"],
    ]);
    expect(c).toContain("A:XML_TOTAL_BALANCE");
    expect(c).toContain("B:XML_PP_DIEU_TRI_BLANK");
    expect(c).toContain("C:XML_TRANSFER_IN_INCOMPLETE");
    expect(c).toContain("D:XML_TRANSFER_OUT_MISMATCH");
    expect(c).toContain("E:XML_TRANSFER_OUT_MISMATCH");
    expect(c.filter((x) => x.startsWith("F:"))).toEqual([]);
    expect(c.filter((x) => x.startsWith("B:XML_TOTAL"))).toEqual([]);
  });
});

describe("bệnh mạn tính ghi loại KCB 01", () => {
  const hdr = ["MA_LK", "MA_DICH_VU", "MA_BENH_CHINH", "MA_LOAI_KCB", "T_BHTT"];
  it("chỉ gắn từ lượt thứ 3 của cùng người bệnh, đúng ICD mạn tính và mã 01", () => {
    const ex = parseXmlExtras([hdr, ["A", "X", "I10", "01"], ["B", "X", "I10", "01"], ["C", "X", "I10", "01"], ["D", "X", "I10", "02"], ["E", "X", "J00", "01"], ["F", "X", "I10", "01"]], 0);
    const p = new Map([["a", "P1"], ["b", "P1"], ["c", "P1"], ["d", "P1"], ["e", "P1"], ["f", "P2"]]);
    expect(runChronicVisitTypeChecks(ex, p).map((x) => x.case_ref)).toEqual(["C"]);
  });
});

import { ALLOWED_STATUSES, statusLabelFor, statusSourceOf, validateStatusForSource } from "./bhyt-review";
import { importRouteSource } from "./bhyt-import-route-source";
describe("Rà soát chi phí BHYT: trạng thái theo nguồn của ca", () => {
  it("tự kiểm tra và BHXH gửi trước không có giải trình / xuất toán; ca chính thức đủ 5 trạng thái", () => {
    expect(statusSourceOf("SELF_CHECK")).toBe("self_audit");
    expect(statusSourceOf("PRE_NOTICE")).toBe("pre_notice");
    for (const k of ["QUARTERLY", "TOPIC", "INSPECTION", "OTHER", null, undefined]) expect(statusSourceOf(k)).toBe("official");
    expect(ALLOWED_STATUSES.self_audit).toEqual(["OPEN", "CORRECTED", "CLOSED"]);
    expect(ALLOWED_STATUSES.pre_notice).toEqual(["OPEN", "CORRECTED", "CLOSED"]);
    expect(ALLOWED_STATUSES.official).toHaveLength(5);
    expect(validateStatusForSource("self_audit", "REJECTED")).toMatch(/không áp dụng/);
    expect(validateStatusForSource("pre_notice", "EXPLAINED")).toMatch(/không áp dụng/);
    expect(validateStatusForSource("official", "REJECTED")).toBeNull();
  });
  it("nhãn theo nguồn", () => {
    expect(statusLabelFor("self_audit", "CORRECTED")).toBe("Đã sửa trên HIS (tránh được)");
    expect(statusLabelFor("self_audit", "CLOSED")).toBe("Bỏ qua (cảnh báo giả)");
    expect(statusLabelFor("pre_notice", "OPEN")).toBe("Đang rà soát");
    expect(statusLabelFor("official", "REJECTED")).toBe("Bị xuất toán");
  });
  it("API PATCH và bulk áp cùng giới hạn như giao diện", () => {
    expect(fs.readFileSync("src/app/api/bhyt-review/[id]/route.ts", "utf8")).toContain("validateStatusForSource(statusSourceOf(kind)");
    const bulk = fs.readFileSync("src/app/api/bhyt-review/bulk/route.ts", "utf8");
    expect(bulk).toContain("skipped_by_source"); expect(bulk).toContain("restricted.has(r.batch_id)");
    // Màn rà soát không còn hộp đổi trạng thái của quản lý (luồng xuất toán 18/12/2026): khoa chỉ trả lời theo nguồn của ca.
    expect(fs.readFileSync("src/components/bhyt-review-client.tsx", "utf8")).toContain('rowSource(respond.row) === "official"');
  });
});

describe("EXAM_VISIT_RATIO_SCALE — thang 100/30/10/0 theo lần khám (QĐ 3556)", () => {
  const ex = (n: number, ratio: number | null, extra: object = {}) => ({ case_ref: "C1", department: "K", icd: null, item_code: `K${n}`, item_name: "Khám nội", quantity: 1, unit_price: 100000, amount: 100000 * ((ratio ?? 100) / 100), order_date: `2026-01-0${n}`, pay_ratio: ratio, line_id: `L${n}`, ...extra });
  const run = (ls: object[]) => runExamFeeChecks(ls as never).filter((x) => x.rule_code === "EXAM_VISIT_RATIO_SCALE");
  it("lần 3–4 trả 100% → cảnh báo, tiền = amount×(1−30/ratio); lần 5 trên 10%, lần 6 trên 0%", () => {
    const f = run([ex(1, 100), ex(2, 30), ex(3, 100), ex(4, 30), ex(5, 30), ex(6, 10)]);
    expect(f.map((x) => x.item_code).sort()).toEqual(["K3", "K5", "K6"]);
    expect(f.find((x) => x.item_code === "K3")!.amount_at_risk).toBe(70000);
    expect(f.find((x) => x.item_code === "K5")!.amount_at_risk).toBe(Math.round(30000 * (1 - 10 / 30)));
    expect(f.find((x) => x.item_code === "K6")!.amount_at_risk).toBe(10000);
  });
  it("đúng thang thì không cảnh báo; ≤2 lần thì không xét", () => {
    expect(run([ex(1, 100), ex(2, 30), ex(3, 30), ex(4, 30), ex(5, 10), ex(6, 0)])).toHaveLength(0);
    expect(run([ex(1, 100), ex(2, 100)])).toHaveLength(0);
  });
  it("thiếu tỷ lệ hoặc thiếu thời điểm → không kết luận; thứ tự đầu vào không đổi kết quả", () => {
    expect(run([ex(1, 100), ex(2, 30), ex(3, null)])).toHaveLength(0);
    expect(run([ex(1, 100), ex(2, 30), ex(3, 100, { order_date: null })])).toHaveLength(0);
    const a = [ex(1, 100), ex(2, 30), ex(3, 100), ex(4, 100)];
    expect(run([...a].reverse()).map((x) => x.item_code).sort()).toEqual(run(a).map((x) => x.item_code).sort());
  });
  it("thiếu thành tiền → tiền null", () => {
    const f = run([ex(1, 100), ex(2, 30), ex(3, 100, { amount: null, unit_price: null })]);
    expect(f).toHaveLength(1); expect(f[0].amount_at_risk).toBeNull();
  });
});
describe("Biên khoảng ICD nạp từ file", () => {
  it("giữ phần thập phân ở hai đầu, kể cả mã con của đầu cuối", () => {
    const [pattern] = parseIcdPatterns("E10.5 đến E12.2");
    expect(pattern).toBe("E10.5~E12.2");
    expect(icdMatches("E105", pattern)).toBe(true);
    expect(icdMatches("E104", pattern)).toBe(false);
    expect(icdMatches("E10.5", "E105")).toBe(true);
    expect(["E10.4", "E10.5", "E11", "E12.21", "E12.3"].map(c => icdMatches(c, pattern))).toEqual([false, true, true, true, false]);
    expect(parseIcdPatterns("S02.61–S02.63")).toEqual(["S02.61~S02.63"]);
  });
  it("không mở rộng khoảng đảo chiều thành toàn bộ nhóm khi nạp Excel", () => {
    const r = parseRuleWorkbook([{ name: "DV", rows: [["Tên DVKT", "ICD chỉ định"], ["A", "S02.8-S02.6"]] }]);
    expect(r.invalidRangeAt).toBe("DV, dòng 2, cột 2");
    expect(r.rules).toEqual([]);
  });
});

it("tập nuốt từ XML cần đúng mã lượt, đơn vị và ngày thực hiện", () => {
  const rows = [["MA_LK", "MA_DICH_VU", "TEN_DICH_VU", "DON_VI_TINH", "SO_LUONG", "NGAY_VAO", "NGAY_TH_YL"],
    ["A", "X", "Tập nuốt", "Lần", "6", "202501011200", "202501021230"]];
  expect(parseReviewLines(rows).lines[0]).toMatchObject({ visit_id: "A", order_date: null, unit_name: "Lần", quantity: 6, exec_date: "2025-01-02", admit_date: "2025-01-01" });
  rows[0][0] = "MA_HSBA";
  expect(parseReviewLines(rows).lines[0].visit_id).toBeUndefined();
});
