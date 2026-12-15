import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { inspectSheet, parseSupplement, schema, sheetTable, supplemental } from "./bhyt-supplemental";
import { readCsvRows, redactIdentifiers } from "./bhyt-file-read";

const pairs = readFileSync("docs/bhyt/data-master-fields.md", "utf8").split("\n")
  .filter(line => line.includes("| PARSED_LOCAL |"))
  .map(line => { const parts = line.split("|").map(s => s.trim()); return { id: parts[1], key: parts[2], type: parts[3] }; });

describe("103 trường bổ sung từ Data Master", () => {
  it("khớp danh mục theo cặp bảng và trường, không đếm lặp", () => {
    const keys = pairs.map(p => p.id + "." + p.key);
    expect(keys).toHaveLength(103);
    expect(new Set(keys).size).toBe(103);
    expect(Object.keys(supplemental).flatMap(id => schema(id).map(f => id + "." + f[0])).sort()).toEqual(keys.sort());
  });
  it.each(pairs)("$id.$key đọc đúng giá trị và ô trống", ({ id, key, type }) => {
    const spec = schema(id).find(f => f[0] === key)!;
    const input = type.startsWith("N") ? "0" : type === "C(12)" ? "202402292359" : type === "C(8)" ? "20240229" : "01";
    const expected = input === "0" ? 0 : input === "01" ? "01" : input.length === 8 ? "2024-02-29" : "2024-02-29T23:59";
    expect(parseSupplement(spec, input)).toEqual({ status: "ok", value: expected });
    const report = inspectSheet(id, [["Báo cáo"], ["ma_lk", key.toLowerCase().replaceAll("_", " ")], ["A", input], ["B", " "]]);
    expect(report?.fields.find(f => f.key === key)).toMatchObject({ ok: 1, blank: 1, duplicate: false, index: 1 });
    if (Number(spec[2]) > 0) expect(parseSupplement(spec, "1".repeat(Number(spec[2])+1)).status).toBe("length");
  });
  it("không nhầm tên bảng hay suy đoán từ tiêu đề chung", () => {
    expect(["XML13", "XML_01", "Bảng 4_Dịch vụ", "Bang Check-in", "XML14", "ABC"].map(sheetTable))
      .toEqual(["XML13", "XML1", "XML4", "XML0", "", ""]);
    expect(inspectSheet("XML5", [["X"], ["Y"]])).toBeNull();
  });
  it("áp độ dài theo bảng, giữ chuỗi mô tả kết quả", () => {
    const rows = [["MA_NGHE_NGHIEP"], ["00123"]];
    const check = (id: string) => inspectSheet(id, rows)?.fields.find(f => f.key === "MA_NGHE_NGHIEP");
    expect(check("XML1")?.length).toBe(1);
    expect(check("XML13")?.ok).toBe(1);
    expect(parseSupplement(schema("XML4").find(f => f[0] === "GIA_TRI")!, "<0,02").value).toBe("<0,02");
  });
  it("không chọn tùy ý cột trùng, không lộ giá trị trong báo cáo", () => {
    const csv = "MA_LK;HO_TEN;SO_CCCD;Số CCCD;DU_PHONG\nSYN;SECRETNAME;SECRETID;SECRET2;SECRET3";
    const report = inspectSheet("XML1", readCsvRows(new TextEncoder().encode(csv).buffer as ArrayBuffer));
    expect(report?.fields.find(f => f.key === "SO_CCCD")).toMatchObject({ duplicate: true, ok: 0 });
    expect(JSON.stringify(report)).not.toContain("SECRET");
  });
  it("báo đúng dòng cho ngày không tồn tại, giờ sai và số không nguyên", () => {
    const report = inspectSheet("XML7", [["NGAY_CT", "THOIGIAN_DINHCHI", "TUOI_THAI"], ["20230229", "202412312400", "1x"]]);
    for (const key of ["NGAY_CT", "THOIGIAN_DINHCHI", "TUOI_THAI"])
      expect(report?.fields.find(f => f.key === key)?.examples).toEqual([2]);
  });
  it("ẩn thông tin liên hệ và người thân trong luồng gửi dòng chi phí", () => {
    const data = redactIdentifiers([["MA_LK","MA_DICH_VU","HO_TEN_CHA","HO_TEN_ME","NGUOI_GIAM_HO","SO_CCCD","HOTEN_NGUOI_HT"],
      ["A","DV","SECRET","SECRET","SECRET","SECRET","SECRET"]]);
    expect(data[1]).toEqual(["A","DV","","","","",""]);
  });
});
