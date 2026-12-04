import { describe, expect, it } from "vitest";
import { csvToRows, htmlToRows, toCell, toXlsxName } from "./xlsx-rows";

describe("xlsx-rows - mọi nút Xuất Excel trả .xlsx thật", () => {
  it("CSV có BOM, dấu ngoặc kép, xuống dòng trong ô", () => {
    const rows = csvToRows('﻿"Mã","Tên"\r\nFND-1,"Có ""trích"" và\nxuống dòng"\r\n');
    expect(rows).toEqual([["Mã", "Tên"], ["FND-1", 'Có "trích" và\nxuống dòng']]);
  });
  it("số thường thành ô số, mã có số 0 đầu giữ chữ", () => {
    expect(toCell("12")).toBe(12);
    expect(toCell("3.5")).toBe(3.5);
    expect(toCell("007")).toBe("007");
    expect(toCell("2026-12-02")).toBe("2026-12-02");
  });
  it("bảng HTML → dòng, giải mã thực thể, <br> thành xuống dòng", () => {
    const rows = htmlToRows("<table><tr><th>A &amp; B</th></tr><tr><td>x<br>y</td><td>5</td></tr></table>");
    expect(rows).toEqual([["A & B"], ["x\ny", 5]]);
  });
  it("tên file luôn đuôi .xlsx", () => {
    expect(toXlsxName("a.csv")).toBe("a.xlsx");
    expect(toXlsxName("b.xls")).toBe("b.xlsx");
    expect(toXlsxName("c")).toBe("c.xlsx");
  });
});
