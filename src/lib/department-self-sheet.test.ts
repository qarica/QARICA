import { describe, expect, it } from "vitest";
import { buildSelfSheet, parseSelfSheet, parseSelfValue, selfSheetFileName, selfValueLabel, SELF_HEADERS, type SelfSheetItem } from "./department-self-sheet";

const item = (over: Partial<SelfSheetItem>): SelfSheetItem => ({
  itemId: "id-" + (over.code || "x"), code: "A1.1", standard: "", level: null, title: "Tiêu chí", evidenceHint: "", kind: "SCORE", maxScore: null,
  support: "", current: "", sampleTotal: null, samplePass: null, note: "", evidenceUrl: "", ...over,
});

// Chuyển phiếu write-excel-file thành mảng ô như read-excel-file trả về (để kiểm thử vòng xuất → nhập).
const toGrid = (sheet: ReturnType<typeof buildSelfSheet>) => sheet.data.map((row: any[]) => {
  const out: unknown[] = [];
  for (const c of row) { out.push(c.value ?? null); for (let k = 1; k < (c.columnSpan || 1); k++) out.push(null); }
  return out;
});

describe("parseSelfValue", () => {
  it("Đạt/Không đạt/Không áp dụng, có dấu hoặc không", () => {
    expect(parseSelfValue("Đạt", "LEVELED", null)).toMatchObject({ ok: true, leveled: "PASS", norm: "PASS" });
    expect(parseSelfValue(" khong dat ", "LEVELED", null)).toMatchObject({ ok: true, leveled: "FAIL" });
    expect(parseSelfValue("KAD", "LEVELED", null)).toMatchObject({ ok: true, leveled: "NA" });
    expect(parseSelfValue("", "LEVELED", null)).toEqual({ ok: true, empty: true });
    expect(parseSelfValue("có", "LEVELED", null)).toMatchObject({ ok: false });
  });
  it("mức 1-5 khi tiêu chí không có điểm tối đa; điểm trong khoảng khi có", () => {
    expect(parseSelfValue(4, "SCORE", null)).toMatchObject({ ok: true, score: 4, result: "Mức 4", norm: "4" });
    expect(parseSelfValue("Mức 3", "SCORE", null)).toMatchObject({ ok: true, score: 3 });
    expect(parseSelfValue("6", "SCORE", null)).toMatchObject({ ok: false });
    expect(parseSelfValue("2.5", "SCORE", null)).toMatchObject({ ok: false });
    expect(parseSelfValue("2,5", "SCORE", 5)).toMatchObject({ ok: true, score: 2.5, result: null, norm: "2.5" });
    expect(parseSelfValue("7", "SCORE", 5)).toMatchObject({ ok: false });
    expect(parseSelfValue("Không áp dụng", "SCORE", null)).toMatchObject({ ok: false });
  });
});

describe("phiếu tự chấm: xuất rồi nhập lại", () => {
  const meta = { recordCode: "ASSESSMENT-2026-0009", recordTitle: "Đợt 1", departmentCode: "KHOA_DUOC", departmentName: "Khoa Dược", setCode: "BV2.0-2026" };
  const items = [
    item({ code: "C9.1.1", kind: "LEVELED", level: 1 }),
    item({ code: "C9.1.2", kind: "LEVELED", level: 2 }),
    item({ code: "C9.1.3", kind: "LEVELED", level: 3 }),
    item({ code: "C9.2", kind: "SCORE" }),
  ];
  const map = new Map(items.map((i) => [i.code, { itemId: i.itemId, kind: i.kind, maxScore: i.maxScore }]));
  const grid = () => toGrid(buildSelfSheet(meta, items));
  const col = (g: unknown[][], h: string) => g[3].indexOf(h);

  it("đọc đúng mã đợt, mã khoa và kết quả; dòng trống bị bỏ qua", () => {
    const g = grid();
    g[4][col(g, SELF_HEADERS.value)] = "Đạt";
    g[5][col(g, SELF_HEADERS.value)] = "Không đạt"; g[5][col(g, SELF_HEADERS.sampleTotal)] = 10; g[5][col(g, SELF_HEADERS.samplePass)] = 9;
    g[7][col(g, SELF_HEADERS.value)] = 3; g[7][col(g, SELF_HEADERS.evidence)] = "https://drive.example/x";
    const r = parseSelfSheet(g, { recordCode: meta.recordCode, departmentCode: meta.departmentCode }, map);
    expect(r.metaError).toBeNull();
    expect(r.missing).toEqual([]);
    expect(r.blank).toBe(1);
    expect(r.rows.map((x) => x.value?.norm)).toEqual(["PASS", "PASS", "3"]); // 9/10 mẫu đạt ≥ 80% nên tính Đạt như CSDL
    expect(r.rows[2].value).toMatchObject({ score: 3, result: "Mức 3", evidenceUrl: "https://drive.example/x" });
  });

  it("báo lỗi phiếu của đợt hoặc khoa khác", () => {
    expect(parseSelfSheet(grid(), { recordCode: "ASSESSMENT-2026-0010", departmentCode: meta.departmentCode }, map).metaError).toMatch(/đợt/);
    expect(parseSelfSheet(grid(), { recordCode: meta.recordCode, departmentCode: "KHOA_NHI" }, map).metaError).toMatch(/khoa/);
  });

  it("báo lỗi từng dòng: mã lạ, giá trị sai, link sai, mẫu vượt cỡ", () => {
    const g = grid();
    g[4][col(g, SELF_HEADERS.value)] = "Tốt";
    g[5][col(g, SELF_HEADERS.value)] = "Đạt"; g[5][col(g, SELF_HEADERS.sampleTotal)] = 5; g[5][col(g, SELF_HEADERS.samplePass)] = 6;
    g[6][col(g, SELF_HEADERS.value)] = "Đạt"; g[6][col(g, SELF_HEADERS.evidence)] = "drive/x";
    g.push(Array.from({ length: g[3].length }, (_, i) => (i === col(g, SELF_HEADERS.code) ? "Z9.9" : i === col(g, SELF_HEADERS.value) ? "Đạt" : null)));
    const r = parseSelfSheet(g, { recordCode: meta.recordCode, departmentCode: meta.departmentCode }, map);
    const errs = r.rows.filter((x) => x.errors.length).map((x) => x.code);
    expect(errs).toEqual(["C9.1.1", "C9.1.2", "C9.1.3", "Z9.9"]);
    expect(r.rows.every((x) => !x.value)).toBe(true);
  });

  it("thiếu cột bắt buộc thì báo thiếu cột", () => {
    const g = grid(); g[3] = g[3].map((h) => (h === SELF_HEADERS.value ? "Khác" : h));
    expect(parseSelfSheet(g, { recordCode: meta.recordCode, departmentCode: meta.departmentCode }, map).missing).toEqual([SELF_HEADERS.value]);
  });
});

describe("tiện ích", () => {
  it("tên file ASCII và nhãn kết quả", () => {
    expect(selfSheetFileName("ASSESSMENT-2026-0009", "Khoa Dược")).toBe("phieu-tu-cham_ASSESSMENT-2026-0009_Khoa-Duoc.xlsx");
    expect(selfValueLabel("FAIL")).toBe("Không đạt");
    expect(selfValueLabel("4")).toBe("4");
    expect(selfValueLabel(null)).toBe("");
  });
  it("phiếu chỉ có cột cỡ mẫu khi có tiêu chí Đạt/Không đạt", () => {
    const g = toGrid(buildSelfSheet({ recordCode: "R", recordTitle: "", departmentCode: "D", departmentName: "", setCode: "" }, [item({})]));
    expect(g[3]).not.toContain(SELF_HEADERS.sampleTotal);
  });
});

describe("vòng thật qua file .xlsx", () => {
  it("ghi bằng write-excel-file rồi đọc lại bằng read-excel-file vẫn nhận đúng phiếu", async () => {
    const { default: writeXlsxFile } = await import("write-excel-file/node");
    const { readSheet } = await import("read-excel-file/node");
    const meta = { recordCode: "ASSESSMENT-2026-0009", recordTitle: "Đợt 1", departmentCode: "KHOA_DUOC", departmentName: "Khoa Dược", setCode: "83TC-BYT" };
    const items = [item({ code: "C9.1", current: "4" }), item({ code: "C9.2" })];
    const buf = await writeXlsxFile([buildSelfSheet(meta, items) as any]).toBuffer();
    const sheet = (await readSheet(buf)) as unknown[][];
    const map = new Map(items.map((i) => [i.code, { itemId: i.itemId, kind: i.kind, maxScore: i.maxScore }]));
    const r = parseSelfSheet(sheet, { recordCode: meta.recordCode, departmentCode: meta.departmentCode }, map);
    expect(r.metaError).toBeNull();
    expect(r.rows).toHaveLength(1);
    expect(r.rows[0].value).toMatchObject({ itemId: "id-C9.1", score: 4, norm: "4" });
    expect(r.blank).toBe(1);
  });
});
