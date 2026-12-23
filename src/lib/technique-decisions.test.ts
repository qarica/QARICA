import { describe, expect, it } from "vitest";
import { resolver, basisOf } from "./technique-decisions";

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

  it("names the decision cited in the file when it has been fully replaced", () => {
    const info = resolver([...docs, doc("3517", "12/11/2025"), doc("3519", "12/11/2025")])("20121012_3906/QĐ-BYT");
    expect(info.fileRef).toBe("QĐ 3906/QĐ-BYT ngày 12/10/2012");
    expect(info.fileState).toBe("đã bị thay toàn bộ");
    expect(info.replaced).toBe(true);
    expect(info.options.map((d) => d[0])).toEqual(["3517", "3519"]);
  });

  it("keeps a current decision cited in the file as it is", () => {
    const info = resolver(docs)("20260508_1296/QĐ-BYT");
    expect(info.fileRef).toBe("QĐ 1296/QĐ-BYT ngày 08/05/2026");
    expect(info.fileState).toBe("Còn hiệu lực");
    expect(info.replaced).toBe(false);
    expect(info.origin?.[2]).toBe("Tài liệu 1296");
  });

  it("keeps non-ministry decisions unparsed", () => {
    const info = resolver(docs)("20191122_926/QĐ-BV");
    expect(info.date).toBe("");
    expect(info.options).toEqual([]);
  });

  it("treats QĐ 2482/2018 as partly replaced by QĐ 3365, not as QĐ 2482/2026", () => {
    const info = resolver(docs)("20180413_2482/QĐ-BYT");
    expect(info.partial).toBe(true);
    expect(info.label).toBe("2482/QĐ-BYT (trong file)");
    expect(info.fileRef).toBe("QĐ 2482/QĐ-BYT ngày 13/04/2018");
    expect(info.fileState).toBe("đã bị thay một phần");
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

describe("basisOf", () => {
  const docs = [
    ["7708", "30/12/2016", "Hướng dẫn quy trình kỹ thuật Phẫu thuật Nội soi", "Chưa thấy văn bản thay thế", "", "", ""],
    ["1119", "05/04/2013", "Hướng dẫn quy trình kỹ thuật khám bệnh, chữa bệnh chuyên ngành Nội tiết", "Được thay thế bởi QĐ 3771/QĐ-BYT", "", "", ""],
    ["3771", "08/12/2025", "Hướng dẫn quy trình kỹ thuật về Nội tiết – Tập 1", "Còn hiệu lực", "", "", ""],
  ];
  const resolve = resolver(docs);
  it("shows an old decision's name without calling it in force", () => {
    const b = basisOf(resolve("20161230_7708/QĐ-BYT"), "20161230_7708/QĐ-BYT");
    expect(b.title).toBe("Hướng dẫn quy trình kỹ thuật Phẫu thuật Nội soi");
    expect(b.state).toBe("Chưa thấy văn bản thay thế");
    expect(b.tone).toBe("muted");
  });
  it("names the replacing decision and keeps the old name", () => {
    const b = basisOf(resolve("20130405_1119/QĐ-BYT"), "20130405_1119/QĐ-BYT");
    expect(b.state).toBe("Đã bị thay bằng QĐ 3771/QĐ-BYT");
    expect(b.title).toContain("Nội tiết");
  });
  it("marks a non-Ministry basis as missing", () => {
    expect(basisOf(resolve("20160304_782/QĐ-KCB"), "20160304_782/QĐ-KCB").missing).toBe(true);
  });
});
