import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const src = readFileSync("src/components/hsba-scoring-list.tsx", "utf8");

describe("Phiếu chấm Quản lý HSBA", () => {
  it("chấm dạng lưới: tiêu đề cột ở trên, ô tròn (radio) ở mỗi dòng tiêu chí", () => {
    expect(src).toContain("hsba-score-grid-head");
    expect(src).toContain('type="radio"');
    expect(src).toContain("hsba-score-radio");
    expect(src).not.toContain("hsba-score-buttons");
    expect(src).not.toContain("hsba-scoring-mobile");
  });
  it("QTKT hiện nhãn Có / Không / Sai nhưng lưu PASS / FAIL / PARTIAL", () => {
    expect(src).toContain('{ value: "PASS", label: "Có" }, { value: "FAIL", label: "Không" }, { value: "PARTIAL", label: "Sai" }');
  });
  it("có chấm đạt hết cả phiếu và cả nhóm, chỉ điền mục còn trống", () => {
    expect(src).toContain("passAll(items)");
    expect(src).not.toContain("passAll(group.items)");
    expect(src).toContain("hsba-score-col-all");
    expect(src).toContain("setColumn(group.items, option.value, allOn)");
    expect(src).toContain("if (!next[item.id]) next[item.id] = \"PASS\"");
  });
});
