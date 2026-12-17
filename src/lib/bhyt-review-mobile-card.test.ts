import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

// Trên điện thoại bảng sổ rà soát chuyển thành thẻ: mỗi ô là lưới 2 cột (nhãn | nội dung).
// Nếu ô có nhiều phần tử con trực tiếp (vd. nhiều phát hiện trên một dòng), phần thứ hai rơi sang cột nhãn hẹp.
// Vì vậy mọi ô của dòng sổ phải gói nội dung trong đúng một khối.
const src = readFileSync("src/components/bhyt-review-client.tsx", "utf8");
const start = src.indexOf("<tr key={g.key}");
const row = src.slice(start, src.indexOf("</tr>", start));

describe("Sổ rà soát BHYT trên điện thoại", () => {
  it("mỗi ô của dòng sổ gói nội dung trong một khối bhyt-cell", () => {
    const tds = row.match(/<td>/g) ?? [];
    expect(tds.length).toBe(6);
    expect(row.match(/<td><div className="bhyt-cell">/g)?.length).toBe(6);
  });
  it("không hiện mã kỹ thuật REVIEW_REQUIRED/FAIL cho người dùng", () => {
    expect(row).not.toContain("REVIEW_REQUIRED —");
    expect(row).not.toContain("FAIL —");
  });
});
