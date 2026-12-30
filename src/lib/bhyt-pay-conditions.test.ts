import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { DVKT_PAY_ITEMS } from "./bhyt-dvkt-pay-conditions.generated";
import { DRUG_PAY_ITEMS } from "./bhyt-drug-pay-conditions.generated";
import { drugCatalogList, drugLookup, isStarDrug, matchDrugPayConditions, matchDvktPayConditions, searchDrugPayConditions, tt23Chapter } from "./bhyt-pay-conditions";
import { toDvktPayView } from "./bhyt-pay-conditions-meta";
import { paymentConditionRows } from "./bhyt-payment-condition-view";

const ids = (names: string[], code?: string) => matchDvktPayConditions(names, code).map((x) => `${x.dm}-${x.stt}`);

describe("dữ liệu Danh mục 1, 2 (17/VBHN-BYT)", () => {
  it("đủ mục còn hiệu lực, không có mục đã bãi bỏ", () => {
    const dm1 = DVKT_PAY_ITEMS.filter((x) => x.dm === 1).map((x) => x.stt);
    const dm2 = DVKT_PAY_ITEMS.filter((x) => x.dm === 2).map((x) => x.stt);
    expect(dm1).toHaveLength(13);
    expect(dm2).toHaveLength(105);
    // DM1 mục 6 bãi bỏ bởi TT 13/2020, mục 14 bởi TT 39/2024; DM2 mục 12, 37, 50, 56 bãi bỏ bởi TT 39/2024 (chú thích của VBHN).
    for (const s of [6, 14]) expect(dm1).not.toContain(s);
    for (const s of [12, 37, 50, 56]) expect(dm2).not.toContain(s);
  });
  it("mỗi mục có chữ điều kiện và đã đối chiếu bản gốc", () => {
    for (const it of DVKT_PAY_ITEMS) {
      expect(it.parts.length, `${it.dm}-${it.stt}`).toBeGreaterThan(0);
      expect(it.parts.every((p) => p.cond.length > 0 || (p.rate ?? "").length > 0)).toBe(true);
      expect(it.match, `${it.dm}-${it.stt}`).toBeGreaterThanOrEqual(0.6);
    }
  });
});

describe("ghép kỹ thuật vào Danh mục 1, 2", () => {
  it("chụp CLVT theo số dãy", () => {
    expect(ids(["Chụp CLVT hệ động mạch cảnh có tiêm thuốc cản quang (từ 1-32 dãy)"], "18.151")).toEqual(["1-3"]);
    expect(ids(["Chụp CLVT hệ động mạch cảnh có tiêm thuốc cản quang (từ 64-128 dãy)"], "18.167")).toEqual(["1-4"]);
    expect(ids(["Chụp cắt lớp vi tính động mạch vành, tim (từ 64-128 dãy)"], "18.207")).toEqual(["1-4", "2-53"]);
  });
  it("xét nghiệm có tên riêng", () => {
    expect(ids(["Định lượng HbA1c [máu]"], "23.83")).toEqual(["2-84"]);
    expect(ids(["Định lượng Pro-calcitonin [máu]"], "23.130")).toEqual(["1-12"]);
    expect(ids(["Định lượng BNP (B- Type Natriuretic Peptide) [máu]"], "23.28")).toEqual(["1-9"]);
    expect(ids(["Định lượng proBNP (NT-proBNP) [máu]"], "23.121")).toEqual(["2-83"]);
    expect(ids(["Định lượng CRP hs (C-Reactive Protein high sesitivity) [máu]"], "23.50")).toEqual(["1-11"]);
  });
  it("nhóm theo chương: phục hồi chức năng, giải phẫu bệnh, châm cứu", () => {
    expect(ids(["Điều trị bằng sóng ngắn"], "17.1")).toEqual(["2-18"]);
    expect(ids(["Nhuộm hóa mô miễn dịch cho mỗi một dấu ấn"], "25.61")).toEqual(["2-101"]);
    expect(ids(["Điện châm điều trị liệt nửa người"], "8.285")).toEqual(["2-45"]);
    expect(ids(["Châm tê phẫu thuật cắt u cuộn cảnh"], "8.40")).toEqual(["2-46"]);
    expect(ids(["Điện chẩm kích thích"], "14.272")).toEqual([]);
  });
  it("cộng hưởng từ khác chỉ khi không thuộc mục cộng hưởng từ riêng", () => {
    expect(ids(["Chụp cộng hưởng từ sọ não có tiêm chất tương phản (0.2-1.5T)"], "18.297")).toEqual(["2-65"]);
    expect(ids(["Chụp cộng hưởng từ động mạch vành (1.5T)"], "18.349")).toEqual(["2-64"]);
  });
  it("giải trình tự gene thuộc Danh mục 3 không lấy điều kiện chung của Danh mục 2", () => {
    expect(ids(["HPV genotype giải trình tự gene"], "24.242")).toEqual([]);
    expect(ids(["Xét nghiệm giải trình tự gen"], "25.86")).toEqual(["2-75", "2-101"]);
  });
  it("kỹ thuật không thuộc danh mục nào thì rỗng", () => {
    expect(ids(["Điện tim thường"], "2.85")).toEqual([]);
    expect(ids([""], "")).toEqual([]);
  });
  it("chương lấy từ mã PL1", () => {
    expect(tt23Chapter("1.133")).toBe("01");
    expect(tt23Chapter("18.151")).toBe("18");
    expect(tt23Chapter(null)).toBe("");
  });
  it("bản gửi xuống trình duyệt bỏ trường nội bộ", () => {
    const v = toDvktPayView(matchDvktPayConditions(["Định lượng HbA1c [máu]"], "23.83"));
    expect(Object.keys(v[0]).sort()).toEqual(["dm", "doc", "name", "parts", "stt"]);
  });
});

describe("dữ liệu ghi chú thuốc (TT 20/2022, thuốc YHCT)", () => {
  it("đủ dòng, đã sửa các dòng ghép sai theo bản gốc", () => {
    expect(DRUG_PAY_ITEMS.filter((d) => d.list === "TT20").length).toBe(211);
    expect(DRUG_PAY_ITEMS.filter((d) => d.list === "YDCT").length).toBe(19);
    for (const s of [940, 941, 942, 943]) {
      const d = DRUG_PAY_ITEMS.find((x) => x.list === "TT20" && x.stt === s)!;
      expect(d.note).toMatch(/^Quỹ bảo hiểm y tế thanh toán 50% trong các trường hợp:/);
      expect(d.note).toContain("Sau phẫu thuật thần kinh sọ não.");
    }
    const gal = DRUG_PAY_ITEMS.filter((x) => x.stt === 945);
    expect(gal.map((g) => g.route)).toEqual(["Uống", "Tiêm"]);
    expect(gal[0].note).toContain("Alzheimer");
    expect(gal[1].note).toContain("Giải độc Atropin");
    expect(DRUG_PAY_ITEMS.find((x) => x.stt === 553)!.route).toBe("Tiêm");
  });
  it("mọi dòng có ghi chú, không có dòng bắt đầu bằng gạch đầu dòng lẻ", () => {
    for (const d of DRUG_PAY_ITEMS) { expect(d.note.length).toBeGreaterThan(10); expect(d.note.startsWith("-")).toBe(false); }
  });
});

describe("ghép thuốc vào ghi chú điều kiện thanh toán", () => {
  const stt = (a: string, r?: string) => matchDrugPayConditions(a, r).map((x) => `${x.list}#${x.stt}`);
  it("theo hoạt chất và đường dùng", () => {
    expect(stt("Albumin", "Tiêm truyền")).toEqual(["TT20#463"]);
    expect(stt("Glucosamin", "Uống")).toEqual(["TT20#80"]);
    expect(stt("Imipenem + cilastatin*", "Tiêm")).toEqual(["TT20#203"]);
    expect(stt("Peptid (Cerebrolysin concentrate)", "Tiêm")).toEqual(["TT20#940"]);
    expect(stt("Galantamin", "Tiêm")).toEqual(["TT20#945"]);
    expect(matchDrugPayConditions("Galantamin", "Tiêm")[0].note).toContain("Giải độc Atropin");
    expect(stt("Lá thường xuân", "Uống")).toEqual(["YDCT#151"]);
  });
  it("khác đường dùng thì vẫn trả kèm lời nhắc", () => {
    const h = matchDrugPayConditions("Fentanyl", "Tiêm");
    expect(h.map((x) => x.stt)).toEqual([40]);
    expect(h[0].route_note).toContain("Dán ngoài da");
  });
  it("không ghép nhầm thuốc phối hợp hay thuốc không có ghi chú", () => {
    expect(stt("Amlodipin", "Uống")).toEqual([]);
    expect(stt("Acid amin*", "Tiêm truyền")).toEqual([]);
    expect(stt("Pregabalin", "Uống")).toEqual([]);
  });
  it("thuốc dấu (*)", () => {
    expect(isStarDrug("Ertapenem*")).toBe(true);
    expect(isStarDrug("Fosfomycin *")).toBe(true);
    expect(isStarDrug("Acid amin + glucose + lipid (*)")).toBe(true);
    expect(isStarDrug("Albumin")).toBe(false);
  });
  it("tìm thẳng trong danh mục ghi chú", () => {
    expect(searchDrugPayConditions("albumin").map((x) => x.stt)).toContain(463);
    expect(searchDrugPayConditions("ab")).toEqual([]);
  });
  it("gộp danh mục thuốc của cơ sở theo hoạt chất, lọc theo tên thuốc", () => {
    const rows = [
      { code: "40.463", name: "Albumin", attrs: { variants: [{ name: "Human Albumin", his_name: "Albumin 20% 50ml", route: "Tiêm truyền", active_ingredient: "Albumin", bhyt_code: "40.463" }] } },
      { code: "ALB01", name: "Albumin 20%", attrs: { variants: [{ name: "Albutein", his_name: "Albutein 25%", route: "Tiêm truyền", active_ingredient: "Albumin", bhyt_code: "40.463" }] } },
      { code: "40.491", name: "Amlodipin", attrs: { variants: [{ name: "Amlor", route: "Uống", active_ingredient: "Amlodipin" }] } },
    ];
    const r = drugLookup(rows, "albu");
    expect(r).toHaveLength(1);
    expect(r[0].brands).toEqual(["Human Albumin", "Albutein"]);
    expect(r[0].routes[0].hits.map((h) => h.stt)).toEqual([463]);
    expect(drugLookup(rows, "amlor")[0].routes[0].hits).toEqual([]);
    expect(drugLookup(rows, "zz")).toEqual([]);
    const all = drugCatalogList(rows);
    expect(all.map((d) => d.active)).toEqual(["Albumin", "Amlodipin"]);
    expect(all[0].routes[0].hits.length).toBe(1);
  });
});

describe("bảng 5 điều kiện và màn hình", () => {
  const base = { code: "23.83", name: "Định lượng HbA1c [máu]", group_name: null, price_bhyt: 101000, approved: ["Khoa Xét nghiệm"], proposed: [] };
  it("điều kiện 1 nêu mục Danh mục 1, 2 khi có, ghi rõ khi không có", () => {
    expect(paymentConditionRows({ ...base, pay_conditions: [{ dm: 2, stt: 84, name: "Định lượng HbA1c" }] })[0].detail).toContain("Danh mục 2 mục 84");
    expect(paymentConditionRows({ ...base, pay_conditions: [] })[0].detail).toContain("Không thuộc Danh mục 1, 2, 3");
  });
  it("Danh mục kỹ thuật, Tra cứu TT23 và Tra cứu nhanh đều hiện điều kiện", () => {
    expect(readFileSync("src/components/technique-catalog-client.tsx", "utf8")).toContain("pay_conditions: it.pay_conditions, icd_allow: it.icd?.allow");
    // Từ phiếu ở Danh mục kỹ thuật mở thẳng Tra cứu với kỹ thuật đã điền sẵn.
    expect(readFileSync("src/components/technique-catalog-client.tsx", "utf8")).toContain("/bhyt-review?tab=lookup&tech=${encodeURIComponent(it.code)}");
    expect(readFileSync("src/components/bhyt-check-case-panel.tsx", "utf8")).toContain("String(x.code).toLowerCase() === initialTech.toLowerCase()");
    expect(readFileSync("src/components/technique-tt23-lookup-client.tsx", "utf8")).toContain("<DvktPayDisclosure items={r.pay_conditions} />");
    const panel = readFileSync("src/components/bhyt-check-case-panel.tsx", "utf8");
    expect(panel).toContain("techToSheet(r.tech, r.code)");
    expect(panel).toContain("drugToSheet(r.drug, r.route, r.name ?? undefined)");
    expect(panel).toContain("buildPaySheet(item)");
    const sheet = readFileSync("src/components/pay-sheet.tsx", "utf8");
    expect(sheet).toContain("<DvktPayDetail items={c.dvktPay} />");
    expect(sheet).toContain("<DrugPayDetail hits={c.drugHits} star={c.star} />");
    for (const f of ["src/app/api/technique-catalog/route.ts", "src/app/api/technique-catalog/tt23/route.ts", "src/app/api/bhyt-review/lookup/route.ts"]) expect(readFileSync(f, "utf8")).toContain("matchDvktPayConditions");
  });
  it("Tra cứu chỉ còn một màn: không còn Tra cứu nhanh, tab Danh mục thuốc hay nút chọn kiểu tra cứu", () => {
    const ui = readFileSync("src/components/bhyt-review-client.tsx", "utf8");
    expect(ui).not.toContain('setTab("drugs")');
    expect(ui).not.toContain("BhytLookupPanel");
    expect(ui).not.toContain("bhyt-lookup-mode");
    expect(ui).toContain('{tab === "lookup" ? <BhytCheckCasePanel departments={departments} initialTech={initialTech} /> : null}');
    expect(readFileSync("src/app/api/bhyt-review/lookup/route.ts", "utf8")).toContain("attachDrugIcd");
  });
  it("trang không nạp bảng dữ liệu lớn vào trình duyệt", () => {
    for (const f of ["src/components/pay-conditions.tsx", "src/components/pay-sheet.tsx", "src/lib/bhyt-pay-sheet.ts", "src/components/bhyt-check-case-panel.tsx", "src/components/bhyt-gaps-panel.tsx", "src/components/technique-catalog-client.tsx", "src/components/technique-tt23-lookup-client.tsx"]) {
      const src = readFileSync(f, "utf8");
      expect(src).not.toMatch(/from "@\/lib\/bhyt-pay-conditions"/);
      expect(src).not.toMatch(/^import \{[^}]*\} from "@\/lib\/bhyt-(dvkt|drug)-pay-conditions\.generated"/m);
    }
  });
});
