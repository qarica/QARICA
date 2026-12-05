import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const src = readFileSync("src/components/hsba-audit-overview-client.tsx", "utf8");

describe("Phiếu chấm Quản lý HSBA", () => {
  it("nút kết quả nằm ngay trên dòng tiêu chí, không còn bảng cột Kết quả riêng", () => {
    expect(src).toContain("hsba-score-buttons");
    expect(src).not.toContain("hsba-scoring-mobile");
  });
  it("QTKT hiện nhãn Có / Không / Sai nhưng lưu PASS / FAIL / PARTIAL", () => {
    expect(src).toContain('{ value: "PASS", label: "Có" }, { value: "FAIL", label: "Không" }, { value: "PARTIAL", label: "Sai" }');
  });
  it("có chấm đạt hết cả phiếu và cả nhóm, chỉ điền mục còn trống", () => {
    expect(src).toContain("passAll(checklistItems)");
    expect(src).toContain("passAll(group.items)");
    expect(src).toContain("if (!next[item.id]) next[item.id] = \"PASS\"");
  });
});
