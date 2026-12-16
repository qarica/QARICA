import { describe, expect, it } from "vitest";
import { candidates, manualTopics } from "./bhyt-manual-topics";
import { runTopicCandidateChecks } from "./bhyt-topic-candidate-rules";
import { runNoticeChecks } from "./bhyt-notice-rules";
import { runDvktChecks } from "./bhyt-dvkt-rules";

const L = (o: object) => ({ case_ref: "LK1", patient_code: "BN1", department: "Khoa TMH", icd: null, item_code: "X1", item_name: "Dịch vụ", group_code: "3", quantity: 1, unit_price: 100000, amount: 100000, order_date: "2026-12-10", pay_ratio: 100, ordering_staff: null, performing_staff: null, ...o });

describe("TOPIC_CANDIDATE_REVIEW — chuyên đề ứng viên chạy trong engine chính", () => {
  it("số chuyên đề ứng viên là 26 (khớp nhãn giao diện): khóa số lượng", () => {
    expect(candidates).toHaveLength(26);
    expect(new Set(candidates.map((c) => c.id)).size).toBe(26);
  });
  it("dòng khớp chuyên đề → 1 phát hiện LOW, không số tiền, mang line_id và mô tả chuyên đề", () => {
    const f = runTopicCandidateChecks([L({ line_id: "R2.1-a", item_name: "Bơm thông lệ đạo", item_code: "BT1" })] as never, []);
    expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({ rule_code: "TOPIC_CANDIDATE_REVIEW", risk_level: "LOW", amount_at_risk: null, line_id: "R2.1-a" });
    expect(f[0].description).toContain("4.2");
  });
  it("khử trùng: dòng đã có phát hiện của quy tắc khác (cùng line_id) thì không thêm phát hiện chuyên đề", () => {
    const line = L({ line_id: "R2.1-a", item_name: "Bơm thông lệ đạo", item_code: "BT1" });
    const other = { line_id: "R2.1-a", case_ref: "LK1", item_code: "BT1", order_date: "2026-12-10", rule_code: "ANY" } as never;
    expect(runTopicCandidateChecks([line] as never, [other])).toEqual([]);
    const byKey = { line_id: null, case_ref: "lk1", item_code: "bt1", order_date: "2026-12-10", rule_code: "ANY" } as never;
    expect(runTopicCandidateChecks([line] as never, [byKey])).toEqual([]);
  });
  it("nút biểu bì (3.57) đã có ENT_ENDOSCOPY_WITH_EAR_WAX: không báo kép trên cùng dòng", () => {
    const lines = [L({ line_id: "a", item_name: "Nội soi tai" , item_code: "E1" }), L({ line_id: "b", item_name: "Lấy nút biểu bì ống tai", item_code: "E2" })] as never[];
    const notice = runNoticeChecks(lines as never);
    const cand = runTopicCandidateChecks(lines as never, notice);
    const flagged = new Set(notice.map((f) => f.line_id));
    for (const c of cand) expect(flagged.has(c.line_id)).toBe(false);
    expect(notice.length + cand.length).toBeGreaterThan(0);
  });
  it("một dòng khớp nhiều chuyên đề → gộp thành MỘT phát hiện (không đếm kép)", () => {
    const f = runTopicCandidateChecks([L({ line_id: "a", item_name: "Kéo giãn cột sống", item_code: "K1", icd: "M47" })] as never, []);
    expect(f).toHaveLength(1);
    expect(f[0].description).toContain("3.8"); expect(f[0].description).toContain("4.8");
  });
  it("cùng kết quả đếm với bộ lọc tại thiết bị (manualTopics): tổng dòng khớp ≥ số phát hiện, không mất dòng", () => {
    const lines = [L({ line_id: "a", item_name: "Bơm thông lệ đạo" }), L({ line_id: "b", item_name: "Kéo giãn cột sống", icd: "M47", item_code: "K2" })] as never[];
    const stats = manualTopics(lines as never).stats;
    const found = runTopicCandidateChecks(lines as never, []);
    expect(stats.reduce((n, s) => n + s.count, 0)).toBeGreaterThanOrEqual(found.length);
    expect(found).toHaveLength(2);
  });
  it("không dùng thêm dữ liệu định danh: phát hiện chỉ mang mã người bệnh có sẵn trong dòng, không CCCD/họ tên", () => {
    const f = runTopicCandidateChecks([L({ line_id: "a", item_name: "Bơm thông lệ đạo", patient_code: "BN9" })] as never, []);
    expect(JSON.stringify(f)).not.toMatch(/cccd|ho_ten|full_name/i);
  });
});
void runDvktChecks;
