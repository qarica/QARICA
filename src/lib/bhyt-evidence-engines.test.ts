import { describe, expect, it } from "vitest";
import { EvidenceRecorder, validateEvidence, type RuleEvidence } from "./bhyt-rule-evidence";
import { parseLimitLines, runChecks, type ReviewLine, type ResolverContext } from "./bhyt-review-engine";
import { runExamFeeChecks } from "./bhyt-exam-fee-rules";
import { runAdminChecks } from "./bhyt-admin-rules";
import { runPtttCdhaChecks } from "./bhyt-pttt-cdha-rules";
import { runInpatientChecks } from "./bhyt-inpatient-rules";
import { runDataQualityChecks } from "./bhyt-data-quality";
import { runReferenceChecks } from "./bhyt-reference-rules";
import { runVtytTenderChecks, runDvktSuffixChecks, runEquipDeadlineChecks } from "./bhyt-vtyt-tender-rules";
import { runXmlStandardChecks, runChronicVisitTypeChecks } from "./bhyt-xml-standard";
import { runSharedBedChecks, runBedDailyTurnoverChecks } from "./bhyt-shared-bed";
import { runIntervalChecks } from "./bhyt-interval-rules";
import { runDvktChecks } from "./bhyt-dvkt-rules";
import { runNoticeChecks } from "./bhyt-notice-rules";
import { runTopicCandidateChecks } from "./bhyt-topic-candidate-rules";
import { isBed } from "./bhyt-inpatient-rules";
import { signEvidencePart, verifyAndMergeParts } from "./bhyt-evidence-token";
import { compactEvidence } from "./bhyt-rule-evidence";
import { buildRuleCatalog } from "./bhyt-rule-catalog";
import { runStaffRegistrationChecks } from "./bhyt-staff-registration";
import { runLabDrugChecks } from "./bhyt-lab-drug-rules";
import { buildRunReport } from "./bhyt-run-report";
import { runStaffScopeChecksDetailed } from "./bhyt-staff-scope";
import { runBedDailyTurnoverChecks as turnover } from "./bhyt-shared-bed";

let n = 0;
const L = (name: string, o: Partial<ReviewLine> = {}): ReviewLine => ({ case_ref: "LK1", patient_code: "BN1", department: "Khoa A", icd: null, item_code: `C${++n}`, item_name: name, quantity: 1, unit_price: 100, amount: 100, order_date: "2026-03-01", ...o } as ReviewLine);
const ctx = (o: Partial<ResolverContext> = {}): ResolverContext => ({ priceCeiling: new Map(), icdRules: new Map(), approvedDepartments: new Map(), ...o });
const fin = (r: EvidenceRecorder, f: { rule_code: string }[] = []) => r.finalize(f as never);

describe("bằng chứng ghi tại điểm chạy của từng engine (không suy từ số dòng)", () => {
  it("công khám: thiếu ngày → insufficient; thiếu cột tỷ lệ thanh toán → insufficient", () => {
    const r = new EvidenceRecorder();
    runExamFeeChecks([L("Khám Tai mũi họng", { order_date: null })], r);
    const e = fin(r);
    expect(e.EXAM_WITH_ENT_ENDOSCOPY).toMatchObject({ applicable: 1, insufficient: 1, evaluated: 0 });
    expect(e.EXAM_SECOND_SPECIALTY_FULL_PRICE).toMatchObject({ applicable: 1, insufficient: 1 });
    expect(e.EXAM_REPEATED_SPECIALTY.applicable).toBe(0);
  });
  it("hành chính: giờ thực hiện thiếu mã người bệnh → insufficient; mã SARS chung → evaluated", () => {
    const r = new EvidenceRecorder();
    runAdminChecks([L("Chụp X-quang", { performing_staff: "BS1", order_at: "2026-03-01T08:00", patient_code: null } as never), L("Xét nghiệm SARS-CoV-2", { item_code: "24.0108.1720" })], r);
    const e = fin(r);
    expect(e.ADMIN_STAFF_SAME_TIME_MULTI_PATIENT).toMatchObject({ applicable: 1, insufficient: 1, evaluated: 0 });
    expect(e.ADMIN_SARS_COV2_UNNAMED.evaluated).toBe(1);
  });
  it("nội trú: không có ngày vào/ra → BED_STATISTICAL_EXCESS insufficient; chưa cấu hình giường → BED_OVER_CAPACITY reference_missing", () => {
    const r = new EvidenceRecorder();
    runInpatientChecks([L("Ngày giường nội khoa", { group_code: "15", bed_code: "H.1.001" } as never)], {}, r);
    const e = fin(r);
    expect(e.BED_STATISTICAL_EXCESS).toMatchObject({ insufficient: 1, evaluated: 0 });
    expect(e.BED_OVER_CAPACITY.reference_missing).toBeGreaterThan(0);
    expect(e.BED_OVER_CAPACITY.evaluated).toBe(0);
  });
  it("chất lượng dữ liệu: thiếu giới tính → insufficient, có → evaluated", () => {
    const r = new EvidenceRecorder();
    runDataQualityChecks([L("Khám", { gender: null } as never), L("Khám", { gender: "1" } as never)], {}, r);
    expect(fin(r).DQ_INVALID_GENDER).toMatchObject({ applicable: 2, insufficient: 1, evaluated: 1 });
  });
  it("tham chiếu: chưa nạp danh mục thuốc → reference_missing (không PASS)", () => {
    const r = new EvidenceRecorder();
    runReferenceChecks([L("Paracetamol", { group_code: "4" } as never)], { items: [] }, r);
    expect(fin(r).REF_DRUG_NOT_IN_CATALOG).toMatchObject({ reference_missing: 1, evaluated: 0 });
  });
  it("lõi: chưa nạp quy tắc ICD/giới hạn/loại trừ → reference_missing theo số dòng; trùng lặp thiếu ngày → insufficient", () => {
    const r = new EvidenceRecorder();
    runChecks([L("Siêu âm", { order_date: null }), L("Siêu âm")], ctx(), r);
    const e = fin(r);
    expect(e.ICD_MISMATCH.reference_missing).toBe(2);
    expect(e.NOT_CONCURRENT.reference_missing).toBe(2);
    expect(e.LIMIT_EXCEEDED.reference_missing).toBe(2);
    expect(e.PRICE_ABOVE_NQ.reference_missing).toBe(2);
    expect(e.DUPLICATE_ITEM).toMatchObject({ applicable: 2, insufficient: 1, evaluated: 1 });
  });
  it("giường nằm ghép: thiếu mã người bệnh → insufficient; đủ → evaluated", () => {
    const r = new EvidenceRecorder();
    const bed = (o: object) => L("Ngày giường", { bed_code: "H.1.001", department: "K", order_at: "2026-03-01T08:00", result_at: "2026-03-02T08:00", group_code: "15", ...o } as never);
    runSharedBedChecks([bed({ patient_code: null }), bed({ patient_code: "P1" })], isBed, undefined, r);
    runBedDailyTurnoverChecks([bed({ patient_code: null })], isBed, undefined, r);
    const e = fin(r);
    expect(e.BED_SHARED_UNDERPAID_RATIO).toMatchObject({ applicable: 2, insufficient: 1, evaluated: 1 });
    expect(e.BED_DAILY_TURNOVER_OVER_6.insufficient).toBe(1);
  });
  it("khoảng cách chuyên đề: dòng thiếu ngày → insufficient", () => {
    const r = new EvidenceRecorder();
    runIntervalChecks([L("x", { item_code: "K1", order_date: null }), L("x", { item_code: "K1" })], [{ code: "T1", name: "T", cost_codes: ["K1"], min_interval_days: 30 }], r);
    expect(Object.values(fin(r)).find((x) => x.applicable === 2)).toMatchObject({ insufficient: 1, evaluated: 1 });
  });
  it("XML: file thiếu cột → insufficient; thiếu lương cơ sở (chuẩn 3556) → reference_missing", () => {
    const r = new EvidenceRecorder();
    runXmlStandardChecks([{ case_ref: "LK1", department: null, item_code: "XML1", order_date: null } as never], { standard: "3556" }, r);
    runChronicVisitTypeChecks([], new Map(), r);
    const e = fin(r);
    expect(e.XML_TOTAL_BALANCE.insufficient).toBe(1);
    expect(e.XML_COPAY_OVER_6TLCS.reference_missing).toBe(1);
  });
  it("thầu VTYT: chưa nạp danh mục → reference_missing cho dòng VTYT", () => {
    const r = new EvidenceRecorder();
    runVtytTenderChecks([L("Chỉ khâu", { group_code: "10" } as never)], [], r);
    runDvktSuffixChecks([], r); runEquipDeadlineChecks([], [], r);
    expect(fin(r).VTYT_OVER_DON_GIA_BH.reference_missing).toBe(1);
  });

  it("mọi bản ghi bằng chứng của tất cả engine thỏa bất biến; không engine nào tự ghi PASS khi không có đối tượng", () => {
    const r = new EvidenceRecorder();
    const lines = [L("Khám"), L("Siêu âm ổ bụng"), L("Ngày giường", { group_code: "15", bed_code: "H.1.001", order_at: "2026-03-01T08:00", result_at: "2026-03-02T08:00" } as never), L("Colistin 1MIU", { birth_date: null } as never)];
    runChecks(lines, ctx(), r); runExamFeeChecks(lines, r); runAdminChecks(lines, r); runPtttCdhaChecks(lines, r); runInpatientChecks(lines, {}, r); runDataQualityChecks(lines, {}, r);
    runReferenceChecks(lines, { items: [] }, r); runVtytTenderChecks(lines, [], r); runXmlStandardChecks([], {}, r); runSharedBedChecks(lines, isBed, undefined, r); runIntervalChecks(lines, [], r);
    runDvktChecks(lines, r); runNoticeChecks(lines, r); runTopicCandidateChecks(lines, [], r);
    const all = fin(r);
    expect(Object.keys(all).length).toBeGreaterThan(150);
    for (const [c, e] of Object.entries(all)) expect(validateEvidence(e as RuleEvidence), c).toBeNull();
  });
});

describe("đối tượng vi phạm đếm theo định danh duy nhất, bộ đếm mâu thuẫn bị từ chối", () => {
  it("nhiều phát hiện trên cùng một dòng = 1 đối tượng failed", () => {
    const r = new EvidenceRecorder(); r.ok("R_ONE", 3);
    const e = r.finalize([{ rule_code: "R_ONE", line_id: "L1" }, { rule_code: "R_ONE", line_id: "L1" }, { rule_code: "R_ONE", line_id: "L2" }]).R_ONE;
    expect(e).toMatchObject({ failed: 2, passed: 1, evaluated: 3 });
  });
  it("failed vượt evaluated KHÔNG bị cắt: bằng chứng mâu thuẫn, có lý do và bị validateEvidence từ chối", () => {
    const r = new EvidenceRecorder(); r.ok("R_TWO", 1);
    const e = r.finalize([{ rule_code: "R_TWO", line_id: "A" }, { rule_code: "R_TWO", line_id: "B" }]).R_TWO;
    expect(e.failed).toBe(2); expect(e.evaluated).toBe(1);
    expect(validateEvidence(e)).not.toBeNull();
    expect(e.reasons.join(" ")).toContain("MÂU THUẪN");
  });
  it("validateEvidence từ chối bộ đếm mâu thuẫn", () => {
    const ok: RuleEvidence = { ran: true, applicable: 3, evaluated: 2, insufficient: 1, reference_missing: 0, skipped: 0, failed: 1, passed: 1, reasons: [] };
    expect(validateEvidence(ok)).toBeNull();
    expect(validateEvidence({ ...ok, applicable: 5 })).toMatch(/applicable/);
    expect(validateEvidence({ ...ok, passed: 2 })).toMatch(/failed \+ passed/);
    expect(validateEvidence({ ...ok, ran: false })).toMatch(/ran=false/);
    expect(validateEvidence({ ...ok, evaluated: -1 })).not.toBeNull();
  });
});

describe("bằng chứng do máy chủ ký — trình duyệt không tự khai được", () => {
  const SECRET = "test-secret-key";
  const ev = (o: Partial<RuleEvidence> = {}): Record<string, RuleEvidence> => ({ RULE_ONE: { ran: true, applicable: 2, evaluated: 2, insufficient: 0, reference_missing: 0, skipped: 0, failed: 0, passed: 2, reasons: [], ...o } });
  const part = (k: number, t: number, o: { org?: string; e?: Record<string, RuleEvidence>; by?: Record<string, number>; s?: "local" | "cross"; c?: string } = {}) => {
    const e = compactEvidence(o.e ?? ev()); const by = o.by ?? { RULE_ONE: 0 };
    const t0 = signEvidencePart(SECRET, { org: o.org ?? "org1", meta: { s: o.s ?? "local", k, t, l: 10, c: o.c ?? "cfg" }, by_rule: by, e });
    return { meta: t0.meta, sig: t0.sig, by_rule: by, e };
  };
  it("phần hợp lệ được cộng gộp; đủ phần cục bộ → localComplete", () => {
    const v = verifyAndMergeParts(SECRET, "org1", [part(0, 2), part(1, 2)]);
    expect(v.rejected).toBe(0); expect(v.localComplete).toBe(true);
    expect(v.evidence.RULE_ONE).toMatchObject({ applicable: 4, evaluated: 4, passed: 4 });
  });
  it("sửa bộ đếm/by_rule sau khi ký → bị loại (không thể tự nâng PASS)", () => {
    const p = part(0, 1); (p.e as Record<string, number[]>).RULE_ONE[2] = 99; (p.e as Record<string, number[]>).RULE_ONE[1] = 99; (p.e as Record<string, number[]>).RULE_ONE[7] = 99;
    const v = verifyAndMergeParts(SECRET, "org1", [p]);
    expect(v.rejected).toBe(1); expect(v.evidence.RULE_ONE).toBeUndefined();
    const q = part(0, 1); q.by_rule = { RULE_ONE: 5 };
    expect(verifyAndMergeParts(SECRET, "org1", [q]).rejected).toBe(1);
  });
  it("phần của tổ chức khác, khóa sai, hoặc gửi lại cùng nonce → loại/không cộng đôi", () => {
    expect(verifyAndMergeParts(SECRET, "org2", [part(0, 1)]).rejected).toBe(1);
    expect(verifyAndMergeParts("khoa-khac", "org1", [part(0, 1)]).rejected).toBe(1);
    const p = part(0, 1); const v = verifyAndMergeParts(SECRET, "org1", [p, p]);
    expect(v.duplicates).toBe(1); expect(v.evidence.RULE_ONE.applicable).toBe(2);
  });
  it("thiếu phần cục bộ hoặc phần liên người bệnh → không complete; phần có bộ đếm mâu thuẫn bị loại", () => {
    expect(verifyAndMergeParts(SECRET, "org1", [part(0, 3), part(2, 3)]).localComplete).toBe(false);
    expect(verifyAndMergeParts(SECRET, "org1", [part(0, 1), part(0, 2, { s: "cross" })]).crossComplete).toBe(false);
    // Phần ĐÃ KÝ đúng nhưng một quy tắc có bộ đếm mâu thuẫn: chỉ bỏ bằng chứng quy tắc đó, không loại cả phần.
    const bad = part(0, 1, { e: { ...ev({ applicable: 9 }), RULE_TWO: { ran: true, applicable: 1, evaluated: 1, insufficient: 0, reference_missing: 0, skipped: 0, failed: 0, passed: 1, reasons: [] } } });
    const v = verifyAndMergeParts(SECRET, "org1", [bad]);
    expect(v.rejected).toBe(0); expect(v.localComplete).toBe(true);
    expect(v.inconsistentRules).toEqual(["RULE_ONE"]);
    expect(v.evidence.RULE_ONE).toBeUndefined(); expect(v.evidence.RULE_TWO.passed).toBe(1);
  });
  it("quy tắc mâu thuẫn ở một phần không được cộng phần hợp lệ của phần khác thành Đạt", () => {
    const v = verifyAndMergeParts(SECRET, "org1", [part(0, 2, { e: ev({ applicable: 9 }) }), part(1, 2)]);
    expect(v.inconsistentRules).toEqual(["RULE_ONE"]); expect(v.evidence.RULE_ONE).toBeUndefined();
  });
  it("cấu hình khác nhau giữa các phần được ghi nhận", () => {
    expect(verifyAndMergeParts(SECRET, "org1", [part(0, 2, { c: "a" }), part(1, 2, { c: "b" })]).configHashes).toEqual(["a", "b"]);
  });
});

describe("không còn quy tắc nào chưa được gắn bằng chứng thực thi", () => {
  it("mọi quy tắc trong danh mục đều ghi `ran` tại điểm chạy (kể cả nhóm bất đồng bộ nhân sự)", async () => {
    const r = new EvidenceRecorder(); const lines = [L("k")];
    runChecks(lines, ctx(), r); runExamFeeChecks(lines, r); runInpatientChecks(lines, {}, r); runDataQualityChecks(lines, {}, r); runReferenceChecks(lines, { items: [] }, r);
    runVtytTenderChecks(lines, [], r); runDvktSuffixChecks(lines, r); runEquipDeadlineChecks(lines, [], r); runXmlStandardChecks([], {}, r); runChronicVisitTypeChecks([], new Map(), r);
    runSharedBedChecks(lines, isBed, undefined, r); turnover(lines, isBed, undefined, r); runDvktChecks(lines, r); runNoticeChecks(lines, r); runTopicCandidateChecks(lines, [], r);
    runStaffRegistrationChecks(lines, { registrations: [], deptCodeOf: () => null }, r);
    await runStaffScopeChecksDetailed(lines, { resolvePractitioner: () => null, pl1Of: new Map(), catalogId: new Map(), checkScope: async () => [] } as never, r);
    const have = new Set(r.codes());
    expect(buildRuleCatalog().map((c) => c.code).filter((c) => !have.has(c))).toEqual([]);
  });
  it("nhân sự: chưa nạp danh sách đăng ký → reference_missing, không PASS", () => {
    const r = new EvidenceRecorder();
    runStaffRegistrationChecks([L("Siêu âm", { performing_staff: "BS1" })], { registrations: [], deptCodeOf: () => "K1" }, r);
    expect(fin(r).REF_STAFF_NOT_BHYT_REGISTERED).toMatchObject({ reference_missing: 1, evaluated: 0 });
  });
});

describe("Giới hạn cấu hình theo ca và ngày", () => {
  it("không tự biến ô trống thành 0, làm tròn ngưỡng hoặc khớp tên rỗng", () => {
    for (const value of ["", "0.001", "100000000", "1e2", "-1"]) {
      expect(parseLimitLines("CASE;CODE;X;" + value).errors).toHaveLength(1);
    }
    expect(parseLimitLines("CASE;NAME;();1").errors).toHaveLength(1);
    expect(parseLimitLines("CASE;CODE;X;0,25").limits[0].max_quantity).toBe(0.25);
  });
  it("thiếu ngày hoặc số lượng không được tính đạt, vượt ngưỡng không suy ra tiền", () => {
    const limits = parseLimitLines("CASE_DAY;CODE;X;2").limits;
    for (const quantity of [2, 3]) {
      const r = new EvidenceRecorder();
      const lines = [null, 0, -1, NaN, Infinity, quantity].map(q => L("DV", { item_code: "X", quantity: q }));
      lines.push(L("DV", { item_code: "X", order_date: null }));
      const findings = runChecks(lines, ctx({ limits }), r).filter(f => f.rule_code === "LIMIT_EXCEEDED");
      expect(fin(r, findings).LIMIT_EXCEEDED).toMatchObject({ applicable: 7, insufficient: 6, evaluated: 1, failed: quantity - 2 });
      expect(findings.map(f => f.amount_at_risk)).toEqual(quantity === 2 ? [] : [null]);
    }
  });
});

describe("Chỉ kiểm tra dữ liệu cùng ca, không suy diễn vi phạm", () => {
  it.each([
    ["DVKT_CORONARY_SUPPORT", "Đo dự trữ lưu lượng động mạch vành FFR", "Đặt stent động mạch vành", "", "Siêu âm tim"],
    ["DVKT_LUNG_SUPPORT", "Thở máy xâm nhập hai phổi độc lập", "Đặt ống NKQ hai nòng", "", "Đặt ống NKQ một nòng"],
    ["DVKT_SWALLOW_SUPPORT", "Tập nuốt", "Khám", "I10;R13.1", "R130X"],
    ["DVKT_SLEEP_SUPPORT", "Đo đa ký hô hấp", "Khám", "I10;G47.3", "G47.4"],
  ])("%s phân biệt bằng chứng, thiếu dữ liệu và khác ca", (code, target, companion, icd, other) => {
    const check = (lines: ReviewLine[]) => {
      const r = new EvidenceRecorder();
      const findings = runDvktChecks(lines, r);
      expect(findings.filter((f) => f.rule_code === code)).toEqual([]);
      return fin(r, findings)[code];
    };
    const item = L(target);
    const support = L(companion, { icd });
    expect(check([item, support])).toMatchObject({ applicable: 1, evaluated: 1, insufficient: 0, failed: 0 });
    expect(check([item, item, L(other, { icd: other })])).toMatchObject({ applicable: 2, evaluated: 0, insufficient: 2 });
    expect(check([item, { ...support, case_ref: "LK2" }]).insufficient).toBe(1);
    expect(check([item, { ...support, patient_code: "BN2" }]).insufficient).toBe(1);
    expect(check([support]).applicable).toBe(0);
  });
});

describe("3.78 — số lần tập nuốt đã kê trong một lượt", () => {
  const code = "DVKT_SWALLOW_VISIT_COUNT";
  const item = (o: Partial<ReviewLine> = {}) => L("Tập nuốt", { visit_id: "LK1", unit_name: "Lần", admit_date: "2025-01-01", exec_date: "2025-01-02", ...o });
  const check = (...lines: ReviewLine[]) => {
    const r = new EvidenceRecorder();
    const findings = runDvktChecks(lines, r).filter(f => f.rule_code === code);
    return { findings, evidence: fin(r, findings)[code] };
  };
  it("đúng 5 không báo, 6 qua hai ngày chỉ nhắc một lần và không gán tiền", () => {
    expect(check(item({ quantity: 5 })).evidence).toMatchObject({ applicable: 1, evaluated: 1, failed: 0 });
    const result = check(item({ quantity: 5 }), item({ exec_date: "2025-01-03" }));
    expect(result.evidence).toMatchObject({ applicable: 1, evaluated: 1, failed: 1 });
    expect(result.findings).toMatchObject([{ amount_at_risk: null, risk_level: "LOW" }]);
  });
  it("không gộp nhiều lượt hoặc dịch vụ khác", () => {
    expect(check(item({ quantity: 5 }), item({ visit_id: "LK2", case_ref: "LK2" }), L("Tập nuốt nâng cao", { visit_id: "LK1" })).evidence).toMatchObject({ evaluated: 2, failed: 0 });
  });
  it.each([ { quantity: null }, { quantity: 0 }, { quantity: -1 }, { quantity: 0.5 }, { unit_name: "ngày" },
    { visit_id: null }, { visit_id: "LK2" }, { patient_code: "BN2" }, { admit_date: null }, { exec_date: null },
    { exec_date: "2025-02-30" }, { exec_date: "2024-12-31" }, { discharge_date: "2025-01-01" },
  ])("không kết luận với dữ liệu thiếu hoặc mâu thuẫn %j", (o) => {
    const result = check(item({ quantity: 6 }), item(o));
    expect(result.evidence).toMatchObject({ insufficient: 1, evaluated: 0 });
    expect(result.findings).toEqual([]);
  });
  it("không hồi tố lượt bắt đầu trước mốc đối chiếu", () => {
    expect(check(item({ quantity: 6, admit_date: "2024-12-31" })).evidence.insufficient).toBe(1);
  });
});

describe("lô chuyên đề thuốc bị báo 'không đủ dữ liệu' toàn bộ (lỗi bằng chứng DRUG_P0_SOURCE_REVIEW)", () => {
  it("thuốc nguồn nội bộ thiếu ICD vẫn gắn cảnh báo đối chiếu → tính là đã đánh giá, bộ đếm không mâu thuẫn", () => {
    const r = new EvidenceRecorder();
    const l = L("CELECOXIB", { item_code: "40.28", registration_number: "VD-33466-19", group_code: "4", line_id: "P0A" } as never);
    const f = runLabDrugChecks([l], r);
    expect(f.filter((x) => x.rule_code === "DRUG_P0_SOURCE_REVIEW")).toHaveLength(1);
    expect(validateEvidence(r.finalize(f).DRUG_P0_SOURCE_REVIEW)).toBeNull();
  });
  it("báo cáo lô: quy tắc mâu thuẫn chỉ ra 'không đủ dữ liệu' cho riêng nó, quy tắc khác vẫn Đạt", () => {
    const ok = (code: string) => ({ [code]: { ran: true, applicable: 2, evaluated: 2, insufficient: 0, reference_missing: 0, skipped: 0, failed: 0, passed: 2, reasons: [] } });
    const rep = buildRunReport({ byRule: {}, coverage: null, integrity: { complete: true }, evaluated: ok("DUPLICATE_ITEM"), inconsistentRules: ["DRUG_P0_SOURCE_REVIEW"] });
    const st = (c: string) => rep.rules.find((x: { code: string }) => x.code === c)?.status;
    expect(st("DUPLICATE_ITEM")).toBe("PASS");
    expect(st("DRUG_P0_SOURCE_REVIEW")).toBe("INSUFFICIENT_DATA");
  });
});

describe("'Danh mục giá BHYT chưa nạp' chỉ khi tổ chức thật sự chưa nạp", () => {
  it("đã nạp danh mục giá nhưng mã trong file không khớp (file thuốc) → không báo thiếu danh mục", () => {
    const r1 = new EvidenceRecorder(); const c1 = ctx({ diag: {} } as never);
    runChecks([L("Celecoxib 200mg")], c1, r1);
    expect(fin(r1).PRICE_ABOVE_NQ?.reference_missing).toBe(1);
    expect((c1 as { diag: Record<string, number> }).diag.price_catalog_empty).toBe(1);
    const r2 = new EvidenceRecorder(); const c2 = ctx({ diag: {}, priceCatalogLoaded: true } as never);
    runChecks([L("Celecoxib 200mg")], c2, r2);
    expect(fin(r2).PRICE_ABOVE_NQ?.reference_missing ?? 0).toBe(0);
    expect((c2 as { diag: Record<string, number> }).diag.price_catalog_empty).toBeUndefined();
  });
});
