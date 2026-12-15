import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { inspectSheet, parseSupplement, schema, sheetTable, supplemental } from "./bhyt-supplemental";
import { readCsvRows, redactIdentifiers } from "./bhyt-file-read";

const pairs = readFileSync("docs/bhyt/data-master-fields.md", "utf8").split("\n")
  .filter(line => line.includes("| PARSED_LOCAL |"))
  .map(line => { const parts = line.split("|").map(s => s.trim()); return { id: parts[1], key: parts[2], type: parts[3] }; });

describe("128 trường bổ sung từ Data Master", () => {
  it("khớp danh mục theo cặp bảng và trường, không đếm lặp", () => {
    const keys = pairs.map(p => p.id + "." + p.key);
    expect(keys).toHaveLength(128);
    expect(new Set(keys).size).toBe(128);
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
      .toEqual(["XML13", "XML1", "XML4", "XML0", "XML14", ""]);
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

describe("Bổ sung 25 ánh xạ theo từng bảng", () => {
  it("nhận diện đủ các bảng XML0–15 và bỏ tên ngoài danh mục", () => {
    for (let i = 0; i < 16; i++) expect(sheetTable("XML" + i + "_export")).toBe("XML" + i);
    expect(sheetTable("XML16")).toBe("");
  });
  it.each(["XML10", "XML11"])("%s chỉ đối chiếu khi đủ hai ngày hợp lệ cùng dòng", id => {
    const result = inspectSheet(id, [["DEN_NGAY", "TU_NGAY"], ["20261201", "20261202"],
      ["20260101", "20260101"], ["20260229", "20260301"], ["", "20260501"], ["20260103", "20260101"]]);
    expect(result?.reversed).toEqual({ count: 1, examples: [2] });
    expect(result?.fields.find(f => f.key === "DEN_NGAY")?.date).toBe(1);
  });
  it("tách hai mốc thời gian XML1 và từ chối ngày giờ không hợp lệ", () => {
    const r = inspectSheet("XML1", [["NGAY_MIEN_CCT", "NAM_NAM_LIEN_TUC"], ["202402292359", "20240229"], ["202401012460", "20230229"]]);
    for (const k of ["NGAY_MIEN_CCT", "NAM_NAM_LIEN_TUC"])
      expect(r?.fields.find(f => f.key === k)).toMatchObject({ ok: 1, date: 1, examples: [3] });
  });
  it("không trả mã BHXH trong báo cáo hoặc gửi theo dòng chi phí", () => {
    const rows = [["MA_LK", "MA_DICH_VU", "MA_BHXH"], ["A", "DV", "0099887766"]];
    expect(inspectSheet("XML12", rows)?.fields[0].ok).toBe(1);
    expect(JSON.stringify(inspectSheet("XML11", rows))).not.toContain("0099887766");
    expect(redactIdentifiers(rows)[1][2]).toBe("");
  });
  it("không lấy SO_HOSO làm SO và không làm mất số 0 đầu mã cơ sở", () => {
    expect(inspectSheet("XML9", [["MA_LK", "SO_HOSO"], ["A", "01"]])?.fields[0].index).toBe(-1);
    const code = schema("XML6").find(f => f[0] === "MA_CSKCB")!;
    expect(parseSupplement(code, "00123").value).toBe("00123");
  });
});
