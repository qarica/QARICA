import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { parseReviewLines, type FindingDraft } from "./bhyt-review-engine";
import { collapseExpandedRowFindings } from "./bhyt-expanded-rows";
import { importRouteSource } from "./bhyt-import-route-source";

const f = (line_id: string, rule = "BED_SHARED_UNDERPAID_RATIO", case_ref = "C1"): FindingDraft => ({ line_id, case_ref, department: null, rule_code: rule, issue_type: "SAI_QUY_DINH" as never, risk_level: "LOW", item_code: "K", item_name: null, amount_at_risk: 100, description: "", order_date: null });
describe("file tách theo ngày: cùng ID_CP chỉ tính một phát hiện/quy tắc", () => {
  it("giữ một phát hiện cho mỗi (quy tắc, ca, chi phí nguồn); quy tắc khác và chi phí khác không bị gộp", () => {
    const lines = [{ line_id: "a1", cost_line_id: "X" }, { line_id: "a2", cost_line_id: "X" }, { line_id: "b1", cost_line_id: "Y" }, { line_id: "c1", cost_line_id: null }, { line_id: "c2", cost_line_id: null }];
    const r = collapseExpandedRowFindings([f("a1"), f("a2"), f("a1", "BED_SHORT_STAY"), f("a2", "BED_SHORT_STAY"), f("b1"), f("c1"), f("c2")], lines);
    expect(r.collapsed).toBe(2); expect(r.drafts).toHaveLength(5);
    expect(r.drafts.filter((d) => d.rule_code === "BED_SHARED_UNDERPAID_RATIO" && d.amount_at_risk === 100)).toHaveLength(4); // a1, b1, c1, c2
  });
  it("file không có ID_CP: không đổi gì", () => {
    const ds = [f("a"), f("b")];
    expect(collapseExpandedRowFindings(ds, [{ line_id: "a" }, { line_id: "b" }])).toEqual({ drafts: ds, collapsed: 0 });
  });
  it("parseReviewLines đọc cột ID_CP vào cost_line_id; thiếu cột thì để trống", () => {
    const head = ["MA_LK", "MA_CP", "ID_CP", "SO_LUONG_BV"];
    const p = parseReviewLines([head, ["L1", "K03", "9", 1], ["L1", "K03", "9", 1]]);
    expect(p.lines.map((l) => l.cost_line_id)).toEqual(["9", "9"]);
    const q = parseReviewLines([["MA_LK", "MA_CP"], ["L1", "K03"]]);
    expect(q.lines[0].cost_line_id).toBeUndefined();
  });
  it("route import dùng collapseExpandedRowFindings và báo số dòng đã gộp", () => {
    const route = importRouteSource();
    expect(route).toContain("collapseExpandedRowFindings(scoped, normLines)"); expect(route).toContain("expanded_rows_collapsed");
  });
});
