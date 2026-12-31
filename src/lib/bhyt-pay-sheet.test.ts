import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { buildPaySheet, codeKey, icdMatch, ruleGroup, techToSheet, drugToSheet, vtytToSheet, type SheetCase } from "./bhyt-pay-sheet";

const cement = { kind: "DVKT" as const, code: "10.1084.0568", name: "Bơm xi măng cột sống qua da", approved: ["Chấn thương chỉnh hình"], price_bhyt: 3_000_000, pay_conditions: [],
  companions: [{ code: "N07.03.040", name: "Xi măng Spinefix", price_bh: 4_500_000, status: "ACTIVE" as const, valid_to: "2027-06-30", payment_rule: null }] };
const kase = (over: Partial<SheetCase> = {}): SheetCase => ({ icds: ["M80.0"], department: "Chấn thương chỉnh hình", itemCodes: ["10.1084.0568"], findings: [], ...over });

describe("Phiếu điều kiện thanh toán chung", () => {
  it("khớp ICD theo tiền tố và khoảng; khóa mã bỏ dấu chấm và đuôi _GT", () => {
    expect(icdMatch("C02.1", "C00~C14")).toBe(true);
    expect(icdMatch("M800", "M80")).toBe(true);
    expect(icdMatch("K35", "C00~C14")).toBe(false);
    expect(codeKey("10.1084.0568_GT")).toBe(codeKey("1010840568"));
  });

  it("kỹ thuật chưa có quy tắc ICD: báo Chưa có căn cứ, có nút thêm quy tắc, không im lặng cho Đủ", () => {
    const s = buildPaySheet(cement, kase());
    const icd = s.checks.find((c) => c.group === "ICD")!;
    expect(icd.status).toBe("NO_BASIS");
    expect(icd.addRule).toEqual({ code: "10.1084.0568", name: "Bơm xi măng cột sống qua da" });
    expect(s.verdict).toBe("UNKNOWN");
    expect(s.headline).toContain("chỉ định theo ICD");
  });

  it("có quy tắc ICD: sai chẩn đoán thì Thiếu và gợi ý ICD được chấp nhận cùng hướng xử lý", () => {
    const t = { ...cement, icd_allow: [{ icd: "M80", note: null }, { icd: "C79.5", note: null }] };
    const bad = buildPaySheet(t, kase({ icds: ["S32.0"] }));
    const icd = bad.checks.find((c) => c.group === "ICD")!;
    expect(bad.verdict).toBe("FAIL");
    expect(icd.status).toBe("FAIL");
    expect(icd.action).toContain("M80");
    expect(icd.action).toContain("không đề nghị quỹ BHYT thanh toán");
    expect(buildPaySheet(t, kase()).checks.find((c) => c.group === "ICD")!.status).toBe("PASS");
    expect(buildPaySheet(t).checks.find((c) => c.group === "ICD")!.status).toBe("INFO");
  });

  it("vật tư thanh toán riêng đi kèm hiện trên phiếu kỹ thuật", () => {
    const comp = buildPaySheet(cement).checks.find((c) => c.group === "COMPANION")!;
    expect(comp.companions?.[0].name).toBe("Xi măng Spinefix");
  });

  it("VTYT thanh toán riêng không có kỹ thuật đi kèm trong ca thì Không đạt", () => {
    const v = vtytToSheet({ code: "N07.03.040", name: "Xi măng Spinefix", brand_codes: null, supplier: null, unit: null, price: null, price_bh: 4_500_000, pay_ratio: null, valid_from: "2026-07-01", valid_to: "2027-06-30", status: "ACTIVE",
      tender_decision: null, tender_package: null, payment_rule: null, payment_cap: null, payment_cap_unit: null, facility_code: null, dvkt_codes: ["10.1084.0568"], dvkt_count: 1, ma_hieu_lines: [] });
    expect(buildPaySheet(v, kase({ itemCodes: ["N07.03.040"] })).checks.find((c) => c.group === "COMPANION")!.status).toBe("FAIL");
    expect(buildPaySheet(v, kase({ itemCodes: ["N07.03.040", "1010840568"] })).checks.find((c) => c.group === "COMPANION")!.status).toBe("PASS");
  });

  it("kết quả quy tắc rà soát của dòng được xếp vào đúng nhóm trên phiếu", () => {
    expect(ruleGroup("ICD_MISMATCH")).toBe("ICD");
    expect(ruleGroup("TECHNIQUE_NOT_APPROVED")).toBe("APPROVAL");
    expect(ruleGroup("PTTT_MULTI_PROCEDURE_RATIO")).toBe("COMPANION");
    const s = buildPaySheet(cement, kase({ findings: [{ rule_code: "PTTT_MULTI_PROCEDURE_RATIO", label: "Nhiều phẫu thuật", description: "Tỷ lệ 100%", guide: "Áp 50%" }] }));
    expect(s.verdict).toBe("FAIL");
    expect(s.checks.some((c) => c.group === "COMPANION" && c.status === "FAIL" && c.action === "Áp 50%")).toBe(true);
  });

  it("thuốc dấu (*) yêu cầu biên bản hội chẩn; chưa có mẫu ICD thì Chưa có căn cứ", () => {
    const d = drugToSheet({ code: "40.1", active: "Meropenem", brands: [], routes: [{ route: "Tiêm", hits: [] }], star: true, icd_allow: [], icd_deny: [] });
    const s = buildPaySheet(d);
    expect(s.checks.find((c) => c.group === "DOC")!.action).toContain("hội chẩn");
    expect(s.checks.find((c) => c.group === "ICD")!.status).toBe("NO_BASIS");
    expect(techToSheet({ code: "x", name: "y", approved: [], proposed: [], price_bhyt: null }).kind).toBe("DVKT");
  });

  it("phiếu điều kiện đầy đủ chỉ ở Tra cứu; Danh mục kỹ thuật giữ như cũ", () => {
    expect(readFileSync("src/components/bhyt-check-case-panel.tsx", "utf8")).toContain("<PaySheetCard");
    expect(readFileSync("src/components/technique-catalog-client.tsx", "utf8")).not.toContain("<PaySheetCard");
    expect(readFileSync("src/components/bhyt-review-client.tsx", "utf8")).toContain("<BhytGapsPanel");
    expect(readFileSync("src/components/bhyt-review-client.tsx", "utf8")).toContain("addEventListener(ADD_ICD_RULE_EVENT");
  });
});

describe("căn cứ điều kiện riêng của thuốc", () => {
  const note = (list: "TT20" | "YDCT") => ({ list, stt: 53, name: "x", route: "Uống", note: "Quỹ BHYT thanh toán trong giới hạn chỉ định điều trị thoái hóa khớp hông và khớp gối.", caveat: "", match: 1 });
  it("thuốc YHCT ghi căn cứ TT 05/2015, không ghi TT 20/2022", () => {
    const doc = buildPaySheet({ kind: "THUOC", code: "05C.53", name: "Piascledine", hits: [note("YDCT") as any] }).checks.find((c) => c.group === "DOC")!;
    expect(doc.source).toContain("TT 05/2015");
    expect(doc.source).not.toContain("TT 20/2022");
    expect(buildPaySheet({ kind: "THUOC", code: "05C.99", name: "Thuốc YHCT không ghi chú" }).checks.find((c) => c.group === "DOC")!.source).toBe("TT 05/2015/TT-BYT");
  });
  it("thuốc hóa dược vẫn ghi TT 20/2022", () => {
    const doc = buildPaySheet({ kind: "THUOC", code: "40.69", name: "Hornol", hits: [note("TT20") as any] }).checks.find((c) => c.group === "DOC")!;
    expect(doc.source).toContain("TT 20/2022");
  });
});
