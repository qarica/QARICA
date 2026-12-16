import { describe, expect, it } from "vitest";
import { inspectSheet, supplemental } from "./bhyt-supplemental";
import { sanitizeXmlFieldSummary, summarizeXmlInspection } from "./bhyt-xml-field-summary";
import { buildRunReport } from "./bhyt-run-report";

const SECRET = "NGUYEN VAN BI MAT";
const rows = [["HO_TEN", "SO_CCCD", "STT"], [SECRET, "012345678901", "1"], ["", "abc", "x"], [SECRET, "", "3"]];
describe("tổng hợp kiểm tra trường XML theo lô", () => {
  const rep = inspectSheet("XML0", rows);
  const sum = summarizeXmlInspection([rep, null]);
  it("chỉ chứa số đếm: không có giá trị ô/họ tên/CCCD/số dòng cụ thể", () => {
    const json = JSON.stringify(sum);
    expect(json).not.toContain("BI MAT"); expect(json).not.toContain("0123456789"); expect(json).not.toContain("examples");
    const t = sum!.tables[0];
    expect(t.id).toBe("XML0"); expect(t.rows).toBe(3);
    const f = (k: string) => t.fields.find((x) => x.key === k)!;
    expect(f("HO_TEN")).toMatchObject({ present: true, ok: 2, blank: 1 });
    expect(f("STT").present).toBe(true);
    expect(f("MA_DKBD").present).toBe(false); // cột không có trong file
    expect(t.fields.map((x) => x.key)).toEqual(supplemental.XML0);
  });
  it("tổng hợp khớp từng trường; không có bảng → null", () => {
    expect(sum!.totals.fields_expected).toBe(supplemental.XML0.length);
    expect(sum!.totals.fields_present).toBe(3);
    expect(summarizeXmlInspection([null])).toBeNull();
  });
  it("nhiều sheet cùng bảng được cộng dồn", () => { expect(summarizeXmlInspection([rep, rep])!.tables[0].rows).toBe(6); });
  it("khớp tổng số trường: 128 trường trên các bảng đã khai", () => { expect(Object.values(supplemental).reduce((n, a) => n + a.length, 0)).toBe(128); });
  it("máy chủ làm sạch: bỏ bảng/trường lạ, ép số không âm, tính lại tổng", () => {
    const dirty = { tables: [{ id: "XML0", rows: "5", reversed: -3, fields: [{ key: "HO_TEN", present: true, ok: 2.9, blank: -1, length: "x", date: 0, number: 0, extra: SECRET }, { key: "KHONG_CO", present: true, ok: 9 }] }, { id: "DROP TABLE", rows: 1, fields: [] }, { id: "XML0", rows: 99, fields: [] }] };
    const c = sanitizeXmlFieldSummary(dirty)!;
    expect(c.tables).toHaveLength(1);
    expect(c.tables[0]).toMatchObject({ id: "XML0", rows: 5, reversed: 0 });
    expect(c.tables[0].fields.find((f) => f.key === "HO_TEN")).toEqual({ key: "HO_TEN", present: true, ok: 2, blank: 0, length: 0, date: 0, number: 0 });
    expect(c.tables[0].fields.some((f) => f.key === "KHONG_CO")).toBe(false);
    expect(JSON.stringify(c)).not.toContain("BI MAT");
    expect(sanitizeXmlFieldSummary(null)).toBeNull(); expect(sanitizeXmlFieldSummary({ tables: "x" })).toBeNull();
  });
  it("lưu cùng báo cáo phạm vi của lô và truy vấn lại được (không cần migration: nằm trong run_report jsonb)", () => {
    const r = buildRunReport({ byRule: {}, coverage: null, xmlFields: sum });
    expect(r.xml_fields?.totals.fields_present).toBe(3);
    expect(JSON.parse(JSON.stringify(r)).xml_fields.tables[0].id).toBe("XML0");
    expect(buildRunReport({ byRule: {}, coverage: null }).xml_fields).toBeUndefined();
  });
});
