import { describe, expect, it } from "vitest";
import { groupByLine, lineAmount, lineKeyOf, lineRisk, lineRowNo, sortLineGroups, srcRowOfLineId } from "./bhyt-line-groups";

const B = "11111111-1111-1111-1111-111111111111";
const f = (id: string, extra: Record<string, unknown> = {}) => ({ id, batch_id: B, case_ref: "LK1", item_code: "DV1", review_date: "2026-09-01", line_id: null as string | null, source_row_no: null as number | null, created_at: "2026-12-17T00:00:00Z", risk_level: "LOW", amount_at_risk: null as number | null, ...extra });

describe("gom phát hiện theo dòng file gốc", () => {
  it("đọc số dòng Excel từ line_id mới, bỏ qua dạng cũ", () => {
    expect(srcRowOfLineId("R0.15-abc")).toBe(15);
    expect(srcRowOfLineId("R7-abc")).toBe(7);
    expect(srcRowOfLineId("LK1|DV1|2026-09-01#1")).toBeNull();
    expect(srcRowOfLineId(null)).toBeNull();
  });

  it("10 dòng file, nhiều quy tắc trên cùng dòng → số dòng sổ = số dòng có phát hiện", () => {
    const rows = [
      f("a", { line_id: "R0.2-x", rule_code: "ICD_MISMATCH" }),
      f("b", { line_id: "R0.2-x", rule_code: "REF_STAFF_UNKNOWN" }),
      f("c", { line_id: "R0.2-x", rule_code: "DUPLICATE_ITEM" }),
      f("d", { line_id: "R0.5-y", rule_code: "ICD_MISMATCH" }),
    ];
    const g = groupByLine(rows);
    expect(g).toHaveLength(2);
    expect(g[0].rows.map((r) => r.id)).toEqual(["a", "b", "c"]);
  });

  it("không có line_id (file BHXH nêu, quy tắc cấp ca): gom theo ca + mã + ngày trong lô", () => {
    const g = groupByLine([f("a"), f("b"), f("c", { item_code: "DV2" }), f("d", { batch_id: "22222222-2222-2222-2222-222222222222" })]);
    expect(g.map((x) => x.rows.length)).toEqual([2, 1, 1]);
  });

  it("ghi nhận tay (không thuộc lô) không gom với nhau", () => {
    expect(lineKeyOf(f("a", { batch_id: null }))).not.toBe(lineKeyOf(f("b", { batch_id: null })));
  });

  it("tiền của dòng = số lớn nhất, không cộng; mức nguy cơ = cao nhất", () => {
    const rows = [f("a", { amount_at_risk: 100, risk_level: "MEDIUM" }), f("b", { amount_at_risk: 300, risk_level: "HIGH" }), f("c", { amount_at_risk: null })];
    expect(lineAmount(rows)).toBe(300);
    expect(lineRisk(rows)).toBe("HIGH");
    expect(lineAmount([f("x")])).toBeNull();
  });

  it("trong một lô xếp đúng thứ tự dòng file", () => {
    const g = groupByLine([f("a", { line_id: "R0.9-a" }), f("b", { line_id: "R0.3-b" }), f("c", { line_id: "L|old#1", source_row_no: 5 })]);
    expect(sortLineGroups(g, true).map((x) => lineRowNo(x.rows))).toEqual([3, 5, 9]);
  });
});

describe("file nhiều sheet: vị trí sheet – dòng", async () => {
  const { linePos, linePosLabel, linePosCell, srcPosOfLineId } = await import("./bhyt-line-groups");
  it("đọc sheet và dòng từ line_id", () => {
    expect(srcPosOfLineId("R2.15-abc")).toEqual({ sheet: 2, row: 15 });
    expect(srcPosOfLineId("R7-abc")).toEqual({ sheet: 0, row: 7 });
    expect(srcPosOfLineId("LK1|X#1")).toBeNull();
  });
  it("nhãn có tên sheet khi file nhiều sheet, giữ 'dòng N' khi một sheet", () => {
    const p = linePos([f("a", { line_id: "R1.27-x" })]);
    expect(linePosLabel(p, ["XML2", "XML3"])).toBe("XML3 – dòng 27");
    expect(linePosLabel(p, ["Sheet1"])).toBe("dòng 27");
    expect(linePosLabel(p, null)).toBe("dòng 27");
    expect(linePosCell(p, ["XML2", "XML3"])).toBe("XML3 – dòng 27");
    expect(linePosCell(p, ["Sheet1"])).toBe(27);
    // Không có line_id: chỉ biết số thứ tự đã lưu, không gắn tên sheet.
    expect(linePosLabel(linePos([f("b", { source_row_no: 4 })]), ["XML2", "XML3"])).toBe("dòng 4");
  });
  it("trong lô xếp theo sheet rồi dòng, không xen kẽ các sheet", () => {
    const rows = [f("a", { line_id: "R1.2-x" }), f("b", { line_id: "R0.9-y" }), f("c", { line_id: "R0.3-z" }), f("d", { line_id: "R1.1-w" })];
    expect(sortLineGroups(groupByLine(rows), true).map((g) => g.rows[0].id)).toEqual(["c", "b", "d", "a"]);
  });
});

describe("sổ không lọc lô vẫn theo thứ tự dòng file gốc", () => {
  const B2 = "22222222-2222-2222-2222-222222222222";
  it("một lô: xếp theo dòng file, không theo ngày y lệnh", () => {
    const rows = [
      f("a", { line_id: "R0.20-a", review_date: "2026-07-21", case_ref: "LK1" }),
      f("b", { line_id: "R0.15-b", review_date: "2026-07-13", case_ref: "LK2" }),
      f("c", { line_id: "R0.3-c", review_date: "2026-07-01", case_ref: "LK3" }),
    ];
    expect(sortLineGroups(groupByLine(rows), false).map((g) => lineRowNo(g.rows))).toEqual([3, 15, 20]);
  });
  it("nhiều lô: lô nhập sau đứng trước, trong lô theo dòng; ghi nhận tay xếp cuối", () => {
    const rows = [
      f("a", { line_id: "R0.9-a", created_at: "2026-12-01T00:00:00Z" }),
      f("b", { line_id: "R0.2-b", created_at: "2026-12-01T00:00:00Z" }),
      f("c", { batch_id: B2, line_id: "R0.7-c", created_at: "2026-12-10T00:00:00Z" }),
      f("d", { batch_id: B2, line_id: "R0.4-d", created_at: "2026-12-10T00:00:00Z" }),
      f("m", { batch_id: null, created_at: "2026-12-12T00:00:00Z" }),
    ];
    expect(sortLineGroups(groupByLine(rows), false).map((g) => g.rows[0].id)).toEqual(["d", "c", "b", "a", "m"]);
  });
});
