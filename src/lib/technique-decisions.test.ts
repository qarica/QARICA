import { describe, expect, it } from "vitest";
import { resolver } from "./technique-decisions";

const doc = (id: string, date: string, status = "Còn hiệu lực") => [id, date, "Tài liệu " + id, status, "", "https://example.vn/" + id, ""];
const docs = [doc("3634", "24/11/2025"), doc("1007", "14/04/2026"), doc("1296", "08/05/2026"), doc("3365", "29/10/2025"), doc("2482", "04/08/2026", "Có hiệu lực từ 01/01/2028")];

describe("technique decision resolver", () => {
  it("reads references with or without the slash before QĐ", () => {
    const resolve = resolver(docs);
    for (const ref of ["20130829_3207/QĐ-BYT", "20130829_3207QĐ-BYT"]) {
      const info = resolve(ref);
      expect(info.retired).toBe(true);
      expect(info.options.map((d) => d[0])).toEqual(["3634"]);
    }
    expect(resolve("20130228_638QĐ-BYT").options.map((d) => d[0])).toEqual(["1007"]);
    expect(resolve("20130424_1377QĐ-BYT").options.map((d) => d[0])).toEqual(["1296"]);
    expect(resolve("20140116_201QĐ/BYT").date).toBe("16/01/2014");
  });

  it("keeps non-ministry decisions unparsed", () => {
    const info = resolver(docs)("20191122_926/QĐ-BV");
    expect(info.date).toBe("");
    expect(info.options).toEqual([]);
  });

  it("treats QĐ 2482/2018 as partly replaced by QĐ 3365, not as QĐ 2482/2026", () => {
    const info = resolver(docs)("20180413_2482/QĐ-BYT");
    expect(info.partial).toBe(true);
    expect(info.label).toBe("Gốc 2482/QĐ-BYT");
    expect(info.options.map((d) => d[0])).toEqual(["3365"]);
  });

  it("dates QĐ 26 (Vi sinh) 03/01/2014 and still reads old 2013 rows", () => {
    const withVs = [...docs, doc("2633", "19/08/2025")];
    for (const ref of ["20140103_26/QĐ-BYT", "20130103_26/QĐ-BYT"]) {
      const info = resolver(withVs)(ref);
      expect(info.date).toBe("03/01/2014");
      expect(info.partial).toBe(true);
      expect(info.options.map((d) => d[0])).toEqual(["2633"]);
    }
  });
});

describe("technique decision labels", () => {
  it("shows a tidy number for untracked ministry decisions", () => {
    expect(resolver(docs)("20140116_201QĐ/BYT").label).toBe("201/QĐ-BYT");
    expect(resolver(docs)("20131225_5199/QĐ-Byt").label).toBe("5199/QĐ-BYT");
  });
});
