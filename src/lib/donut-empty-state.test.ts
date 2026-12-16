import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { describe, expect, it } from "vitest";

describe("Biểu đồ tròn khi chưa có số liệu", () => {
  it("TqmDonut hiện trạng thái trống thay vì vẽ lát giả", () => {
    const src = readFileSync("src/components/tqm-charts.tsx", "utf8");
    expect(src).toContain("if(sum<=0) return <div className=\"empty-state compact\">");
  });
  it("không trang nào còn truyền lát giả 'Chưa có dữ liệu' giá trị 1", () => {
    const hits = execSync("grep -rln 'Chưa có dữ liệu\",value:1' src || true", { encoding: "utf8" }).trim();
    expect(hits).toBe("");
  });
});
