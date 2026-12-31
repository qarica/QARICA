import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildDashboard, dedupeKey, deadlineSummary, previousYear, sameQuarterLastYear, type DashBatch, type DashRow } from "./bhyt-dashboard";

const batches = new Map<string, DashBatch>([
  ["q", { id: "q", kind: "QUARTERLY", period: "2026-Q3", object_type: "TECHNIQUE" }],
  ["t", { id: "t", kind: "TOPIC", period: "2026-Q3", object_type: "DRUG" }],
  ["i", { id: "i", kind: "INSPECTION", period: "2026-Q3", object_type: null }],
  ["s", { id: "s", kind: "SELF_CHECK", period: null, object_type: null }],
  ["p", { id: "p", kind: "PRE_NOTICE", period: "2026-Q3", object_type: null }],
  ["q25", { id: "q25", kind: "QUARTERLY", period: "2025-Q3", object_type: "TECHNIQUE" }],
]);
const row = (o: Partial<DashRow>): DashRow => ({ batch_id: "q", case_ref: "C1", rule_code: "BHXH_KT32_RESULTS", item_code: "I1", review_date: "2026-08-01", result_date: null, ordering_staff_code: "CC01", department_id: null, amount_at_risk: 1000, status: "OPEN", ...o });

describe("tổng hợp tiền theo bác sĩ (sổ rà soát BHYT)", () => {
  it("loại chi phí của từng dòng được ưu tiên hơn mặc định của lô", () => {
    const d = buildDashboard([row({ batch_id: "t", case_ref: "C1", cost_type: "SUPPLY" }), row({ batch_id: "t", case_ref: "C2", item_code: "I2" })], batches, { year: "2026" });
    expect(Object.fromEntries(d.by_object.map((x) => [x.key, x.money.n]))).toEqual({ SUPPLY: 1, DRUG: 1 });
  });
  it("tự kiểm tra không cộng vào tiền, chỉ đếm riêng", () => {
    const d = buildDashboard([row({}), row({ batch_id: "s", case_ref: "C9", amount_at_risk: 99999 })], batches, { year: "2026" });
    expect(d.total.amount).toBe(1000);
    expect(d.self_check_rows).toBe(1);
  });
  it("cùng mã liên kết, lỗi, mã mục, ngày y lệnh, ngày kết quả ở quý và chuyên đề chỉ tính một lần", () => {
    const a = row({ batch_id: "q" }), b = row({ batch_id: "t" });
    expect(dedupeKey(a)).toBe(dedupeKey(b));
    const d = buildDashboard([a, b], batches, { year: "2026" });
    expect(d.total.n).toBe(1); expect(d.total.amount).toBe(1000); expect(d.deduped_away).toBe(1);
  });
  it("khác ngày y lệnh hoặc ngày kết quả thì không gộp", () => {
    const d = buildDashboard([row({}), row({ batch_id: "t", review_date: "2026-08-02" }), row({ batch_id: "t", result_date: "2026-08-05" })], batches, { year: "2026" });
    expect(d.total.n).toBe(3); expect(d.total.amount).toBe(3000);
  });
  it("tổng theo bác sĩ tách quý / chuyên đề và gộp trùng ở cột tổng", () => {
    const d = buildDashboard([row({ amount_at_risk: 500 }), row({ case_ref: "C2", batch_id: "t", amount_at_risk: 700 }), row({ case_ref: "C3", ordering_staff_code: "CC02" })], batches, { year: "2026" });
    const cc01 = d.by_doctor.find((x) => x.staff_code === "CC01")!;
    expect(cc01.quarterly.amount).toBe(500); expect(cc01.topic.amount).toBe(700); expect(cc01.total.amount).toBe(1200);
    expect(d.by_doctor[0].staff_code).toBe("CC01");
  });
  it("thanh tra cộng vào tiền, có cột riêng theo bác sĩ và không lẫn vào cột khác", () => {
    const d = buildDashboard([row({ amount_at_risk: 500 }), row({ case_ref: "C7", batch_id: "i", amount_at_risk: 300, review_date: "2026-09-01" })], batches, { year: "2026" });
    const cc01 = d.by_doctor.find((x) => x.staff_code === "CC01")!;
    expect(cc01.inspection.amount).toBe(300); expect(cc01.quarterly.amount).toBe(500); expect(cc01.other.amount).toBe(0); expect(cc01.total.amount).toBe(800);
  });
  it("lọc theo năm/quý của lô và so sánh cùng kỳ năm trước", () => {
    const rows = [row({}), row({ batch_id: "q25", case_ref: "OLD", amount_at_risk: 400 })];
    expect(buildDashboard(rows, batches, { year: "2026" }).total.amount).toBe(1000);
    expect(buildDashboard(rows, batches, { year: "2025" }).total.amount).toBe(400);
    expect(buildDashboard(rows, batches, { quarter: "2026-Q3" }).total.n).toBe(1);
    expect(previousYear("2026")).toBe("2025"); expect(sameQuarterLastYear("2026-Q3")).toBe("2025-Q3"); expect(sameQuarterLastYear("x")).toBe("");
  });
  it("xuất toán thật chỉ tính ca đã ở trạng thái bị xuất toán; theo đối tượng và nhóm lỗi", () => {
    const d = buildDashboard([row({ status: "REJECTED", amount_at_risk: 300 }), row({ case_ref: "C2", batch_id: "t", rule_code: "BHXH_TH72_RESULTS", amount_at_risk: 900 })], batches, { year: "2026" });
    expect(d.total.rejected).toBe(300);
    expect(d.by_object.map((x) => x.key)).toEqual(["DRUG", "TECHNIQUE"]);
    expect(d.by_rule[0].key).toBe("BHXH_TH72_RESULTS");
  });
  it("API dashboard chỉ cho người xem toàn viện; giao diện có tab và xuất Excel (.xlsx)", () => {
    const api = readFileSync("src/app/api/bhyt-review/dashboard/route.ts", "utf8");
    expect(api).toContain("ctx.scope.all"); expect(api).toContain("status: 403");
    expect(readFileSync("src/components/bhyt-review-client.tsx", "utf8")).toContain("Tổng hợp cho quản lý");
    const panel = readFileSync("src/components/bhyt-dashboard-panel.tsx", "utf8");
    expect(panel).toContain("Xuất Excel"); expect(panel).toContain("downloadXlsx"); expect(panel).not.toContain("text/csv");
    // Bảng so sánh theo quý chỉ hiện quý có dữ liệu ở năm này hoặc năm trước.
    expect(panel).toContain("(r.now?.n ?? 0) > 0 || (r.before?.n ?? 0) > 0");
  });
});

describe("gộp trùng theo luật thực tế: cùng ca/lỗi/ngày ở lô quý và chuyên đề", () => {
  it("cùng tên sheet, đủ ngày y lệnh và ngày trả kết quả → chỉ một lần", () => {
    const a = row({ batch_id: "q", result_date: "2026-08-03" }), b = row({ batch_id: "t", result_date: "2026-08-03" });
    expect(buildDashboard([a, b], batches, { year: "2026" }).total.n).toBe(1);
  });
  it("khác nội dung lỗi (mã quy tắc) thì giữ riêng, không gộp nhầm", () => {
    const d = buildDashboard([row({ batch_id: "q" }), row({ batch_id: "t", rule_code: "BHXH_LOI_KHAC" })], batches, { year: "2026" });
    expect(d.total.n).toBe(2);
  });
  it("khác mã liên kết thì không gộp", () => {
    expect(buildDashboard([row({ batch_id: "q" }), row({ batch_id: "t", case_ref: "C2" })], batches, { year: "2026" }).total.n).toBe(2);
  });
  it("khi trùng, giữ số tiền lớn hơn", () => {
    const d = buildDashboard([row({ batch_id: "q", amount_at_risk: 400 }), row({ batch_id: "t", amount_at_risk: 900 })], batches, { year: "2026" });
    expect(d.total.n).toBe(1); expect(d.total.amount).toBe(900);
  });
});

describe("loại lô BHXH gửi trước (chuẩn bị giám định)", () => {
  it("không cộng vào tiền, đếm riêng và không lẫn với tự kiểm tra", () => {
    const d = buildDashboard([row({ batch_id: "p", amount_at_risk: 5000 }), row({ batch_id: "s", case_ref: "C9" })], batches, { year: "2026" });
    expect(d.total.amount).toBe(0); expect(d.pre_notice_rows).toBe(1); expect(d.self_check_rows).toBe(1);
  });
  it("khi file chính thức về, ca đã báo trước được đếm là đã xác nhận, tiền chỉ tính một lần", () => {
    const d = buildDashboard([row({ batch_id: "p", case_ref: "A" }), row({ batch_id: "p", case_ref: "B" }), row({ batch_id: "q", case_ref: "A", amount_at_risk: 800 })], batches, { year: "2026" });
    expect(d.pre_notice_rows).toBe(2); expect(d.pre_notice_confirmed).toBe(1);
    expect(d.total.n).toBe(1); expect(d.total.amount).toBe(800);
  });
  it("không bắt buộc chọn quý", () => {
    const src = readFileSync("src/app/api/bhyt-review/batches/route.ts", "utf8");
    expect(src).toContain("PERIOD_OPTIONAL");
    expect(readFileSync("src/lib/bhyt-batches.ts", "utf8")).toContain('PERIOD_OPTIONAL: readonly BatchKind[] = ["SELF_CHECK", "PRE_NOTICE", "OTHER"]');
  });
});

describe("dashboard 4 nguồn (tiêu chí nghiệm thu)", () => {
  const bs = new Map<string, DashBatch>([
    ["self", { id: "self", kind: "SELF_CHECK", period: null, object_type: null, rows_checked: 1000, created_at: "2026-08-10T01:00:00Z" }],
    ["clean", { id: "clean", kind: "SELF_CHECK", period: null, object_type: null, rows_checked: 1000, created_at: "2026-08-12T01:00:00Z" }],
    ["pre", { id: "pre", kind: "PRE_NOTICE", period: null, object_type: null, created_at: "2026-08-01T01:00:00Z" }],
    ["post", { id: "post", kind: "QUARTERLY", period: "2026-Q3", object_type: null }],
    ["them", { id: "them", kind: "TOPIC", period: "2026-Q3", object_type: null }],
    ["insp", { id: "insp", kind: "INSPECTION", period: "2026-Q3", object_type: null }],
  ]);
  const r = (o: Partial<DashRow>): DashRow => ({ batch_id: "post", case_ref: "C1", rule_code: "R", item_code: "I1", review_date: "2026-08-01", result_date: "2026-08-02", ordering_staff_code: "CC01", department_id: null, amount_at_risk: 1000, status: "OPEN", ...o });
  it("tự kiểm tra 25 ca lỗi / 1000 dòng ở lô lỗi + 1000 dòng ở lô sạch → tỷ lệ 1,25%, tiền BHXH nêu không đổi", () => {
    const rows = Array.from({ length: 25 }, (_, i) => r({ batch_id: "self", case_ref: `S${i}`, amount_at_risk: 9999 }));
    const d = buildDashboard(rows, bs, { year: "2026" });
    expect(d.self_audit.rows_checked).toBe(2000); expect(d.self_audit.findings).toBe(25); expect(d.self_audit.batches).toBe(2);
    expect(d.self_audit.rate).toBeCloseTo(1.25, 5); expect(d.total.amount).toBe(0);
  });
  it("lô tự kiểm tra duy nhất 1000 dòng, 25 ca lỗi → 2,5%", () => {
    const only = new Map([["self", bs.get("self")!]]);
    const d = buildDashboard(Array.from({ length: 25 }, (_, i) => r({ batch_id: "self", case_ref: `S${i}` })), only, { year: "2026" });
    expect(d.self_audit.rate).toBeCloseTo(2.5, 5);
  });
  it("lô tự kiểm tra chưa nhập số dòng không làm sai tỷ lệ", () => {
    const m = new Map([["x", { id: "x", kind: "SELF_CHECK" as const, period: null, object_type: null, rows_checked: null, created_at: "2026-08-10T01:00:00Z" }]]);
    const d = buildDashboard([r({ batch_id: "x" })], m, { year: "2026" });
    expect(d.self_audit.rate).toBeNull();
  });
  it("báo trước + ca trùng khóa ở sau giám định → tiền nêu tính 1 lần, báo trước ghi nhận 1 ca đã vào file chính thức", () => {
    const d = buildDashboard([r({ batch_id: "pre", amount_at_risk: 500 }), r({ batch_id: "post", amount_at_risk: 500 })], bs, { year: "2026" });
    expect(d.total.n).toBe(1); expect(d.total.amount).toBe(500);
    expect(d.pre_notice.matched_official).toBe(1); expect(d.pre_notice.money.amount).toBe(500);
  });
  it("trùng khóa giữa sau giám định (400k) và chuyên đề (600k) → tính 600k, thuộc chuyên đề, loại 1 dòng trùng", () => {
    const d = buildDashboard([r({ batch_id: "post", amount_at_risk: 400000 }), r({ batch_id: "them", amount_at_risk: 600000 })], bs, { year: "2026" });
    expect(d.total.amount).toBe(600000); expect(d.deduped_away).toBe(1);
    expect(d.official.thematic_inspection.amount).toBe(600000); expect(d.official.post_audit.amount).toBe(0);
  });
  it("kết cục tính trên dòng chính thức đã gộp trùng", () => {
    const d = buildDashboard([r({ case_ref: "A", status: "REJECTED", amount_at_risk: 300 }), r({ case_ref: "B", status: "EXPLAINED", amount_at_risk: 200 }), r({ case_ref: "C", status: "CORRECTED", amount_at_risk: 100 }), r({ case_ref: "D", amount_at_risk: 50 })], bs, { year: "2026" });
    expect(d.outcome.rejected.amount).toBe(300); expect(d.outcome.explained.n).toBe(1); expect(d.outcome.corrected.amount).toBe(100); expect(d.outcome.open.amount).toBe(50);
  });
  it("báo trước và tự kiểm tra lọc theo kỳ của lô, không lẫn kỳ khác", () => {
    const d = buildDashboard([r({ batch_id: "pre" })], bs, { quarter: "2026-Q4" });
    expect(d.pre_notice_rows).toBe(0);
    expect(buildDashboard([r({ batch_id: "pre" })], bs, { quarter: "2026-Q3" }).pre_notice_rows).toBe(1);
  });
});

describe("giai đoạn 2: lọc nguồn, theo khoa, hạn xử lý, kết cục", () => {
  const bs2 = new Map<string, DashBatch>([
    ["pre", { id: "pre", kind: "PRE_NOTICE", period: "2026-Q3", object_type: null }],
    ["post", { id: "post", kind: "QUARTERLY", period: "2026-Q3", object_type: null }],
    ["them", { id: "them", kind: "TOPIC", period: "2026-Q3", object_type: null }],
  ]);
  const r2 = (o: Partial<DashRow>): DashRow => ({ batch_id: "post", case_ref: "C1", rule_code: "R", item_code: "I1", review_date: "2026-08-01", result_date: "2026-08-02", ordering_staff_code: "CC01", department_id: "D1", amount_at_risk: 1000, status: "OPEN", ...o });
  it("lọc nguồn chỉ giữ nguồn chọn nhưng vẫn đối chiếu ca báo trước với file chính thức", () => {
    const rows = [r2({ batch_id: "pre" }), r2({ batch_id: "post" }), r2({ batch_id: "them", case_ref: "C2" })];
    const d = buildDashboard(rows, bs2, { year: "2026", sources: ["pre_notice"] });
    expect(d.total.n).toBe(0); expect(d.pre_notice_rows).toBe(1); expect(d.pre_notice_confirmed).toBe(1);
    const t = buildDashboard(rows, bs2, { year: "2026", sources: ["thematic_inspection"] });
    expect(t.total.n).toBe(1); expect(t.pre_notice_rows).toBe(0);
  });
  it("bảng theo khoa gom tự kiểm tra, báo trước, tiền chính thức, còn mở, xuất toán", () => {
    const bsx = new Map(bs2); bsx.set("self", { id: "self", kind: "SELF_CHECK", period: null, object_type: null, rows_checked: 100, created_at: "2026-08-01T00:00:00Z" });
    const rows = [r2({ batch_id: "self", case_ref: "S1" }), r2({ batch_id: "pre", case_ref: "P1" }), r2({ case_ref: "A", status: "REJECTED", amount_at_risk: 300 }), r2({ case_ref: "B" })];
    const d = buildDashboard(rows, bsx, { year: "2026" }).by_department_detail[0];
    expect(d.key).toBe("D1"); expect(d.self_findings).toBe(1); expect(d.pre_notice).toBe(1);
    expect(d.official.amount).toBe(1300); expect(d.open.n).toBe(1); expect(d.rejected.amount).toBe(300);
  });
  it("kết cục dùng chung outcomeOf: ca đóng giữ kết cục cũ, tự đóng do danh mục tách riêng", () => {
    const d = buildDashboard([
      r2({ case_ref: "A", status: "CLOSED", outcome_status: "CORRECTED", amount_at_risk: 100 }),
      r2({ case_ref: "B", status: "CLOSED", resolution_note: "Tự đóng khi đồng bộ danh mục", amount_at_risk: 200 }),
      r2({ case_ref: "C", status: "CLOSED", amount_at_risk: 400 }),
    ], bs2, { year: "2026" });
    expect(d.outcome.corrected.amount).toBe(100); expect(d.outcome.auto_closed.amount).toBe(200); expect(d.outcome.closed_other.amount).toBe(400);
  });
  it("hạn xử lý: quá hạn, sắp đến hạn theo ngưỡng chọn, chưa đặt hạn; chỉ tính ca đã gửi và còn mở", () => {
    const s = deadlineSummary([
      r2({ case_ref: "A", sent_at: "2026-08-01T00:00:00Z", due_date: "2026-08-05" }),
      r2({ case_ref: "B", sent_at: "2026-08-01T00:00:00Z", due_date: "2026-08-12" }),
      r2({ case_ref: "C", sent_at: "2026-08-01T00:00:00Z", due_date: null }),
      r2({ case_ref: "D", sent_at: null, due_date: "2026-08-01" }),
      r2({ case_ref: "E", sent_at: "2026-08-01T00:00:00Z", due_date: "2026-08-01", status: "EXPLAINED" }),
      r2({ case_ref: "F", sent_at: "2026-08-01T00:00:00Z", due_date: "2026-08-30" }),
    ], "2026-08-10", 3);
    expect(s.overdue.n).toBe(1); expect(s.due_soon.n).toBe(1); expect(s.no_due.n).toBe(1);
    expect(s.by_department[0]).toEqual({ key: "D1", overdue: 1, due_soon: 1 });
    expect(deadlineSummary([r2({ sent_at: "2026-08-01T00:00:00Z", due_date: "2026-08-30" })], "2026-08-10", 30).due_soon.n).toBe(1);
  });
});

describe("Bị xuất toán theo luồng duyệt lô (18/12/2026)", () => {
  const bs = new Map<string, DashBatch>([
    ["ok", { id: "ok", kind: "QUARTERLY", period: "2026-Q3", object_type: null, refund_approved_at: "2026-12-20T00:00:00Z" }],
    ["open", { id: "open", kind: "QUARTERLY", period: "2026-Q3", object_type: null }],
  ]);
  const r = (o: Partial<DashRow>): DashRow => ({ batch_id: "ok", case_ref: "C1", rule_code: "R1", item_code: "I1", review_date: "2026-08-01", result_date: null, ordering_staff_code: "CC01", department_id: "D1", amount_at_risk: null, status: "OPEN", ...o });
  it("lô đã duyệt: dòng Đồng ý là bị xuất toán với tiền dòng, một dòng nhiều quy tắc chỉ cộng một lần; Không đồng ý là đã giải trình", () => {
    const rows = [
      r({ line_id: "L1", line_amount: 500, refund_decision: "AGREE" }), r({ line_id: "L1", rule_code: "R2", line_amount: 500, refund_decision: "AGREE" }),
      r({ line_id: "L2", case_ref: "C2", line_amount: 300, refund_decision: "DISAGREE" }),
      r({ line_id: "L3", case_ref: "C3", rule_code: "DQ_X", line_amount: 900, refund_decision: "AGREE" }),
      r({ batch_id: "open", line_id: "L4", case_ref: "C4", line_amount: 700, refund_decision: "AGREE" }),
    ];
    const d = buildDashboard(rows, bs, { quarter: "2026-Q3" });
    expect(d.outcome.rejected.rejected).toBe(500);
    expect(d.outcome.explained.n).toBe(1);
    expect(d.by_department_detail[0].rejected.rejected).toBe(500);
  });
  it("lô chưa duyệt / dữ liệu cũ vẫn theo trạng thái xử lý", () => {
    const d = buildDashboard([r({ batch_id: "open", status: "REJECTED", amount_at_risk: 200 })], bs, { quarter: "2026-Q3" });
    expect(d.outcome.rejected.rejected).toBe(200);
  });
});
