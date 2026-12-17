import { describe, expect, it } from "vitest";
import { runChecks, type ResolverContext, type ReviewLine } from "./bhyt-review-engine";
import { runReferenceChecks } from "./bhyt-reference-rules";
import { runTopicCandidateChecks } from "./bhyt-topic-candidate-rules";
import { EvidenceRecorder } from "./bhyt-rule-evidence";
import { LEGAL_EXT, LOGIC_REV_EXT } from "./bhyt-rule-ext-g6";

const L = (o: Partial<ReviewLine>): ReviewLine => ({ case_ref: "C1", department: null, icd: null, item_code: "X", item_name: null, quantity: 1, unit_price: 100, amount: 100, order_date: "2026-03-01", ...o });
const ctx = (o: Partial<ResolverContext> = {}): ResolverContext => ({ priceCeiling: new Map(), icdRules: new Map(), approvedDepartments: new Map(), ...o });
const by = <T extends { rule_code: string }>(f: T[], c: string) => f.filter((x) => x.rule_code === c);

describe("g6 PRICE_ABOVE_NQ", () => {
  const c = ctx({ priceCeiling: new Map([["x", 100]]) });
  it("vượt trần: tiền = chênh × SL; biên bằng trần không báo", () => {
    const f = by(runChecks([L({ unit_price: 150, quantity: 2 })], c), "PRICE_ABOVE_NQ");
    expect(f[0].amount_at_risk).toBe(100);
    expect(by(runChecks([L({ unit_price: 100 })], c), "PRICE_ABOVE_NQ")).toHaveLength(0);
  });
  it("đơn giá là giá bệnh viện: vẫn cảnh báo nhưng không tính tiền", () => {
    const f = by(runChecks([L({ unit_price: 150, unit_price_basis: "BV" })], c), "PRICE_ABOVE_NQ");
    expect(f).toHaveLength(1); expect(f[0].amount_at_risk).toBeNull();
  });
  it("thiếu số lượng: tiền null; thiếu đơn giá: thiếu dữ liệu, không đạt", () => {
    expect(by(runChecks([L({ unit_price: 150, quantity: null })], c), "PRICE_ABOVE_NQ")[0].amount_at_risk).toBeNull();
    const r = new EvidenceRecorder(); runChecks([L({ unit_price: null })], c, r);
    expect(r.finalize([]).PRICE_ABOVE_NQ).toMatchObject({ insufficient: 1, evaluated: 0 });
  });
  it("hiệu lực theo ngày: ngoài giai đoạn không kết luận", () => {
    const p = ctx({ pricePeriods: new Map([["x", [{ from: "2026-01-01", to: "2026-02-28", price: 100 }]]]) });
    expect(by(runChecks([L({ unit_price: 150, order_date: "2026-03-01" })], p), "PRICE_ABOVE_NQ")).toHaveLength(0);
    expect(by(runChecks([L({ unit_price: 150, order_date: "2026-02-01" })], p), "PRICE_ABOVE_NQ")).toHaveLength(1);
  });
});

describe("g6 NOT_CONCURRENT", () => {
  const ex = new Map([["a", new Set(["b"])], ["b", new Set(["a"])]]);
  const c = ctx({ exclusions: ex });
  it("cùng ngày: báo cả hai dòng nhưng KHÔNG cộng tiền (tránh đếm trùng)", () => {
    const f = by(runChecks([L({ item_code: "A", amount: 500 }), L({ item_code: "B", amount: 300 })], c), "NOT_CONCURRENT");
    expect(f).toHaveLength(2); expect(f.every((x) => x.amount_at_risk === null)).toBe(true);
  });
  it("khác ngày không báo; dòng đối tác thiếu ngày = thiếu dữ liệu, không đạt", () => {
    expect(by(runChecks([L({ item_code: "A" }), L({ item_code: "B", order_date: "2026-03-02" })], c), "NOT_CONCURRENT")).toHaveLength(0);
    const r = new EvidenceRecorder();
    const f = runChecks([L({ item_code: "A" }), L({ item_code: "B", order_date: null })], c, r);
    expect(by(f, "NOT_CONCURRENT")).toHaveLength(0);
    expect(r.finalize(f).NOT_CONCURRENT.insufficient).toBeGreaterThan(0);
  });
  it("khác ca không báo", () => {
    expect(by(runChecks([L({ item_code: "A" }), L({ item_code: "B", case_ref: "C2" })], c), "NOT_CONCURRENT")).toHaveLength(0);
  });
});

describe("g6 DUPLICATE_ITEM", () => {
  const c = ctx();
  it("không giờ: giữ cách cũ, tiền = phần lặp thêm", () => {
    const f = by(runChecks([L({ amount: 200 }), L({ amount: 200 }), L({ amount: 200 })], c), "DUPLICATE_ITEM");
    expect(f).toHaveLength(1); expect(f[0].amount_at_risk).toBe(400);
  });
  it("tất cả có giờ và khác giờ: chỉ cảnh báo cấp ngày (giữ hành vi #926), KHÔNG tính tiền", () => {
    const f = by(runChecks([L({ order_at: "2026-03-01T08:00" }), L({ order_at: "2026-03-01T14:00" })], c), "DUPLICATE_ITEM");
    expect(f).toHaveLength(1); expect(f[0].amount_at_risk).toBeNull();
  });
  it("cùng giờ phút: lặp, tiền = dòng thêm", () => {
    const f = by(runChecks([L({ order_at: "2026-03-01T08:00" }), L({ order_at: "2026-03-01T08:00" }), L({ order_at: "2026-03-01T14:00" })], c), "DUPLICATE_ITEM");
    expect(f).toHaveLength(1); expect(f[0].amount_at_risk).toBe(100);
  });
  it("một phần dòng thiếu giờ: cảnh báo, không tính tiền", () => {
    const f = by(runChecks([L({ order_at: "2026-03-01T08:00" }), L({})], c), "DUPLICATE_ITEM");
    expect(f).toHaveLength(1); expect(f[0].amount_at_risk).toBeNull();
  });
  it("thiếu ngày: không báo, thiếu dữ liệu", () => {
    expect(by(runChecks([L({ order_date: null }), L({ order_date: null })], c), "DUPLICATE_ITEM")).toHaveLength(0);
  });
});

describe("g6 REF_PTTT_*", () => {
  const it0 = (kind: string, code: string) => ({ kind, code, name: null, name_key: null, period: null, valid_from: null, valid_to: null, attrs: {} }) as never;
  const run = (lines: ReviewLine[], kind: string, rule: string) => by(runReferenceChecks(lines, { items: [it0(kind, "pt1")] }), rule);
  const pt = L({ item_code: "PT1", item_name: "Phẫu thuật", group_code: "8" });
  const te = (o: Partial<ReviewLine> = {}) => L({ item_code: "GT1", item_name: "Gây tê tủy sống", amount: 700, ...o });
  it("NO_ANESTHESIA_PRICE: báo nhưng không tính tiền; khác ngày không báo", () => {
    const f = run([pt, te()], "NO_ANESTHESIA_PRICE", "REF_PTTT_NO_ANESTHESIA_PRICE");
    expect(f).toHaveLength(1); expect(f[0].amount_at_risk).toBeNull();
    expect(run([pt, te({ order_date: "2026-03-09" })], "NO_ANESTHESIA_PRICE", "REF_PTTT_NO_ANESTHESIA_PRICE")).toHaveLength(0);
  });
  it("GT_PRICE_AVAILABLE: có gây tê → báo; có gây mê cùng ngày → không báo; khác ngày → không báo", () => {
    expect(run([pt, te()], "ANESTHESIA_GT_TWIN", "REF_PTTT_GT_PRICE_AVAILABLE")).toHaveLength(1);
    expect(run([pt, te(), te({ item_code: "GM1", item_name: "Gây mê toàn thân" })], "ANESTHESIA_GT_TWIN", "REF_PTTT_GT_PRICE_AVAILABLE")).toHaveLength(0);
    expect(run([pt, te({ order_date: "2026-03-09" })], "ANESTHESIA_GT_TWIN", "REF_PTTT_GT_PRICE_AVAILABLE")).toHaveLength(0);
  });
  it("chưa nạp danh mục: reference_missing, không đạt", () => {
    const r = new EvidenceRecorder(); runReferenceChecks([pt, te()], { items: [] }, r);
    const e = r.finalize([]);
    expect(e.REF_PTTT_GT_PRICE_AVAILABLE.reference_missing).toBe(1); expect(e.REF_PTTT_GT_PRICE_AVAILABLE.evaluated).toBe(0);
  });
});

describe("g6 TOPIC_CANDIDATE_REVIEW bằng chứng", () => {
  it("không còn ghi 'đạt' khi không dòng nào được xét", () => {
    const r = new EvidenceRecorder();
    runTopicCandidateChecks([L({ case_ref: " " })], [], r);
    expect(r.finalize([]).TOPIC_CANDIDATE_REVIEW).toMatchObject({ evaluated: 0, insufficient: 1 });
  });
  it("ca lẫn nhiều người bệnh = chưa đánh giá", () => {
    const r = new EvidenceRecorder();
    runTopicCandidateChecks([L({ patient_code: "p1" }), L({ patient_code: "p2" })], [], r);
    expect(r.finalize([]).TOPIC_CANDIDATE_REVIEW).toMatchObject({ evaluated: 0, insufficient: 2 });
  });
});

describe("g6 ext", () => {
  it("khóa thuộc nhóm", () => {
    for (const k of [...Object.keys(LEGAL_EXT), ...Object.keys(LOGIC_REV_EXT)]) expect(["PRICE_ABOVE_NQ", "DUPLICATE_ITEM", "NOT_CONCURRENT", "LIMIT_EXCEEDED", "REF_PTTT_NO_ANESTHESIA_PRICE", "REF_PTTT_GT_PRICE_AVAILABLE", "TOPIC_CANDIDATE_REVIEW"]).toContain(k);
  });
});
