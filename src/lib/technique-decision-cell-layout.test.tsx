import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { DecisionCell } from "@/components/technique-decision-cell";
import { readFileSync } from "node:fs";

// Trên điện thoại bảng thành thẻ, mỗi ô là lưới 2 cột (nhãn | giá trị). HbA1c có 2 QĐ QTKT (QĐ 320 và QĐ 7034):
// QĐ thứ hai từng tràn sang cột nhãn bên trái, nhìn như một "cột 7034". Cả hai QĐ phải nằm trong một khối ở cột giá trị.
describe("cột QĐ QTKT trên thẻ điện thoại", () => {
  it("nhiều QĐ nằm chung một khối con duy nhất của ô", () => {
    const row = (n: number, ref: string): [number, string, string, string] => [n, "23.83", "Định lượng HbA1c [Máu]", ref];
    const index = {
      find: () => [{ rank: 1, row: row(1, "20140123_320/QĐ-BYT") }, { rank: 1, row: row(2, "20181121_7034/QĐ-BYT") }],
      resolve: () => ({ fileRef: "", origin: undefined }),
    } as any;
    const html = renderToStaticMarkup(<table><tbody><tr><DecisionCell index={index} name="Định lượng HbA1c [Máu]" codes="" pl1="23.83" /></tr></tbody></table>);
    const td = html.match(/<td class="dvkt-qd">([\s\S]*)<\/td>/)![1];
    expect(td.startsWith('<div class="dvkt-qd-list">')).toBe(true);
    expect(td.endsWith("</div>")).toBe(true);
    expect((td.match(/dvkt-qd-basis/g) || []).length).toBe(2);
    expect(html).toContain("320/QĐ-BYT");
    expect(html).toContain("7034/QĐ-BYT");
  });
  it("thẻ điện thoại: phần tử con thứ hai trở đi của ô luôn ở cột giá trị", () => {
    expect(readFileSync("src/app/umc-theme.css", "utf8")).toContain('table.umc-cards tbody td[data-label]:not([data-label=""])>*+*{grid-column:2}');
  });
});
