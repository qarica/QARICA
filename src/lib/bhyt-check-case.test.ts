import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { parseReviewLines } from "./bhyt-review-engine";
import { CHECK_CASE_REF, checkCaseRows, fieldHints, groupFromTechnique, summarizeCheckCase, validateCheckCase, type CheckCaseInput } from "./bhyt-check-case";

const base: CheckCaseInput = { items: [{ kind: "DVKT", code: "23.0083.1523", name: "Định lượng HbA1c [Máu]" }], icd_main: "E11" };
const ev = (o: Partial<{ ran: boolean; applicable: number; evaluated: number; insufficient: number; reference_missing: number; skipped: number; reasons: string[] }>) => ({ ran: true, applicable: 0, evaluated: 0, insufficient: 0, reference_missing: 0, skipped: 0, failed: 0, passed: 0, reasons: [], ...o });

describe("Kiểm một ca: dựng dòng chi phí như file HIS", () => {
  it("chỉ cần DVKT/thuốc và ICD chính", () => {
    expect(validateCheckCase(base)).toBeNull();
    expect(validateCheckCase({ ...base, items: [] })).toContain("ít nhất một");
    expect(validateCheckCase({ ...base, icd_main: "" })).toContain("ICD chính");
    expect(validateCheckCase({ ...base, order_date: "30/12/2026" })).toContain("năm-tháng-ngày");
  });

  it("bộ đọc file của Rà soát hiểu đúng từng cột (mã, tên, ICD, ngày, tuổi, thuốc)", () => {
    const rows = checkCaseRows({ ...base, icd_other: "I10; N18.3", birth_date: "1950-01-01", gender: "2", visit_type: "02", department: "Khoa Xét nghiệm", kcb_object_code: "1.1", benefit_rate: 80,
      items: [{ kind: "DVKT", code: "23.0083.1523", name: "Định lượng HbA1c [Máu]", quantity: 1, unit_price: 105300 }, { kind: "THUOC", code: "40.455", name: "Albutein 25%", route: "Tiêm truyền", quantity: 2, drug_days: 5, pay_ratio: 70 }] }, "2026-12-30");
    const p = parseReviewLines(rows);
    expect(p.missing).toEqual([]);
    expect(p.lines).toHaveLength(2);
    const [dv, th] = p.lines;
    expect(dv.case_ref).toBe(CHECK_CASE_REF);
    expect(dv.item_code).toBe("23.0083.1523");
    expect(dv.item_name).toBe("Định lượng HbA1c [Máu]");
    expect(dv.icd).toContain("E11");
    expect(dv.icd).toContain("I10");
    expect(dv.order_date).toBe("2026-12-30");
    expect(dv.unit_price).toBe(105300);
    expect(dv.visit_type).toBe("02");
    expect(th.item_code).toBe("40.455");
    expect(th.item_name).toBe("Albutein 25%");
    expect(th.quantity).toBe(2);
    expect(th.route).toBe("Tiêm truyền");
    expect(th.drug_days).toBe(5);
    expect(th.pay_ratio).toBe(70);
    expect(th.group_code).toBe("4");
  });

  it("MA_NHOM của DVKT suy từ phân loại PTTT và chương, để quy tắc nhiều phẫu thuật cùng lần chạy được", () => {
    expect(groupFromTechnique("P1", "15.196")).toBe("8");
    expect(groupFromTechnique("TĐB", "10.445")).toBe("18");
    expect(groupFromTechnique(null, "23.83")).toBe("1");
    expect(groupFromTechnique(null, "18.151")).toBe("2");
    expect(groupFromTechnique(null, "21.14")).toBe("3");
    expect(groupFromTechnique(null, "10.445")).toBe("");
    const [a] = parseReviewLines(checkCaseRows({ ...base, items: [{ kind: "DVKT", code: "10.0445.0488", name: "Nạo vét hạch cổ", group_code: "8" }] }, "2026-12-30")).lines;
    expect(a.group_code).toBe("8");
  });

  it("ô bỏ trống để trống (quy tắc cần ô đó báo chưa kiểm được), không tự bịa", () => {
    const [l] = parseReviewLines(checkCaseRows(base, "2026-12-30")).lines;
    expect(l.birth_date ?? null).toBeNull();
    expect(l.card_no ?? null).toBeNull();
    expect(l.performing_staff ?? null).toBeNull();
    expect(l.quantity).toBe(1);
  });
});

describe("Kiểm một ca: tóm tắt kết quả theo quy tắc", () => {
  const catalog = [{ code: "A", label: "Quy tắc A", guide: "Làm A" }, { code: "B", label: "Quy tắc B", guide: "" }, { code: "C", label: "Quy tắc C", guide: "" }, { code: "D", label: "Quy tắc D", guide: "" }, { code: "E", label: "Quy tắc E", guide: "" }, { code: "OFF", label: "Đã tắt", guide: "" }];
  it("Không đạt / Đạt / Chưa kiểm được, bỏ quy tắc đã tắt và quy tắc không áp dụng", () => {
    const s = summarizeCheckCase({
      A: ev({ applicable: 1, evaluated: 1 }), B: ev({ applicable: 1, evaluated: 1 }), C: ev({ applicable: 1, insufficient: 1, reasons: ["Thiếu ngày sinh"] }),
      D: ev({ applicable: 1, reference_missing: 1, reasons: ["Chưa nạp danh mục"] }), E: ev({ applicable: 0 }), OFF: ev({ applicable: 1, evaluated: 1 }),
    }, [{ rule_code: "A", item_code: "X", description: "Sai A" }, { rule_code: "OFF", description: "không được tính" }], catalog, (c) => c !== "OFF");
    expect(s.verdict).toBe("FAIL");
    expect([s.fail, s.pass, s.unknown, s.disabled, s.not_applicable]).toEqual([1, 1, 2, 1, 1]);
    expect(s.rules[0]).toMatchObject({ code: "A", status: "FAIL", guide: "Làm A" });
    expect(s.rules.find((r) => r.code === "C")).toMatchObject({ status: "UNKNOWN", need: "INPUT", hint: ["Ngày sinh hoặc tuổi"] });
    expect(s.rules.find((r) => r.code === "D")).toMatchObject({ status: "UNKNOWN", need: "CATALOG" });
    expect(s.rules.some((r) => r.code === "OFF")).toBe(false);
  });
  it("không có sai nhưng còn quy tắc chưa kiểm được thì không kết luận Đạt", () => {
    expect(summarizeCheckCase({ C: ev({ applicable: 1, insufficient: 1, reasons: ["File thiếu cột PP_DIEU_TRI"] }) }, [], catalog, () => true)).toMatchObject({ verdict: "UNKNOWN_ONLY", rules: [{ need: "FILE" }] });
    expect(summarizeCheckCase({ B: ev({ applicable: 1, evaluated: 1 }) }, [], catalog, () => true).verdict).toBe("PASS");
  });
  it("chỉ đúng ô cần nhập thêm", () => {
    expect(fieldHints(["Thiếu ngày vào/ra hoặc số ngày điều trị"])).toEqual(["Ngày vào viện", "Ngày ra viện"]);
    expect(fieldHints(["Dòng thuốc ngoại trú thiếu số ngày dùng"])).toEqual(["Số ngày dùng thuốc"]);
    expect(fieldHints(["Thiếu MA_DOITUONG_KCB"])).toEqual(["Mã đối tượng KCB"]);
    expect(fieldHints(["File thiếu cột PP_DIEU_TRI"])).toEqual([]);
  });
});

describe("Kiểm một ca: dùng chung bộ máy với Rà soát, chỉ đọc, có trên màn Tra cứu", () => {
  const route = readFileSync("src/app/api/bhyt-review/check-case/route.ts", "utf8");
  const imp = readFileSync("src/app/api/bhyt-review/import/route.ts", "utf8");
  it("route và nạp file cùng gọi evaluateReviewRows; route chỉ cần quyền xem và không ghi gì", () => {
    expect(route).toContain('bhytApiContext("bhyt_review.view")');
    expect(route).toContain("evaluateReviewRows(ctx, rows");
    expect(imp).toContain("evaluateReviewRows(ctx, rows, param");
    expect(route).not.toMatch(/\.(insert|update|upsert|delete)\(|bhytAudit\(/);
    expect(route).toContain("!off.has(code)");
  });
  it("màn Tra cứu chỉ còn một màn Kiểm điều kiện thanh toán, bảng có STT", () => {
    const client = readFileSync("src/components/bhyt-review-client.tsx", "utf8");
    const panel = readFileSync("src/components/bhyt-check-case-panel.tsx", "utf8");
    expect(client).toContain('{tab === "lookup" ? <BhytCheckCasePanel departments={departments} initialTech={initialTech} /> : null}');
    expect(client).toContain("<BhytCheckCasePanel departments={departments} initialTech={initialTech} />");
    expect(panel).toContain("/api/bhyt-review/check-case?c=");
    expect((panel.match(/<th>STT<\/th>/g) ?? []).length).toBeGreaterThanOrEqual(2);
    expect(readFileSync("src/components/pay-sheet.tsx", "utf8")).toContain("<th>STT</th>");
    expect(panel).toMatch(/import type \{[^}]*\} from "@\/lib\/bhyt-check-case"/);
    expect(panel).not.toMatch(/from "@\/lib\/bhyt-(review-evaluate|rule-catalog|review-engine)"/);
  });
});
