import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildDashboard, dedupeKey, previousYear, sameQuarterLastYear, type DashBatch, type DashRow } from "./bhyt-dashboard";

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
    expect(readFileSync("src/components/bhyt-review-client.tsx", "utf8")).toContain("Tổng hợp & dashboard");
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
